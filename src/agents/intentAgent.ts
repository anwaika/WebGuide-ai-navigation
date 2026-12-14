import { OrchestratorAgent } from './orchestratorAgent';

export type UserIntent = 'explain' | 'goal' | 'search' | 'interact' | 'unknown';

export class IntentAgent {
  public analyzeIntent(query: string, orchestrator: OrchestratorAgent): UserIntent {
    const lowerQuery = query.toLowerCase().trim();
    orchestrator.logEvent('Intent Agent', `Analyzing user query: "${query}"`, 'info');

    if (
      lowerQuery.includes('explain') || 
      lowerQuery.includes('what is') || 
      lowerQuery.includes('summary') || 
      lowerQuery.includes('simply')
    ) {
      orchestrator.logEvent('Intent Agent', 'Intent classified: Page Explanation Request', 'success');
      return 'explain';
    }

    if (
      lowerQuery.startsWith('renew') || 
      lowerQuery.startsWith('apply') || 
      lowerQuery.startsWith('book') || 
      lowerQuery.startsWith('fill') ||
      lowerQuery.includes('goal:') ||
      lowerQuery.includes('passport')
    ) {
      orchestrator.logEvent('Intent Agent', 'Intent classified: Goal-Based Workflow Setup', 'success');
      return 'goal';
    }

    if (
      lowerQuery.includes('find') || 
      lowerQuery.includes('search') || 
      lowerQuery.includes('where is') || 
      lowerQuery.includes('locate')
    ) {
      orchestrator.logEvent('Intent Agent', 'Intent classified: Element Search Query', 'success');
      return 'search';
    }

    orchestrator.logEvent('Intent Agent', 'Intent classified: General Navigation Guidance', 'info');
    return 'unknown';
  }
}
