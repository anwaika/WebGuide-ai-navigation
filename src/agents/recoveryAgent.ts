import { OrchestratorAgent } from './orchestratorAgent';
import { DOMAnalysisResult } from '../content/domAnalyzer';
import { Goal } from '../services/goalPlanner';

export interface RecoveryResult {
  recovered: boolean;
  updatedGoal: Goal;
  logMessage: string | null;
}

export class RecoveryAgent {
  public verifyAndRecoverGoalStep(
    goal: Goal,
    domAnalysis: DOMAnalysisResult,
    orchestrator: OrchestratorAgent
  ): RecoveryResult {
    const activeStepIdx = goal.subtasks.findIndex(s => s.status === 'active');
    if (activeStepIdx === -1) {
      return { recovered: false, updatedGoal: goal, logMessage: null };
    }

    const activeStep = goal.subtasks[activeStepIdx];
    
    // Check if the step has a targeted element text but no ID is currently resolved
    // OR if the resolved targetElementId is not found in the active page DOM
    const targetText = activeStep.targetElementText;
    const targetId = activeStep.targetElementId;

    const allElements = [
      ...domAnalysis.buttons,
      ...domAnalysis.links,
      ...domAnalysis.searchBars,
      ...domAnalysis.dropdowns,
      ...domAnalysis.tabs,
      ...domAnalysis.accordions
    ];

    const idExists = targetId ? allElements.some(el => el.id === targetId) : false;

    if (targetText && (!targetId || !idExists)) {
      orchestrator.logEvent(
        'Recovery Agent', 
        `Active step target element "${targetText}" missing on this page. Rebuilding graph and searching recovery paths...`, 
        'warning'
      );

      // Search for alternative matching elements in the DOM (layout drift/dynamic update)
      const altMatch = allElements.find(
        el => (el.text || el.placeholder || '').toLowerCase().includes(targetText.toLowerCase())
      );

      if (altMatch) {
        const updatedGoal = { ...goal };
        const updatedSubtasks = [...goal.subtasks];
        updatedSubtasks[activeStepIdx] = {
          ...activeStep,
          targetElementId: altMatch.id
        };
        updatedGoal.subtasks = updatedSubtasks;

        const logMsg = `Recovery path resolved: Element relocated. Re-routed to alternative target ID "${altMatch.id}"`;
        orchestrator.logEvent('Recovery Agent', logMsg, 'success');

        return {
          recovered: true,
          updatedGoal,
          logMessage: logMsg
        };
      } else {
        orchestrator.logEvent(
          'Recovery Agent', 
          'Recovery failed: No alternative elements matching the step targets found on the current page.', 
          'error'
        );
        return {
          recovered: false,
          updatedGoal: goal,
          logMessage: 'Target element missing. Please search manually or request a new path.'
        };
      }
    }

    // Path is fine, no recovery needed
    return { recovered: false, updatedGoal: goal, logMessage: null };
  }
}
