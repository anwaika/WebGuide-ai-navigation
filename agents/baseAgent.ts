import { EventBus } from '../eventBus';
import { AgentMessage, AgentRole, ReasoningEvent } from '../types';

export abstract class BaseAgent {
  protected eventBus: EventBus;
  public readonly role: AgentRole;

  constructor(role: AgentRole, eventBus: EventBus) {
    this.role = role;
    this.eventBus = eventBus;
    this.setupSubscriptions();
  }

  /**
   * Set up message subscribers on the event bus.
   * Derived agents must implement this to listen to their respective events.
   */
  protected abstract setupSubscriptions(): void;

  /**
   * Handle incoming messages directed to this agent.
   */
  public abstract handleMessage(message: AgentMessage): Promise<void>;

  /**
   * Helper to send messages to other agents or broadcast to all
   */
  protected async sendMessage<T>(receiver: AgentRole | 'all', type: string, payload: T, correlationId?: string): Promise<void> {
    const msg: AgentMessage<T> = {
      id: `${this.role.toLowerCase()}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      sender: this.role,
      receiver,
      timestamp: Date.now(),
      type,
      payload,
      correlationId
    };
    await this.eventBus.publish(msg);
  }

  /**
   * Log an internal reasoning event to the event bus for the reasoning trace dashboard.
   */
  protected async logReasoning(observation: string, thought: string, rationale: string, proposedAction: string, confidenceScore: number): Promise<void> {
    const event: ReasoningEvent = {
      id: `reason-${this.role.toLowerCase()}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      agentId: this.role,
      timestamp: Date.now(),
      observation,
      thought,
      rationale,
      proposedAction,
      confidenceScore
    };
    
    await this.sendMessage('all', 'REASONING_EVENT', event);
  }

  /**
   * Read current workspace state
   */
  protected get state(): any {
    return this.eventBus.getState();
  }

  /**
   * Update shared workspace state
   */
  protected updateState(updater: (state: any) => void): void {
    this.eventBus.updateState(updater);
  }
}
