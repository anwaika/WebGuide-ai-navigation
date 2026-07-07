import { AgentMessage, WorkspaceState } from '../types';

export type EventCallback<T = any> = (message: AgentMessage<T>) => void | Promise<void>;

export class EventBus {
  private listeners: Map<string, Set<EventCallback>> = new Map();
  private messageHistory: AgentMessage[] = [];
  private stateHistory: WorkspaceState[] = [];
  private currentState: WorkspaceState;

  constructor(initialState: WorkspaceState) {
    this.currentState = initialState;
    this.stateHistory.push({ ...initialState });
  }

  /**
   * Subscribe to a specific message type
   */
  public subscribe<T = any>(eventType: string, callback: EventCallback<T>): () => void {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, new Set());
    }
    this.listeners.get(eventType)!.add(callback);

    // Return unsubscribe function
    return () => {
      const callbacks = this.listeners.get(eventType);
      if (callbacks) {
        callbacks.delete(callback);
        if (callbacks.size === 0) {
          this.listeners.delete(eventType);
        }
      }
    };
  }

  /**
   * Publish a message to all subscribers of the message type
   */
  public async publish<T = any>(message: AgentMessage<T>): Promise<void> {
    this.messageHistory.push(message);
    const callbacks = this.listeners.get(message.type);
    
    // Also notify wildcard listeners if any
    const wildcardCallbacks = this.listeners.get('*');
    
    const targets = [
      ...(callbacks ? Array.from(callbacks) : []),
      ...(wildcardCallbacks ? Array.from(wildcardCallbacks) : [])
    ];

    const promises = targets.map(async (callback) => {
      try {
        await callback(message);
      } catch (err) {
        console.error(`[EventBus] Error in subscriber for event ${message.type}:`, err);
      }
    });

    await Promise.all(promises);
  }

  /**
   * Update the shared workspace state and record history
   */
  public updateState(updater: (state: WorkspaceState) => void): void {
    const nextState = { ...this.currentState };
    updater(nextState);
    this.currentState = nextState;
    this.stateHistory.push({ ...nextState });
    
    // Publish state change event
    this.publish({
      id: `state-update-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      sender: 'System',
      receiver: 'all',
      timestamp: Date.now(),
      type: 'STATE_CHANGED',
      payload: nextState
    });
  }

  /**
   * Get the current snapshot of the shared state
   */
  public getState(): WorkspaceState {
    return this.currentState;
  }

  /**
   * Get all messages sent through the bus (for timeline/dashboard)
   */
  public getMessageHistory(): AgentMessage[] {
    return [...this.messageHistory];
  }

  /**
   * Get the full state evolution history (for visualizer)
   */
  public getStateHistory(): WorkspaceState[] {
    return [...this.stateHistory];
  }
}
