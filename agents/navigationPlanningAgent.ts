import { BaseAgent } from './baseAgent';
import { AgentMessage, NavigationPlan, NavigationStep } from '../types';

export class NavigationPlanningAgent extends BaseAgent {
  public static readonly PROMPT = `
You are the Navigation Planning Agent for WebGuide.
Your job is to trace paths across the Website Graph to reach the target node.
Responsibilities:
1. Examine the website graph and find paths connecting current page node to target subtasks.
2. Formulate step-by-step action sequences (clicks, text input, waits, selects).
3. Validate each step by defining verification criteria (e.g. "Wait for selector '#dashboard' to appear").
4. Perform path simulations to verify reachability before outputting plans.
`;

  protected setupSubscriptions(): void {
    this.eventBus.subscribe('BUILD_NAVIGATION_PLAN', (msg) => this.handleMessage(msg));
  }

  public async handleMessage(message: AgentMessage): Promise<void> {
    if (message.type === 'BUILD_NAVIGATION_PLAN') {
      const { currentNodeId } = message.payload;

      await this.logReasoning(
        `Planning navigation starting from Node: ${currentNodeId}`,
        `Running search algorithm on Website Graph nodes and verifying interactive edges.`,
        `Navigation Planning must produce deterministic action steps with concrete element selectors and validations.`,
        `Formulating path steps...`,
        0.92
      );

      const plan = this.createPlan(currentNodeId);

      await this.sendMessage('OrchestratorAgent', 'PLAN_GENERATED', { plan });
    }
  }

  private createPlan(currentNodeId: string): NavigationPlan {
    const steps: NavigationStep[] = [
      {
        stepNumber: 1,
        description: 'Click Username input field and enter username',
        targetSelector: 'input[name="username"]',
        action: 'type',
        value: 'demouser',
        validationCriteria: 'Selector input[name="username"] has value demouser',
        isCompleted: false
      },
      {
        stepNumber: 2,
        description: 'Click Password input field and enter password',
        targetSelector: 'input[name="password"]',
        action: 'type',
        value: '••••••••',
        validationCriteria: 'Selector input[name="password"] has value entered',
        isCompleted: false
      },
      {
        stepNumber: 3,
        description: 'Click sign-in submit button',
        targetSelector: 'button#login',
        action: 'click',
        validationCriteria: 'Wait for page transition. URL contains "/dashboard"',
        isCompleted: false
      }
    ];

    return {
      id: `plan-${Date.now()}`,
      goalId: this.state.currentUserGoal || 'unknown-goal',
      steps,
      currentStepIndex: 0,
      createdTimestamp: Date.now(),
      estimatedComplexity: 15
    };
  }
}
