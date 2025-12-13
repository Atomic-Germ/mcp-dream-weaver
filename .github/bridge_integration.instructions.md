---
applyTo: '**/*'
description: 'Design Proposal: Integrating mcp-dream-weaver into mcp-bridge'
---
#### Objective:
To enhance the mcp-bridge system by integrating mcp-dream-weaver into the flow, enabling deeper insight generation, dynamic concept memory weaving, and reflective critique synthesis.

---

### New Tool: `bridge_extend_context`
**Purpose**: Generate a thematic narrative that connects multiple meditation traces, creating a broader context for future meditations or critiques.

#### Input Schema:
```typescript
{
  sessionId: string;   // Required: Session ID to retrieve traces
  length?: number;     // Optional: Number of traces to include in the narrative
  seed?: string;       // Optional: Seed concept to guide the narrative
}
```

#### Output:
```typescript
{
  narrative: string;   // Generated narrative connecting meditation traces
  themes: string[];    // Extracted themes from the narrative
  message: string;     // Status message
}
```

#### Behavior:
1. Retrieve meditation traces from the session.
2. Use mcp-dream-weaver to weave a narrative from the traces.
3. Extract overarching themes and return them alongside the narrative.

---

### Enhancements to Existing Tools

#### 1. `bridge_get_insight_deepening`
- **Enhancement**: Use mcp-dream-weaver to generate meta-patterns and philosophical implications from meditation traces.
- **Output Addition**:
  - `narrative`: A reflective narrative summarizing the insights.
  - `metaThemes`: High-level themes derived from the narrative.

#### 2. `bridge_build_concept_memory`
- **Enhancement**: Integrate mcp-dream-weaver to weave narratives around stored concepts, creating a dynamic and interconnected knowledge graph.
- **Output Addition**:
  - `conceptNarrative`: A narrative connecting the concept to related ideas.

#### 3. `bridge_log_consult`
- **Enhancement**: Incorporate dream-weaving to synthesize critique results into reflective narratives.
- **Output Addition**:
  - `critiqueNarrative`: A narrative summarizing the critique feedback.

---

### New Step in the Flow: "Meta-Reflection"
**Purpose**: Analyze the session dream to suggest new directions or questions for the user.

#### Workflow:
1. **Input**: Session dream and extracted insights.
2. **Process**:
   - Use mcp-dream-weaver to analyze the dream and generate "bridging concepts."
   - Suggest new context words or questions for the next meditation or critique.
3. **Output**:
   - `bridgingConcepts`: Concepts that link the session's themes to future steps.
   - `guidingQuestions`: Questions to guide the user's next actions.

---

### Implementation Plan:
1. **Define `bridge_extend_context`**:
   - Implement the tool in index.ts.
   - Use mcp-dream-weaver to generate narratives.

2. **Enhance Existing Tools**:
   - Modify `bridge_get_insight_deepening`, `bridge_build_concept_memory`, and `bridge_log_consult` to include narrative synthesis.

3. **Test Integration**:
   - Write unit tests for the new tool and enhanced functionalities.
   - Validate the outputs against expected results.

4. **Document Changes**:
   - Update the API.md file to include the new tool and enhancements.
   - Provide examples for each updated tool.

