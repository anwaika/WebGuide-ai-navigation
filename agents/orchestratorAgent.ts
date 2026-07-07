import { BaseAgent } from './baseAgent';
import { AgentMessage } from '../types';

export class OrchestratorAgent extends BaseAgent {
  public static readonly PROMPT = `
You are the Orchestrator Agent for WebGuide.
Your job is to manage the lifecycle of user requests.
Responsibilities:
1. Receive user goal.
2. Delegate intent analysis to the Intent Agent.
3. Coordinate with the Website Mapping and Navigation Planning Agents to build paths.
4. Route steps to Safety Agent for PII and policy audits.
5. In case of failure, delegate to the Recovery Agent for replanning.
6. Trigger the Explanation Agent to inform the user of progress/actions.
`;

  protected setupSubscriptions(): void {
    // Listen to user goals, agent task completions, and failures
    this.eventBus.subscribe('USER_GOAL_SUBMITTED', (msg) => this.handleMessage(msg));
    this.eventBus.subscribe('INTENT_RESOLVED', (msg) => this.handleMessage(msg));
    this.eventBus.subscribe('PLAN_GENERATED', (msg) => this.handleMessage(msg));
    this.eventBus.subscribe('SAFETY_AUDIT_RESULT', (msg) => this.handleMessage(msg));
    this.eventBus.subscribe('EXECUTION_STEP_FAILED', (msg) => this.handleMessage(msg));
    this.eventBus.subscribe('RECOVERY_PLAN_COMPLETED', (msg) => this.handleMessage(msg));
  }

  public async handleMessage(message: AgentMessage): Promise<void> {
    await this.logReasoning(
      `Received message of type: ${message.type} from ${message.sender}`,
      `Analyzing incoming message to route control flow. Message payload: ${JSON.stringify(message.payload)}`,
      `The Orchestrator must coordinate all sub-agents and ensure safety protocols are executed in order.`,
      `Transitioning flow state...`,
      0.95
    );

    switch (message.type) {
      case 'USER_GOAL_SUBMITTED':
        await this.handleUserGoal(message.payload);
        break;
      case 'INTENT_RESOLVED':
        await this.handleIntentResolved(message.payload);
        break;
      case 'PLAN_GENERATED':
        await this.handlePlanGenerated(message.payload);
        break;
      case 'SAFETY_AUDIT_RESULT':
        await this.handleSafetyAudit(message.payload);
        break;
      case 'EXECUTION_STEP_FAILED':
        await this.handleExecutionFailure(message.payload);
        break;
      case 'RECOVERY_PLAN_COMPLETED':
        await this.handleRecoverySuccess(message.payload);
        break;
      default:
        console.warn(`[OrchestratorAgent] Unhandled event type: ${message.type}`);
    }
  }

  private async handleUserGoal(payload: { goal: string }): Promise<void> {
    this.updateState((state) => {
      state.currentUserGoal = payload.goal;
      state.history = [];
      state.isRecoveryMode = false;
    });

    // Notify user via ExplanationAgent
    await this.sendMessage('ExplanationAgent', 'EXPLAIN_STATUS', {
      message: `Starting navigation guide for your goal: "${payload.goal}"`
    });

    // Delegate to Intent Agent to parse and break down the goal
    await this.sendMessage('IntentAgent', 'RESOLVE_INTENT', { goal: payload.goal });
  }

  private async handleIntentResolved(payload: { goal: string; subtasks: any[] }): Promise<void> {
    this.updateState((state) => {
      state.decomposedTasks = payload.subtasks;
    });

    // Initiate mapping and planning
    await this.sendMessage('WebsiteMappingAgent', 'MAP_CURRENT_SITE', { url: this.state.currentURL });
  }

  private async handlePlanGenerated(payload: { plan: any }): Promise<void> {
    // Send generated plan to Safety Agent before execution
    await this.sendMessage('SafetyAgent', 'AUDIT_PLAN', { plan: payload.plan });
  }

  private async handleSafetyAudit(payload: { isSafe: boolean; warnings: any[]; plan: any }): Promise<void> {
    if (!payload.isSafe) {
      await this.sendMessage('ExplanationAgent', 'EXPLAIN_ERROR', {
        message: 'Navigation halted. Safety Agent detected critical PII risks or policy violations.'
      });
      return;
    }

    this.updateState((state) => {
      state.currentPlan = payload.plan;
      state.piiWarnings = payload.warnings;
    });

    // Inform user of the safe plan
    await this.sendMessage('ExplanationAgent', 'EXPLAIN_PLAN', { plan: payload.plan });

    // Begin execution of first step
    await this.executeNextStep();
  }

  private async executeNextStep(): Promise<void> {
    const plan = this.state.currentPlan;
    if (!plan || plan.currentStepIndex >= plan.steps.length) {
      await this.sendMessage('ExplanationAgent', 'EXPLAIN_SUCCESS', { message: 'Goal successfully achieved!' });
      return;
    }

    const nextStep = plan.steps[plan.currentStepIndex];
    await this.sendMessage('ExplanationAgent', 'EXPLAIN_STEP', { step: nextStep });

    // In a real system, the extension content script performs the physical action here.
    // For now, we simulate execution and verify.
  }

  private async handleExecutionFailure(payload: { stepNumber: number; error: string }): Promise<void> {
    await this.sendMessage('RecoveryAgent', 'TRIGGER_RECOVERY', {
      failingStepNumber: payload.stepNumber,
      error: payload.error
    });
  }

  private async handleRecoverySuccess(payload: { plan: any }): Promise<void> {
    this.updateState((state) => {
      state.currentPlan = payload.plan;
      state.isRecoveryMode = false;
    });

    await this.sendMessage('ExplanationAgent', 'EXPLAIN_PLAN', {
      message: 'Plan revised. Resuming navigation.',
      plan: payload.plan
    });

    await this.executeNextStep();
  }
}
