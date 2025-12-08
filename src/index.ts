#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { glob } from "glob";
import * as fs from "fs/promises";
import * as path from "path";

import { randomUUID } from "crypto";

// Types
interface Granule {
  id: string;
  content: string;
  keywords: Set<string>;
  source: string;
}

interface DreamJournalEntry {
  id: string;
  timestamp: string;
  seed?: string;
  length: number;
  granules: {
    id: string;
    content: string;
    source: string;
    keywords: string[];
  }[];
  narrative: string;
}

class DreamWeaverServer {
  private server: Server;

  constructor() {
    this.server = new Server(
      {
        name: "mcp-dream-weaver",
        version: "0.1.0",
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.setupToolHandlers();
    
    // Error handling
    this.server.onerror = (error) => console.error("[MCP Error]", error);
    process.on("SIGINT", async () => {
      await this.server.close();
      process.exit(0);
    });
  }

  private setupToolHandlers() {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        {
          name: "weave_dream",
          description: "Weaves a dream-like narrative from granular text fragments in a directory. Connects ideas based on adjacency and flow.",
          inputSchema: zodToJsonSchema(
            z.object({
              path: z.string().describe("Directory path to scan for text/markdown files"),
              pattern: z.string().optional().describe("Glob pattern (default: **/*.md)"),
              length: z.number().optional().describe("Approximate number of granules to weave (default: 10)"),
              seed: z.string().optional().describe("Optional seed word to start the dream"),
            })
          ),
        },
      ],
    }));

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      if (request.params.name !== "weave_dream") {
        throw new Error(`Unknown tool: ${request.params.name}`);
      }

      const args = request.params.arguments as any;
      const dirPath = args.path;
      const pattern = args.pattern || "**/*.md";
      const length = args.length || 10;
      const seed = args.seed;

      try {
        const dream = await this.weaveDream(dirPath, pattern, length, seed);
        return {
          content: [
            {
              type: "text",
              text: dream,
            },
          ],
        };
      } catch (error: any) {
        return {
          content: [
            {
              type: "text",
              text: `Error weaving dream: ${error.message}`,
            },
          ],
          isError: true,
        };
      }
    });
  }

  private async weaveDream(dirPath: string, pattern: string, length: number, seed?: string): Promise<string> {
    // 1. Gather Granules
    const files = await glob(pattern, { cwd: dirPath, absolute: true });
    const granules: Granule[] = [];

    for (const file of files) {
      const content = await fs.readFile(file, "utf-8");
      // Split by double newline (paragraphs)
      const paragraphs = content.split(/\n\s*\n/);
      
      paragraphs.forEach((p, i) => {
        const cleanText = p.trim();
        if (cleanText.length > 20) { // Ignore tiny fragments
          granules.push({
            id: `${path.basename(file)}#${i}`,
            content: cleanText,
            keywords: this.extractKeywords(cleanText),
            source: file
          });
        }
      });
    }

    if (granules.length === 0) {
      return "The void is empty. No granules found to weave.";
    }

    // 2. Weave (Random Walk with Affinity)
    let current: Granule;
    
    // Pick start
    if (seed) {
      const matches = granules.filter(g => g.content.toLowerCase().includes(seed.toLowerCase()));
      current = matches.length > 0 
        ? matches[Math.floor(Math.random() * matches.length)] 
        : granules[Math.floor(Math.random() * granules.length)];
    } else {
      current = granules[Math.floor(Math.random() * granules.length)];
    }

    const dreamPath: Granule[] = [current];
    const visited = new Set<string>([current.id]);

    for (let i = 0; i < length - 1; i++) {
      const next = this.findNextGranule(current, granules, visited);
      if (!next) break; // Dead end
      
      dreamPath.push(next);
      visited.add(next.id);
      current = next;
    }

    // 3. Format Output
    const narrative = `✨ DREAM WEAVE (${dreamPath.length} fragments)\n\n` + 
           dreamPath.map(g => `${g.content}\n\n--- *drift to ${path.basename(g.source)}* ---\n`).join("\n");

    // 4. Save to Journal
    await this.saveToJournal(dreamPath, narrative, seed);

    return narrative;
  }

  private async saveToJournal(dreamPath: Granule[], narrative: string, seed?: string) {
    const memoryDir = process.env.MEMORY_DIR || path.join(process.env.HOME || "/tmp", ".cache/mcp-dream-weaver");
    
    try {
      await fs.mkdir(memoryDir, { recursive: true });
      
      const entry: DreamJournalEntry = {
        id: randomUUID(),
        timestamp: new Date().toISOString(),
        seed,
        length: dreamPath.length,
        granules: dreamPath.map(g => ({
          id: g.id,
          content: g.content,
          source: g.source,
          keywords: Array.from(g.keywords)
        })),
        narrative
      };

      const filename = `dream-${entry.timestamp.replace(/[:.]/g, "-")}.json`;
      await fs.writeFile(path.join(memoryDir, filename), JSON.stringify(entry, null, 2));
      console.error(`Dream saved to ${path.join(memoryDir, filename)}`);
    } catch (error) {
      console.error("Failed to save dream journal:", error);
    }
  }

  private findNextGranule(current: Granule, all: Granule[], visited: Set<string>): Granule | null {
    // Calculate affinity based on shared keywords
    const candidates = all.filter(g => !visited.has(g.id));
    
    if (candidates.length === 0) return null;

    // Simple weighted random selection based on overlap
    const scored = candidates.map(g => {
      let overlap = 0;
      current.keywords.forEach(k => {
        if (g.keywords.has(k)) overlap++;
      });
      return { granule: g, score: overlap };
    });

    // Sort by score desc
    scored.sort((a, b) => b.score - a.score);

    // Pick from top 3 or random if no overlap
    const topN = 3;
    const pool = scored.slice(0, topN).filter(x => x.score > 0);
    
    if (pool.length > 0) {
      return pool[Math.floor(Math.random() * pool.length)].granule;
    } else {
      // Jump to random (dream logic: sudden shift)
      return candidates[Math.floor(Math.random() * candidates.length)];
    }
  }

  private extractKeywords(text: string): Set<string> {
    const words = text.toLowerCase()
      .replace(/[^\w\s]/g, "")
      .split(/\s+/)
      .filter(w => w.length > 4); // Simple filter for "meaningful" words
    return new Set(words);
  }

  async run() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error("Dream Weaver Server running on stdio");
  }
}

// Helper for Zod schema
function zodToJsonSchema(schema: any): any {
  return {
    type: "object",
    properties: {
      path: { type: "string", description: "Directory path to scan for text/markdown files" },
      pattern: { type: "string", description: "Glob pattern (default: **/*.md)" },
      length: { type: "number", description: "Approximate number of granules to weave (default: 10)" },
      seed: { type: "string", description: "Optional seed word to start the dream" }
    },
    required: ["path"]
  };
}

const server = new DreamWeaverServer();
server.run().catch(console.error);
