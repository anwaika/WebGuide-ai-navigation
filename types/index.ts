/**
 * WebGuide - Type-Safe Interfaces for Multi-Agent Navigation System
 */

// Supported Agent Roles
export type AgentRole =
  | 'OrchestratorAgent'
  | 'IntentAgent'
  | 'WebsiteMappingAgent'
  | 'NavigationPlanningAgent'
  | 'ExplanationAgent'
  | 'SafetyAgent'
  | 'RecoveryAgent';

// 1. Agent Messages Interface
export interface AgentMessage<T = any> {
  id: string;
  sender: AgentRole | 'User' | 'System';
  receiver: AgentRole | 'all';
  timestamp: number;
  type: string;
  payload: T;
  correlationId?: string; // Links related requests/responses
}

// 2. Shared Workspace State Interface
export interface WorkspaceState {
  sessionId: string;
  currentUserGoal: string | null;
  decomposedTasks: SubTask[];
  currentPlan: NavigationPlan | null;
  currentURL: string;
  parsedDOM: ParsedDOMState | null;
  activeGraph: WebsiteGraph | null;
  currentNodeId: string | null;
  history: GoalHistoryEntry[];
  piiWarnings: PIIWarning[];
  isRecoveryMode: boolean;
  systemHealthStatus: 'healthy' | 'degraded' | 'recovering';
}

export interface SubTask {
  id: string;
  description: string;
  status: 'pending' | 'in-progress' | 'completed' | 'failed';
  targetSelector?: string;
  assignedAgent?: AgentRole;
}

export interface ParsedDOMState {
  title: string;
  url: string;
  interactiveElements: InteractiveElement[];
  plainText: string;
  screenshotUrl?: string; // Base64 or URL
}

export interface InteractiveElement {
  id: string;
  tagName: string;
  type?: string; // e.g. submit, text, button
  selector: string;
  textContext: string;
  attributes: Record<string, string>;
  isPIISensitive: boolean;
}

export interface GoalHistoryEntry {
  timestamp: number;
  actionTaken: string;
  targetSelector?: string;
  success: boolean;
  mcpCalls: string[]; // List of MCP call IDs
}

// 3. Website Graph Nodes Interface
export interface WebGraphNode {
  id: string; // Typically a hash of the URL + DOM structure or layout
  url: string;
  title: string;
  elements: InteractiveElement[];
  complexityScore: number; // For Complexity Heatmap (calculated via density of elements/nested forms)
  isFormPage: boolean;
  connections: WebGraphEdge[];
}

export interface WebGraphEdge {
  sourceNodeId: string;
  targetNodeId: string;
  triggerSelector: string; // The selector clicked to navigate
  actionType: 'click' | 'submit' | 'select' | 'hover';
}

export interface WebsiteGraph {
  nodes: Record<string, WebGraphNode>;
  edges: WebGraphEdge[];
}

// 4. MCP Tool Call Interface
export interface MCPToolCall<TParams = any> {
  id: string;
  mcpServer: 'Browser' | 'Filesystem' | 'Fetch' | 'PDF';
  method: string; // e.g., 'parseDOM', 'saveGoalHistory', etc.
  params: TParams;
  timestamp: number;
}

export interface MCPToolResponse<TResult = any> {
  toolCallId: string;
  success: boolean;
  result?: TResult;
  error?: {
    code: string;
    message: string;
    stack?: string;
  };
}

// 5. Reasoning Events Interface
export interface ReasoningEvent {
  id: string;
  agentId: AgentRole;
  timestamp: number;
  observation: string;
  thought: string;
  rationale: string;
  proposedAction: string;
  confidenceScore: number; // 0.0 to 1.0
}

// 6. Recovery Events Interface
export interface RecoveryEvent {
  id: string;
  timestamp: number;
  failingAgent: AgentRole;
  errorType: 'DOM_CHANGED' | 'SELECTOR_NOT_FOUND' | 'NAVIGATION_TIMEOUT' | 'PII_BLOCKED' | 'API_ERROR';
  errorMessage: string;
  failingNodeId: string | null;
  replanStrategy: 'alternative_path' | 'backtrack' | 'user_intervention' | 'state_reset';
  previousPlanId: string;
  newPlanId?: string;
}

// 7. PII Warnings Interface
export interface PIIWarning {
  id: string;
  timestamp: number;
  detectedType: 'SSN' | 'CREDIT_CARD' | 'EMAIL' | 'PASSWORD' | 'PHONE' | 'CUSTOM_PII';
  elementSelector: string;
  maskedValue: string;
  riskLevel: 'low' | 'medium' | 'high';
  actionTaken: 'masked' | 'blocked' | 'user_notified';
}

// 8. Navigation Plans Interface
export interface NavigationPlan {
  id: string;
  goalId: string;
  steps: NavigationStep[];
  currentStepIndex: number;
  createdTimestamp: number;
  estimatedComplexity: number; // Overall complexity score sum
}

export interface NavigationStep {
  stepNumber: number;
  description: string;
  targetSelector: string;
  action: 'click' | 'type' | 'select' | 'hover' | 'wait' | 'verify';
  value?: string; // For typing/selection
  validationCriteria: string; // Prompt description of how to verify step success
  isCompleted: boolean;
}
