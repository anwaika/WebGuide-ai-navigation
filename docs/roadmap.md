# Implementation Roadmap (MVP First)

This document maps out the phased implementation plan for **WebGuide**, prioritizing key agent interactions first to establish a functional End-to-End loop before introducing dynamic maps and recovery scripts.

---

## Phase 1: Core Orchestration Loop (MVP)
*Goal: Set up the communication backbone and allow a user request to run through semantic analysis.*

1. **Setup Shared State and Event Bus**:
   - Establish `WorkspaceState` types.
   - Implement `EventBus` to handle subscriptions and state propagation logs.
2. **Implement Core Agent Trio**:
   - `OrchestratorAgent`: Receives goals and handles core step-by-step routing loops.
   - `IntentAgent`: Decomposes user goals into raw subtasks.
   - `ExplanationAgent`: Translates steps and state transitions to the user interface.
3. **Validation Milestone**:
   - Run a simulated user command (e.g. "Pay utility bill") and verify that it correctly transitions:
     `USER_GOAL_SUBMITTED` -> `RESOLVE_INTENT` -> `INTENT_RESOLVED` -> `EXPLAIN_STATUS`.

---

## Phase 2: Navigation & Safety Audits
*Goal: Integrate path formulation and enforce PII masking policies.*

1. **Implement Planning and Safety Agents**:
   - `NavigationPlanningAgent`: Resolves subtasks into deterministic DOM selectors.
   - `SafetyAgent`: Audits computed paths, scans input strings for SSN/Credit Card regexes, and registers `PIIWarning` nodes.
2. **Verify Policy Checks**:
   - Integrate Fetch MCP to load external policy files.
   - Run verification checks to ensure high-risk commands trigger safety blockages.

---

## Phase 3: Dynamic Mapping & Browser Integration
*Goal: Intercept active page structure and map the layout complexity.*

1. **Browser MCP Integration**:
   - Implement `parseDOM` handler inside the extension content script.
2. **Implement Mapping Agent**:
   - `WebsiteMappingAgent`: Consumes browser inputs and constructs nodes for `WebGraphNode`.
   - Calculate complexity metrics to populate the state visualizer.
3. **Verify DOM Interception**:
   - Ensure DOM changes update the website graph structure and generate navigation edges.

---

## Phase 4: Recovery and Resiliency
*Goal: Gracefully heal paths when elements fail to appear.*

1. **Implement Recovery Agent**:
   - Detect `EXECUTION_STEP_FAILED` alerts.
   - Execute selector fuzzy matching, backdrop modal dismissals, or state-reset backtrack actions.
2. **Filesystem Logging**:
   - Integrate Filesystem MCP to export final activity graphs and session outcomes.
