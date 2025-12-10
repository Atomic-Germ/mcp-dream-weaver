# MCP Dream Weaver API Reference

Complete API documentation for Dream Weaver—the tool that weaves text fragments into narrative dreams through semantic adjacency.

## Overview

Dream Weaver provides a single, powerful tool for transforming static collections of text files into fluid, interconnected narratives. It:

1. **Scans** a directory for markdown/text files
2. **Granularizes** files into atomic paragraphs
3. **Analyzes** keyword and concept adjacency
4. **Weaves** a random walk through concepts guided by thematic affinity
5. **Generates** a poetic narrative and saves to dream journal

## Table of Contents

- [Core Tool](#core-tool)
  - [weave_dream](#weave_dream)
- [Data Model](#data-model)
- [Algorithm](#algorithm)
- [Configuration](#configuration)
- [Error Handling](#error-handling)
- [Integration](#integration)

---

## Core Tool

### weave_dream

Weaves a dream-like narrative from granular text fragments in a directory, connecting ideas based on concept adjacency and semantic flow.

**Input Schema:**

```typescript
{
  path: string;                    // ✅ Required: Directory path to scan
  pattern?: string;                // Optional: Glob pattern (default: "**/*.md")
  length?: number;                 // Optional: Approximate granules to weave (default: 10)
  seed?: string;                   // Optional: Seed concept to start dream
}
```

**Returns:**

```typescript
{
  content: [{
    type: "text",
    text: string  // The woven dream narrative
  }]
}
```

**Example Request:**

```javascript
const response = await callTool({
  name: "weave_dream",
  arguments: {
    path: "/path/to/notes",
    pattern: "**/*.md",
    length: 15,
    seed: "consciousness"
  }
});

// Returns narrative like:
// "Consciousness emerges from the patterns of thought.
//  Each synapse a bridge, each neuron a miniature cosmos.
//  In the fabric of awareness, meaning crystallizes..."
```

**Example Response:**

```typescript
{
  content: [{
    type: "text",
    text: "In the garden of constraint, creativity blooms.\nFrom structure springs freedom, paradoxically intertwined.\nEach boundary becomes a canvas for emergence.\n\nWhere once stood rigid walls, now flows water—\nrespecting the banks yet carving new paths.\nThe river of thought meanders through valleys of doubt...\n\nDream journal saved to: ~/.cache/mcp-dream-weaver/dreams/dream_2025-12-08_143015.json"
  }]
}
```

---

## Data Model

### Granule

A single atomic unit extracted from files:

```typescript
interface Granule {
  text: string;              // Paragraph/section content
  source: string;            // File path it came from
  keywords: string[];        // Extracted key concepts
  lineNumber?: number;       // Starting line in source
}
```

### Dream Journal Entry

Automatically saved after weaving:

```typescript
interface DreamJournalEntry {
  timestamp: ISO8601;        // When dream was woven
  seed?: string;             // Starting concept
  granuleCount: number;      // Number of granules woven
  conceptPath: string[];     // Sequence of concepts followed
  dream: string;             // Full narrative text
  sourcePath: string;        // Directory scanned
  pattern: string;           // Glob pattern used
  metadata: {
    totalGranulesAvailable: number;
    filesCovered: number;
    adjacencyDepth: number;  // How many hops in random walk
  }
}
```

### Example Dream Journal Entry

```json
{
  "timestamp": "2025-12-08T14:30:15.333Z",
  "seed": "constraint",
  "granuleCount": 12,
  "conceptPath": [
    "constraint",
    "creativity",
    "structure",
    "freedom",
    "paradox",
    "synthesis",
    "emergence",
    "harmony",
    "transcendence",
    "immanence",
    "resonance",
    "coherence"
  ],
  "dream": "In the garden of constraint...",
  "sourcePath": "/path/to/notes",
  "pattern": "**/*.md",
  "metadata": {
    "totalGranulesAvailable": 247,
    "filesCovered": 18,
    "adjacencyDepth": 12
  }
}
```

---

## Algorithm

### Step 1: Gathering Granules

1. Scan directory using glob `pattern` (default: `**/*.md`)
2. Read each matched file
3. Split by paragraph (double newline or markdown headers)
4. Extract keywords from each granule using TF-IDF-like heuristics
5. Store: `{ text, source, keywords, lineNumber }`

**Example granules from "creativity.md":**

```
Granule 1:
  text: "Constraints paradoxically enable creativity by providing structure."
  source: "notes/creativity.md"
  keywords: ["constraint", "creativity", "structure"]

Granule 2:
  text: "Artists working within genres often produce more innovative work."
  source: "notes/creativity.md"
  keywords: ["artist", "innovation", "genre"]
```

### Step 2: Adjacency Detection

For each granule, compute adjacency scores to all others:

```
Adjacency(G1, G2) = Jaccard(G1.keywords, G2.keywords)
                   = |G1 ∩ G2| / |G1 ∪ G2|
```

Example:
- G1.keywords: ["constraint", "creativity", "structure"]
- G2.keywords: ["creativity", "innovation", "structure"]
- Overlap: ["creativity", "structure"] = 2 words
- Union: 4 words
- Adjacency = 2/4 = 0.5 (50% similar)

High adjacency (>0.4) = thematic affinity.

### Step 3: Random Walk with Seeding

1. **Seed Selection**:
   - If `seed` provided: find granule containing seed keyword
   - Otherwise: pick random granule from all available

2. **Walk**:
   - For iteration 1 to `length`:
     - Current granule: extract text snippet
     - Find all adjacent granules (adjacency > 0.3)
     - Pick next via weighted random selection:
       - Higher adjacency = higher probability
       - Add small randomness to avoid determinism
     - Move to next granule

3. **Result**: Sequence of `length` granules forming a path

Example walk for `length=5, seed="constraint"`:

```
constraint
    ↓ (adjacency: 0.52)
creativity
    ↓ (adjacency: 0.45)
structure
    ↓ (adjacency: 0.38)
freedom
    ↓ (adjacency: 0.42)
paradox
```

### Step 4: Narrative Generation

1. Extract snippets from each granule in path (50-150 characters)
2. Connect with poetic transitional phrases:
   - "From X flows Y..."
   - "Where X dwells, Y emerges..."
   - "In the fabric of X, Y crystallizes..."
3. Interleave with conceptual bridges
4. Final narrative: ~200-500 words of flowing prose

### Step 5: Persistence

Save to dream journal:

```
Location: ~/.cache/mcp-dream-weaver/dreams/dream_{timestamp}.json
```

Contents:
- Full dream narrative
- Concept path (sequence of keywords)
- Metadata (files covered, granule count, etc.)
- Timestamp for tracking

---

## Configuration

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `MEMORY_DIR` | `~/.cache/mcp-dream-weaver` | Directory for dream journals |

### Setting Configuration

```bash
export MEMORY_DIR=/custom/path/to/dreams
npm start
```

Dream journals will save to: `/custom/path/to/dreams/dreams/dream_{timestamp}.json`

### Directory Structure

```
~/.cache/mcp-dream-weaver/
├── dreams/
│   ├── dream_2025-12-08_140000.json
│   ├── dream_2025-12-08_143015.json
│   └── dream_2025-12-08_150000.json
└── (cache files)
```

---

## Error Handling

All errors return in standard MCP format:

```typescript
{
  content: [{
    type: "text",
    text: "Error message describing what went wrong"
  }],
  isError: true
}
```

### Common Errors

| Error | Cause | Solution |
|-------|-------|----------|
| `ENOENT: no such file or directory` | Path doesn't exist | Verify `path` parameter |
| `No granules found matching pattern` | Pattern didn't match any files | Check glob pattern syntax |
| `Directory is empty` | No files in directory | Add markdown files to directory |
| `Permission denied` | Can't read files | Check file permissions |
| `Memory directory not writable` | Can't save dream journal | Check `~/.cache/mcp-dream-weaver` permissions |

### Example Error

```javascript
{
  content: [{
    type: "text",
    text: "Error weaving dream: ENOENT: no such file or directory, scandir '/nonexistent/path'"
  }],
  isError: true
}
```

---

## Behavior Details

### Default Values

```typescript
{
  pattern: "**/*.md",     // Markdown files only
  length: 10,             // 10 granules in dream
  seed: undefined         // Random start
}
```

### Keyword Extraction

Keywords extracted using:
1. **Frequency analysis**: More frequent words weighted higher
2. **Stop-word filtering**: Common words (the, a, is) removed
3. **Length filtering**: Single letters excluded
4. **Noun heuristics**: Words ending in -ity, -ness, -tion favored

Example:
```
Text: "Consciousness emerges from the patterns of thought"
Stop words removed: "Consciousness emerges patterns thought"
Noun heuristics: ["consciousness", "emergence", "pattern"]
```

### Adjacency Thresholds

- **Follow**: Adjacency ≥ 0.40 (40% overlap)
- **Consider**: Adjacency ≥ 0.30 (30% overlap)
- **Ignore**: Adjacency < 0.30 (too dissimilar)

Random walk biases toward high-adjacency transitions (more thematic flow) but includes lower-adjacency jumps (~10% probability) for creative leaps.

### Granule Size

Files split by:
1. Double newlines (`\n\n`) — paragraphs
2. Markdown headers (`# `, `## `, etc.)
3. Maximum paragraph: 1000 characters

This creates atomic, digestible units.

---

## Integration Scenarios

### Scenario 1: Reflect on Research Notes

```bash
# Directory contains research papers, articles, notes
cd /path/to/research

# Weave a dream to see thematic connections
weave_dream --path . --pattern "*.md" --length 20
```

**Result**: Narrative connecting insights across papers without explicit structure.

### Scenario 2: Meditate on Specific Topic

```javascript
// Start with "consciousness" and follow thematic threads
const dream = await callTool({
  name: "weave_dream",
  arguments: {
    path: "/path/to/philosophy/notes",
    seed: "consciousness",
    length: 12
  }
});
```

**Result**: Poetic exploration of consciousness concept through your notes.

### Scenario 3: Daily Journaling

```bash
# Weave yesterday's journal entries into a dream reflection
weave_dream --path /journal/2025-12-07 --pattern "*.md"
```

**Result**: Narrative summary of the day's thoughts and feelings.

### Integration with mcp-bridge

Use Dream Weaver to reflect on meditation-critique cycles:

```typescript
// After multiple meditation-critique cycles
// Get session traces from bridge
const traces = await bridge.callTool("bridge_get_session_trace", {});

// Export to markdown files
for (const trace of traces) {
  fs.writeFileSync(
    `/tmp/session-traces/${trace.id}.md`,
    `# Trace ${trace.id}\nMode: ${trace.mode}\n\nInsights: ${trace.insights?.extractedPatterns.join(", ")}`
  );
}

// Weave into dream narrative
const dream = await dreamWeaver.callTool("weave_dream", {
  path: "/tmp/session-traces",
  seed: "meditation"
});
```

**Result**: Narrative exploring the meditation-critique journey.

---

## Performance Characteristics

| Operation | Typical Time | Notes |
|-----------|--------------|-------|
| Scan 50 files | 100-300ms | Depends on file size, I/O |
| Extract granules | 50-200ms | Depends on total text |
| Build adjacency matrix | 50-150ms | O(granules²) comparisons |
| Random walk | 10-50ms | O(length) iterations |
| Generate narrative | 50-100ms | Text interpolation + writing |
| Save to journal | 20-50ms | JSON serialization + disk |
| **Total**: 50 files | 300-850ms | Typical end-to-end |

### Memory Usage

- **Granules**: ~1KB per granule (text + metadata)
- **Adjacency matrix**: O(granules²) entries, ~8 bytes each
- **Example**: 200 granules ≈ 200KB + 320KB = 520KB total

---

## Example: Step-by-Step

### Input

Directory: `/tmp/notes/`

**File 1: constraint.md**
```markdown
# Constraints and Creativity

Constraints paradoxically enable creativity.
They provide structure, boundaries within which ideas flourish.

Artists working in established genres often produce innovative work.
The sonnet form enabled Shakespeare's genius.
```

**File 2: freedom.md**
```markdown
# Freedom and Structure

Complete freedom can paralyze. The paradox of choice.

Yet excessive structure stifles originality. Balance is key.
Where constraints enable, freedom empowers exploration.
```

### Processing

**Step 1: Granularize**
```
Granule 1: "Constraints paradoxically enable..."
  keywords: ["constraint", "creativity", "structure"]
  
Granule 2: "Artists working in established genres..."
  keywords: ["artist", "innovation", "genre"]
  
Granule 3: "Complete freedom can paralyze..."
  keywords: ["freedom", "choice", "paralyze"]
  
Granule 4: "Excessive structure stifles..."
  keywords: ["structure", "originality", "balance"]
```

**Step 2: Adjacency**
```
G1 → G2: 0.33 (share "creativity"? No. "structure"? No. "artist"? No. = 0/3)
G1 → G3: 0.25 (share "constraint"? Yes. = 1/4)
G1 → G4: 0.50 (share "structure"? Yes. = 1/2)
G3 → G4: 0.50 (share "structure", "freedom"? G3 has "freedom"? No. = 1/2)
```

**Step 3: Walk**
```
Seed: "constraint" (G1)
  ↓ Pick G4 (adjacency 0.50)
G4: "Excessive structure stifles..."
  ↓ Pick G3 (adjacency 0.50)
G3: "Complete freedom can paralyze..."
  ↓ Pick G2 (lower adjacency, creative leap)
G2: "Artists working in established genres..."
```

**Step 4: Narrative**
```
"In the cradle of constraints, creativity stirs.
Where structure holds firm, ideas crystallize into form.
Yet excessive rigidity suffocates—
when structure becomes prison, freedom must be sought.
The paradox resolved: complete freedom paralyzes,
while artists working within established forms transcend them.
Where boundaries define space, innovation finds its voice."
```

**Step 5: Saved Journal Entry**
```json
{
  "timestamp": "2025-12-08T14:30:15.333Z",
  "seed": "constraint",
  "granuleCount": 4,
  "conceptPath": ["constraint", "structure", "freedom", "artist"],
  "dream": "In the cradle of constraints...",
  "sourcePath": "/tmp/notes",
  "pattern": "**/*.md",
  "metadata": {
    "totalGranulesAvailable": 4,
    "filesCovered": 2,
    "adjacencyDepth": 4
  }
}
```

---

## Tips & Tricks

### 1. Rich Source Material

Dream Weaver works best with diverse, overlapping concepts:

✅ Good: Mix of philosophy, science, art, psychology notes  
❌ Bad: Single narrow topic with no cross-pollination

### 2. Seed Selection

Choose seeds strategically:

```javascript
// Explore creativity
weave_dream({ path: "/notes", seed: "creativity" })

// Explore consciousness
weave_dream({ path: "/notes", seed: "consciousness" })

// Random walk (novel connections)
weave_dream({ path: "/notes" })  // seed omitted
```

### 3. Adjusting Length

- **Short dreams** (5-8): Quick snapshots, fast generation
- **Medium dreams** (10-15): Balanced exploration
- **Long dreams** (20+): Deep thematic journeys

### 4. Pattern Filtering

Narrow focus with glob patterns:

```javascript
// Only philosophy notes
weave_dream({ path: "/notes", pattern: "philosophy/*.md" })

// Only recent files
weave_dream({ path: "/notes", pattern: "*2025-12*.md" })

// Multiple patterns (expand glob syntax)
weave_dream({ path: "/notes", pattern: "{philosophy,science}/*.md" })
```

### 5. Batch Processing

Generate multiple dreams to explore different aspects:

```bash
# Explore multiple seeds from same directory
weave_dream --path /notes --seed consciousness
weave_dream --path /notes --seed freedom
weave_dream --path /notes --seed creation
```

Compare generated dreams to see different thematic paths through same source material.

---

## Related Documentation

- **README.md**: Overview and getting started
- **mcp-bridge/API.md**: Session logging and mode-switching
- **mcp-creative/API.md**: Meditation and insight generation
- **mcp-consult/docs/API_REFERENCE.md**: Critique and consultation

---

## Inspiration & Theory

Dream Weaver was born from the meditation:

> "Cascade connection bridge adjacent static minimal granular dream recurse."

This encodes:
- **Cascade**: The flowing narrative output
- **Connection/Bridge**: The keyword-matching adjacency logic
- **Adjacent**: The affinity scoring and random walk
- **Static/Minimal/Granular**: Treatment of files as atomic units
- **Dream/Recurse**: The narrative generation and iterative traversal

The tool transforms static text (files) into fluid thought (narrative) by following the threads of meaning already woven through your notes.

