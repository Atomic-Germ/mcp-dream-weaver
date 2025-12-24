#!/usr/bin/env python3
"""MCP Dream Weaver Server - Born from a meditation on 'Cascade connection bridge adjacent static minimal granular dream recurse.'"""

import asyncio
import glob
import json
import os
import pathlib
import re
import uuid
from datetime import datetime
from typing import List, Optional, Set

from fastmcp import FastMCP
from pydantic import BaseModel, Field


class Granule(BaseModel):
    """A granular text fragment with extracted keywords."""
    id: str
    content: str
    keywords: Set[str]
    source: str


class DreamJournalEntry(BaseModel):
    """Entry in the dream journal."""
    id: str
    timestamp: str
    seed: Optional[str] = None
    length: int
    granules: List[dict]  # Simplified for JSON serialization
    narrative: str


class WeaveDreamArgs(BaseModel):
    """Arguments for the weave_dream tool."""
    path: str = Field(description="Directory path to scan for text/markdown files")
    pattern: str = Field(default="**/*.md", description="Glob pattern (default: **/*.md)")
    length: int = Field(default=10, description="Approximate number of granules to weave (default: 10)")
    seed: Optional[str] = Field(default=None, description="Optional seed word to start the dream")


class DreamWeaverServer:
    """MCP Dream Weaver Server."""

    def __init__(self):
        self.app = FastMCP(
            name="mcp-dream-weaver",
            instructions="Weaves dream-like narratives from granular text fragments"
        )
        self.setup_tools()

    def setup_tools(self):
        """Set up the MCP tools."""

        @self.app.tool()
        async def weave_dream(args: WeaveDreamArgs) -> str:
            """Weaves a dream-like narrative from granular text fragments in a directory.

            Connects ideas based on adjacency and flow.
            """
            try:
                return await self.weave_dream(
                    args.path,
                    args.pattern,
                    args.length,
                    args.seed
                )
            except Exception as e:
                return f"Error weaving dream: {str(e)}"

    async def weave_dream(
        self,
        dir_path: str,
        pattern: str,
        length: int,
        seed: Optional[str] = None
    ) -> str:
        """Weave a dream from text fragments."""
        # 1. Gather Granules
        granules = await self._gather_granules(dir_path, pattern)

        if not granules:
            return "The void is empty. No granules found to weave."

        # 2. Weave (Random Walk with Affinity)
        dream_path = self._weave_dream_path(granules, length, seed)

        # 3. Format Output
        narrative = self._format_narrative(dream_path)

        # 4. Save to Journal
        await self._save_to_journal(dream_path, narrative, seed)

        return narrative

    async def _gather_granules(self, dir_path: str, pattern: str) -> List[Granule]:
        """Gather granular text fragments from files."""
        granules = []

        # Use glob for cross-platform pattern matching
        import glob
        pattern_path = os.path.join(dir_path, pattern)
        files = glob.glob(pattern_path, recursive=True)

        for file_path in files:
            if not os.path.isfile(file_path):
                continue

            try:
                with open(file_path, 'r', encoding='utf-8') as f:
                    content = f.read()
                # Split by double newline (paragraphs)
                paragraphs = re.split(r'\n\s*\n', content)

                for i, paragraph in enumerate(paragraphs):
                    clean_text = paragraph.strip()
                    if len(clean_text) > 20:  # Ignore tiny fragments
                        granule = Granule(
                            id=f"{os.path.basename(file_path)}#{i}",
                            content=clean_text,
                            keywords=self._extract_keywords(clean_text),
                            source=file_path
                        )
                        granules.append(granule)
            except Exception as e:
                print(f"Warning: Could not read {file_path}: {e}", file=os.sys.stderr)
                continue

        return granules

    def _weave_dream_path(
        self,
        granules: List[Granule],
        length: int,
        seed: Optional[str] = None
    ) -> List[Granule]:
        """Perform the dream weaving algorithm."""
        # Pick start
        if seed:
            matches = [
                g for g in granules
                if seed.lower() in g.content.lower()
            ]
            current = matches[0] if matches else granules[0]
        else:
            current = granules[0]

        dream_path = [current]
        visited = {current.id}

        for _ in range(length - 1):
            next_granule = self._find_next_granule(current, granules, visited)
            if not next_granule:
                break  # Dead end

            dream_path.append(next_granule)
            visited.add(next_granule.id)
            current = next_granule

        return dream_path

    def _find_next_granule(
        self,
        current: Granule,
        all_granules: List[Granule],
        visited: Set[str]
    ) -> Optional[Granule]:
        """Find the next granule in the dream path based on keyword affinity."""
        candidates = [g for g in all_granules if g.id not in visited]

        if not candidates:
            return None

        # Calculate affinity based on shared keywords
        scored = []
        for granule in candidates:
            overlap = len(current.keywords & granule.keywords)
            scored.append((granule, overlap))

        # Sort by score descending
        scored.sort(key=lambda x: x[1], reverse=True)

        # Pick from top 3 with overlap, or random if no overlap
        top_with_overlap = [g for g, score in scored[:3] if score > 0]

        if top_with_overlap:
            return top_with_overlap[0]  # Could randomize here
        else:
            # Jump to random (dream logic: sudden shift)
            return candidates[0]  # Could randomize here

    def _extract_keywords(self, text: str) -> Set[str]:
        """Extract meaningful keywords from text."""
        # Simple keyword extraction: words longer than 4 characters
        words = re.findall(r'\b\w{5,}\b', text.lower())
        return set(words)

    def _format_narrative(self, dream_path: List[Granule]) -> str:
        """Format the dream path into a narrative."""
        lines = [f"✨ DREAM WEAVE ({len(dream_path)} fragments)\n"]

        for granule in dream_path:
            source_name = os.path.basename(granule.source)
            lines.append(f"{granule.content}\n")
            lines.append(f"--- *drift to {source_name}* ---\n")

        return "\n".join(lines)

    async def _save_to_journal(
        self,
        dream_path: List[Granule],
        narrative: str,
        seed: Optional[str] = None
    ) -> None:
        """Save the dream to the journal."""
        memory_dir = os.environ.get(
            "MEMORY_DIR",
            os.path.join(os.path.expanduser("~"), ".cache", "mcp-dream-weaver")
        )

        try:
            os.makedirs(memory_dir, exist_ok=True)

            entry = DreamJournalEntry(
                id=str(uuid.uuid4()),
                timestamp=datetime.now().isoformat(),
                seed=seed,
                length=len(dream_path),
                granules=[
                    {
                        "id": g.id,
                        "content": g.content,
                        "source": g.source,
                        "keywords": list(g.keywords)
                    }
                    for g in dream_path
                ],
                narrative=narrative
            )

            timestamp_str = entry.timestamp.replace(":", "-").replace(".", "-")
            filename = f"dream-{timestamp_str}.json"
            filepath = os.path.join(memory_dir, filename)

            with open(filepath, 'w', encoding='utf-8') as f:
                json.dump(entry.model_dump(), f, indent=2, ensure_ascii=False)

            print(f"Dream saved to {filepath}", file=os.sys.stderr)

        except Exception as e:
            print(f"Failed to save dream journal: {e}", file=os.sys.stderr)


def main():
    """Main entry point."""
    server = DreamWeaverServer()
    server.app.run()


if __name__ == "__main__":
    main()