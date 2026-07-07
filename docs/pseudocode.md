# Algorithmic Pseudocode

This document details the pseudocode for the core algorithms of **WebGuide**.

---

## 1. Website Graph Construction

This algorithm parses the active DOM from the Browser MCP, extracts interactive nodes, calculates complexity heuristics, and registers or updates the navigation graph.

```typescript
function buildWebsiteGraph(currentURL: string, parsedDOM: ParsedDOMState, activeGraph: WebsiteGraph): WebsiteGraph {
  // 1. Generate unique identifier for this page layout state
  const nodeHash = calculateLayoutHash(parsedDOM.interactiveElements);
  
  // 2. Extract interactive elements and filter noise
  const interactiveNodes = parsedDOM.interactiveElements.filter(el => {
    return isButton(el) || isLink(el) || isInputField(el) || isSelect(el);
  });

  // 3. Compute Complexity Score for Heatmap visualization
  const elementCount = interactiveNodes.length;
  const maxNestingDepth = getDOMMaxNesting(parsedDOM);
  const formCount = countFormContainers(parsedDOM);
  const complexityScore = (elementCount * 1.5) + (maxNestingDepth * 2.0) + (formCount * 5.0);

  // 4. Create or update Graph Node
  const nodeExists = activeGraph.nodes[nodeHash] !== undefined;
  if (!nodeExists) {
    activeGraph.nodes[nodeHash] = {
      id: nodeHash,
      url: currentURL,
      title: parsedDOM.title,
      elements: interactiveNodes,
      complexityScore: complexityScore,
      isFormPage: formCount > 0,
      connections: []
    };
  }

  // 5. Connect previous node to new node if navigation just occurred
  if (activeGraph.currentNodeId && activeGraph.currentNodeId !== nodeHash) {
    const edgeExists = activeGraph.edges.some(edge => 
      edge.sourceNodeId === activeGraph.currentNodeId && edge.targetNodeId === nodeHash
    );

    if (!edgeExists) {
      const lastAction = getLastExecutedAction();
      const newEdge = {
        sourceNodeId: activeGraph.currentNodeId,
        targetNodeId: nodeHash,
        triggerSelector: lastAction.selector,
        actionType: lastAction.type
      };
      
      activeGraph.edges.push(newEdge);
      activeGraph.nodes[activeGraph.currentNodeId].connections.push(newEdge);
    }
  }

  return activeGraph;
}
```

---

## 2. Goal Decomposition

Translates raw user objectives into structured subtasks using semantic parsing.

```typescript
function decomposeUserGoal(goalText: string, websitePolicies: Policy[]): SubTask[] {
  // 1. Tokenize and extract target verbs and entities
  const actionType = classifyAction(goalText); // e.g., DOWNLOAD, SUBMIT_FORM, QUERY
  const entities = extractEntities(goalText);    // e.g., { document: "tax return", year: "2025" }

  const subtasks: SubTask[] = [];

  // 2. Query policy limits via Fetch MCP
  const policyMatches = verifyPolicies(actionType, entities, websitePolicies);
  if (policyMatches.isBlocked) {
    throw new Error(`Goal violates policy: ${policyMatches.reason}`);
  }

  // 3. Decompose into concrete navigation blocks
  if (actionType === 'DOWNLOAD') {
    subtasks.push({
      id: "task-1",
      description: "Navigate to account or document portal directory",
      status: "pending",
      assignedAgent: "WebsiteMappingAgent"
    });
    subtasks.push({
      id: "task-2",
      description: `Locate search filters matching parameters: ${JSON.stringify(entities)}`,
      status: "pending",
      assignedAgent: "NavigationPlanningAgent"
    });
    subtasks.push({
      id: "task-3",
      description: "Trigger download click and verify file payload",
      status: "pending",
      assignedAgent: "SafetyAgent"
    });
  } else {
    // Default fallback structural decomposition
    subtasks.push({
      id: "task-1",
      description: "Locate main dashboard landing targets",
      status: "pending",
      assignedAgent: "WebsiteMappingAgent"
    });
  }

  return subtasks;
}
```

---

## 3. Path Simulation

Validates a generated navigation plan by dry-running transitions on the graph model before execution.

