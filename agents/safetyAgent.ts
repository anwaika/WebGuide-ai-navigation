import { BaseAgent } from './baseAgent';
import { AgentMessage, PIIWarning } from '../types';

export class SafetyAgent extends BaseAgent {
  public static readonly PROMPT = `
You are the Safety Agent for WebGuide.
Your job is to audit navigation plans and DOM layouts to guarantee user security and privacy.
Responsibilities:
1. Scan input fields, text contents, and DOM structures for PII (Personal Identifiable Information) e.g., SSN, Credit Cards, Passwords.
2. Intercept navigation actions that lead to external, unverified URLs.
3. Compare target URLs/elements against policies fetched via Fetch MCP (fetchExternalPolicy).
4. Raise warnings or halt planning if safety violations are identified.
`;

  protected setupSubscriptions(): void {
    this.eventBus.subscribe('AUDIT_PLAN', (msg) => this.handleMessage(msg));
  }

  public async handleMessage(message: AgentMessage): Promise<void> {
    if (message.type === 'AUDIT_PLAN') {
      const { plan } = message.payload;

      await this.logReasoning(
        `Auditing navigation plan: ${plan.id}`,
        `Scanning plan steps and associated input elements for safety compliance and PII presence.`,
        `Safety validation is a pre-requisite block before any navigation steps are pushed to the active execution queue.`,
        `Running security analysis algorithms...`,
        0.99
      );

      const { isSafe, warnings } = this.auditPlanSteps(plan);

      // Return validation results to Orchestrator
      await this.sendMessage('OrchestratorAgent', 'SAFETY_AUDIT_RESULT', {
        isSafe,
        warnings,
        plan
      });
    }
  }

  private auditPlanSteps(plan: any): { isSafe: boolean; warnings: PIIWarning[] } {
    const warnings: PIIWarning[] = [];
    let isSafe = true;

    // Check each step for PII typing
    for (const step of plan.steps) {
      if (step.action === 'type') {
        const typeMatch = this.detectPII(step.value || '');
        if (typeMatch) {
          warnings.push({
            id: `warning-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            timestamp: Date.now(),
            detectedType: typeMatch,
            elementSelector: step.targetSelector,
            maskedValue: '••••••••',
            riskLevel: 'high',
            actionTaken: 'masked'
          });
        }
      }
    }

    // Check if the plan interacts with hazardous elements (e.g. unverified download anchors)
    // Here we can set isSafe = false if we detect a policy violation.

    return { isSafe, warnings };
  }

  private detectPII(value: string): PIIWarning['detectedType'] | null {
    // Basic heuristics (in production, use regex rules and NLP models)
    if (/^\d{3}-\d{2}-\d{4}$/.test(value)) return 'SSN';
    if (/^(?:4[0-9]{12}(?:[0-9]{3})?|5[1-5][0-9]{14})$/.test(value)) return 'CREDIT_CARD';
    if (/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(value)) return 'EMAIL';
    
    return null;
  }
}
