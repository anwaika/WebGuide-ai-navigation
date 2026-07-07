import { BaseAgent } from './baseAgent';
import { AgentMessage, RecoveryEvent, NavigationPlan } from '../types';

export class RecoveryAgent extends BaseAgent {
  public static readonly PROMPT = `
You are the Recovery Agent for WebGuide.
Your job is to restore normal operations when navigation fails.
Responsibilities:
1. Listen for execution step failures (e.g., target element not found, page timeout).
2. Diagnose the cause of the failure based on the current DOM state compared to previous mapped nodes.
3. Formulate recovery strategies: Backtrack to a previous node, scan for alternative interactive pathways, or perform a state reset.
4. Call Navigation Planning Agent with the updated constraints to generate a replacement path.
`;

  protected setupSubscriptions(): void {
    this.eventBus.subscribe('TRIGGER_RECOVERY', (msg) => this.handleMessage(msg));
  }

  public async handleMessage(message: AgentMessage): Promise<void> {
    if (message.type === 'TRIGGER_RECOVERY') {
      const { failingStepNumber, error } = message.payload;

      await this.logReasoning(
        `Recovery triggered. Step ${failingStepNumber} failed with error: ${error}`,
        `Analyzing failure reason. Reviewing current workspace state details.`,
        `We hit an obstacle. I need to formulate a backtracking path or select an alternative selector target.`,
        `Initiating self-healing path calculation...`,
        0.94
      );

      // Record recovery event
      const recoveryEvent: RecoveryEvent = {
        id: `rec-${Date.now()}`,
        timestamp: Date.now(),
        failingAgent: 'NavigationPlanningAgent',
        errorType: 'SELECTOR_NOT_FOUND',
        errorMessage: error,
        failingNodeId: this.state.currentNodeId,
        replanStrategy: 'alternative_path',
        previousPlanId: this.state.currentPlan?.id || 'unknown'
      };

      await this.sendMessage('all', 'RECOVERY_EVENT_LOGGED', recoveryEvent);

      // Simulating alternative plan formulation:
      const correctedPlan = this.replan(this.state.currentPlan);

      await this.sendMessage('OrchestratorAgent', 'RECOVERY_PLAN_COMPLETED', {
        plan: correctedPlan
      });
    }
  }

  private replan(failedPlan: NavigationPlan | null): NavigationPlan {
    if (!failedPlan) {
      throw new Error('[RecoveryAgent] No existing plan to base recovery on.');
    }

    // Clone and adjust step selectors or add backtracking steps
    const newSteps = failedPlan.steps.map((step) => {
      if (step.stepNumber === failedPlan.currentStepIndex + 1) {
        // Assume we found an alternative fallback selector (e.g. swap ID with name or class)
        return {
          ...step,
          targetSelector: `${step.targetSelector}-fallback, input[type="text"]`,
          description: `Fallback: ${step.description}`
        };
      }
      return step;
    });

    return {
      ...failedPlan,
      id: `recovered-plan-${Date.now()}`,
      steps: newSteps,
      currentStepIndex: failedPlan.currentStepIndex // Resume at failure point
    };
  }
}