```typescript
function simulatePath(graph: WebsiteGraph, startNodeId: string, plan: NavigationPlan): boolean {
  let virtualStateNode = graph.nodes[startNodeId];
  if (!virtualStateNode) return false;

  for (const step of plan.steps) {
    // 1. Verify if step selector matches an element in current state node
    const matchingElement = virtualStateNode.elements.find(el => el.selector === step.targetSelector);
    if (!matchingElement) {
      console.warn(`Simulation failed: Selector "${step.targetSelector}" not found in node state.`);
      return false;
    }

    // 2. Identify if there's a registered edge on this action
    const transitionEdge = virtualStateNode.connections.find(edge => 
      edge.triggerSelector === step.targetSelector && edge.actionType === step.action
    );

    if (transitionEdge) {
      // Transition to next state node in simulation
      virtualStateNode = graph.nodes[transitionEdge.targetNodeId];
    } else {
      // If no edge exists but element is verified, assume click creates a new simulated dynamic state
      console.log(`Simulation: Step verified. Selector is active.`);
    }
  }

  return true; // Whole plan navigated successfully in graph model
}
```

---

## 4. Recovery and Replanning

Executes a self-healing flow when web page elements shift or dynamic elements block execution.

```typescript
function recoverAndReplan(
  failedStep: NavigationStep,
  activeDOM: ParsedDOMState,
  activePlan: NavigationPlan,
  graph: WebsiteGraph
): NavigationPlan {
  
  // 1. Search for matching elements using fuzzy matches (classNames, text labels, ARIA tags)
  const alternativeSelector = findFuzzySelector(failedStep.targetSelector, activeDOM);
  
  if (alternativeSelector) {
    // Patch plan in-place with new selector and retry
    activePlan.steps[failedPlan.currentStepIndex].targetSelector = alternativeSelector;
    return activePlan;
  }

  // 2. Look for modal backdrops blocking view
  const modalCloseBtn = detectOverlappingModal(activeDOM);
  if (modalCloseBtn) {
    // Inject a recovery step to clear the modal, then re-inject original step
    activePlan.steps.splice(activePlan.currentStepIndex, 0, {
      stepNumber: activePlan.currentStepIndex + 1,
      description: "Dismiss blocking modal popup",
      targetSelector: modalCloseBtn,
      action: "click",
      validationCriteria: "Modal selector is removed from viewport",
      isCompleted: false
    });
    reindexSteps(activePlan);
    return activePlan;
  }

  // 3. Fallback: Backtrack to the last successful URL/state and calculate a completely new route
  const previousNode = graph.nodes[graph.currentNodeId];
  if (previousNode && previousNode.url !== activeDOM.url) {
    triggerBrowserBacktrack(previousNode.url);
  }

  // Generate completely new plan from backtrack node
  return recomputePlanFromState(graph, graph.currentNodeId, activePlan.goalId);
}
```

---

## 5. PII Detection

Scans input payloads and DOM fields before any values are written or submitted.

```typescript
function scanAndProtectPII(inputValue: string, selector: string): PIIResult {
  const piiPatterns = {
    SSN: /^\d{3}-\d{2}-\d{4}$/,
    CREDIT_CARD: /^(?:4[0-9]{12}(?:[0-9]{3})?|5[1-5][0-9]{14})$/,
    EMAIL: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/,
    PHONE: /^\+?1?\s*\(?[0-9]{3}\)?[-.\s]*[0-9]{3}[-.\s]*[0-9]{4}$/
  };

  for (const [type, pattern] of Object.entries(piiPatterns)) {
    if (pattern.test(inputValue)) {
      return {
        detected: true,
        type: type as PIIWarning['detectedType'],
        riskLevel: 'high',
        actionRequired: 'MASK_AND_CONFIRM'
      };
    }
  }

  // Scan selector and context label keywords (e.g. name="ssn", placeholder="Social Security")
  if (selector.toLowerCase().includes('ssn') || selector.toLowerCase().includes('password')) {
    return {
      detected: true,
      type: 'CUSTOM_PII',
      riskLevel: 'medium',
      actionRequired: 'NOTIFY_USER'
    };
  }

  return { detected: false };
}
```
