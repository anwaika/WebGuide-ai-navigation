import { BaseAgent } from './baseAgent';
import { AgentMessage } from '../types';

export class IntentAgent extends BaseAgent {
  public static readonly PROMPT = `
You are the Intent Agent for WebGuide.
Your job is to translate ambiguous, high-level user statements into structured targets and subtasks.
Responsibilities:
1. Parse the user goal (e.g. "Download my tax return for 2025").
2. Extract target parameters (Document: Tax Return, Year: 2025).
3. Decompose the goal into sequential subtasks (e.g. Navigate to login -> Login -> Navigate to documents -> Filter by year -> Click download).
4. Predict necessary input values and validation checks for each subtask.
`;

  protected setupSubscriptions(): void {
    this.eventBus.subscribe('RESOLVE_INTENT', (msg) => this.handleMessage(msg));
  }

  public async handleMessage(message: AgentMessage): Promise<void> {
    if (message.type === 'RESOLVE_INTENT') {
      const { goal } = message.payload;

      await this.logReasoning(
        `Goal received: "${goal}"`,
        `Analyzing semantic intent and extracting target entities.`,
        `Users often express intentions in high-level terms (e.g., "get tax report"). I need to translate this into standard steps.`,
        `Generating subtasks for goal: ${goal}`,
        0.90
      );

      const subtasks = this.decomposeGoal(goal);

      await this.sendMessage('OrchestratorAgent', 'INTENT_RESOLVED', {
        goal,
        subtasks
      });
    }
  }

  /**
   * Helper mock decomposition logic. In production, this calls an LLM with schemas.
   */
  private decomposeGoal(goal: string): any[] {
    const sanitized = goal.toLowerCase();
    
    if (sanitized.includes('pay') || sanitized.includes('bill')) {
      return [
        { id: '1', description: 'Locate and navigate to the billing section', status: 'pending', assignedAgent: 'WebsiteMappingAgent' },
        { id: '2', description: 'Fill out billing amount and payment information details', status: 'pending', assignedAgent: 'SafetyAgent' },
        { id: '3', description: 'Submit bill payment and retrieve confirmation', status: 'pending', assignedAgent: 'NavigationPlanningAgent' }
      ];
    }

    // Default general purpose path
    return [
      { id: '1', description: 'Examine layout to locate navigation anchors', status: 'pending', assignedAgent: 'WebsiteMappingAgent' },
      { id: '2', description: 'Generate optimal steps to fulfill the user request', status: 'pending', assignedAgent: 'NavigationPlanningAgent' },
      { id: '3', description: 'Validate DOM states during transition', status: 'pending', assignedAgent: 'SafetyAgent' }
    ];
  }
}
