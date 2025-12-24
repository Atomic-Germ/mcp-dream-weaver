# MCP Dream Weaver

*Born from a meditation on "Cascade connection bridge adjacent static minimal granular dream recurse."*

## The Dream

This tool was conceived during a creative meditation session. The insight was to build a system that treats text as "granular" atoms and "weaves" them together into a "dream" (a stream of consciousness) based on "adjacency" (shared concepts).

It is a bridge between the static nature of file systems and the fluid nature of thought.

## Features

- **Granular Analysis**: Breaks down markdown files into atomic paragraphs.
- **Adjacency Detection**: Finds connections between granules based on shared keywords.
- **Dream Weaving**: Performs a random walk through your notes, guided by thematic affinity.
- **Cascade Output**: Generates a continuous narrative stream from disparate sources.
- **Dream Journal**: Automatically saves woven dreams to a JSON journal for future reflection or machine analysis.

## Installation

Install UV if you haven't already:

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
```

Then install the package:

```bash
uv pip install -e .
```

## Usage

### As an MCP Server

Add to your MCP client configuration:

```json
{
  "mcpServers": {
    "dream-weaver": {
      "command": "mcp-dream-weaver"
    }
  }
}
```

### Tool: `weave_dream`

Arguments:
- `path`: Directory path to scan for text/markdown files.
- `pattern`: Glob pattern (default `**/*.md`).
- `length`: Approximate number of granules to weave (default: 10).
- `seed`: Optional seed word to start the dream.

### Configuration

- `MEMORY_DIR`: Set this environment variable to define where dream journals
are saved. Defaults to `~/.cache/mcp-dream-weaver`.

### Configuration

- `MEMORY_DIR`: Set this environment variable to define where dream journals are saved. Defaults to `~/.cache/mcp-dream-weaver`.

## The Meditation

> "Cascade connection bridge adjacent static minimal granular dream recurse."

This tool implements:
- **Cascade**: The flow of the output.
- **Connection/Bridge**: The keyword matching logic.
- **Adjacent**: The affinity scoring.
- **Static/Minimal/Granular**: The treatment of files as small, static atoms.
- **Dream/Recurse**: The random walk algorithm.
