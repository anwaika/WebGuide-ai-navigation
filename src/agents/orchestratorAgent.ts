import { DOMAnalysisResult } from '../content/domAnalyzer';
import { Goal } from '../services/goalPlanner';
import { WebsiteGraph } from '../content/websiteGraph';

export interface TimelineEvent {
  timestamp: string;
  agentName: string;
  event: string;
  type: 'info' | 'success' | 'warning' | 'error';
}

export interface AgentContext {
  url: string;
  title: string;
  domAnalysis: DOMAnalysisResult;
  graph: WebsiteGraph;
  activeGoal: Goal | null;
  timeline: TimelineEvent[];
  mcpLogs: string[];
}

export class OrchestratorAgent {
  private context: AgentContext;

  constructor(initialAnalysis: DOMAnalysisResult) {
    this.context = {
      url: initialAnalysis.url,
      title: initialAnalysis.title,
      domAnalysis: initialAnalysis,
      graph: {},
      activeGoal: null,
      timeline: [],
      mcpLogs: []
    };
    this.logEvent('Orchestrator Agent', 'Agent workspace initialized successfully.', 'success');
  }

  public getContext(): AgentContext {
    return this.context;
  }

  public logEvent(agentName: string, event: string, type: TimelineEvent['type'] = 'info'): void {
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    this.context.timeline.push({
      timestamp,
      agentName,
      event,
      type
    });
  }

  public logMcpToolCall(server: string, tool: string, args: string): void {
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    this.context.mcpLogs.push(`[${timestamp}] MCP Call: ${server} -> ${tool}(${args})`);
    this.logEvent('Orchestrator Agent', `Invoked MCP tool "${tool}" on server "${server}"`, 'info');
  }
}
