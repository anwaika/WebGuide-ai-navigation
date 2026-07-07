import { BaseAgent } from './baseAgent';
import { AgentMessage } from '../types';

export class ExplanationAgent extends BaseAgent {
  public static readonly PROMPT = `
You are the Explanation Agent for WebGuide.
Your job is to act as the voice of the multi-agent system, explaining actions to the user in a friendly, "GPS-style" guide format.
Responsibilities:
1. Translate multi-agent reasoning events into natural language instructions (e.g. "We are logging in to locate your files").
2. Detail exactly why a specific element is being highlighted.
3. Provide helpful recovery instructions when errors occur ("The login button is disabled, please fill in your details").
4. Maintain a summary of actions completed and what is coming up next.
`;

  protected setupSubscriptions(): void {
    this.eventBus.subscribe('EXPLAIN_STATUS', (msg) => this.handleMessage(msg));
    this.eventBus.subscribe('EXPLAIN_PLAN', (msg) => this.handleMessage(msg));
    this.eventBus.subscribe('EXPLAIN_STEP', (msg) => this.handleMessage(msg));
    this.eventBus.subscribe('EXPLAIN_ERROR', (msg) => this.handleMessage(msg));
    this.eventBus.subscribe('EXPLAIN_SUCCESS', (msg) => this.handleMessage(msg));
  }

  public async handleMessage(message: AgentMessage): Promise<void> {
    await this.logReasoning(
      `Received explanation request for event type: ${message.type}`,
      `Translating technical agent transitions to user-friendly commentary.`,
      `The Explanation Agent bridges the gap between raw web-navigation operations and the user's comprehension.`,
      `Broadcasting explanation payload...`,
      0.98
    );

    switch (message.type) {
      case 'EXPLAIN_STATUS':
        console.log(`[GPS Guide Status]: ${message.payload.message}`);
        break;
      case 'EXPLAIN_PLAN':
        console.log(`[GPS Guide Plan Overview]: Generating path containing ${message.payload.plan?.steps.length || 0} steps.`);
        break;
      case 'EXPLAIN_STEP':
        console.log(`[GPS Guide Step Instruction]: Next, look at the highlight. Action is to ${message.payload.step.action} on ${message.payload.step.targetSelector}.`);
        break;
      case 'EXPLAIN_ERROR':
        console.error(`[GPS Guide Error Alerts]: Oops! ${message.payload.message}`);
        break;
      case 'EXPLAIN_SUCCESS':
        console.log(`[GPS Guide success]: Hooray! Goal achieved. ${message.payload.message}`);
        break;
    }
  }
}
