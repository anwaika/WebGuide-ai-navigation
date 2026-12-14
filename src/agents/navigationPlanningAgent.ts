import { OrchestratorAgent } from './orchestratorAgent';
import { DOMAnalysisResult } from '../content/domAnalyzer';
import { planGoal, updateGoalProgress, Goal } from '../services/goalPlanner';

export interface SimulatedPath {
  pathSegments: string[]; // e.g. ["Home", "Services", "Passport", "Renew Form"]
  targetCount: number;
}

export class NavigationPlanningAgent {
  public planNavigation(
    goalTitle: string,
    domAnalysis: DOMAnalysisResult,
    orchestrator: OrchestratorAgent
  ): { goal: Goal; simulation: SimulatedPath } {
    orchestrator.logEvent('Navigation Planning Agent', `Formulating plan for goal: "${goalTitle}"`, 'info');

    // 1. Setup subtask checklist
    const goal = planGoal(goalTitle, domAnalysis);
    orchestrator.logEvent('Navigation Planning Agent', `Decomposed goal into ${goal.subtasks.length} checkmarked subtasks.`, 'success');

    // 2. Pre-simulate predicted workflow path (Simulation Mode)
    const pathSegments: string[] = ['Home'];
    goal.subtasks.forEach((task) => {
      pathSegments.push(task.text.replace(/^(Navigate to|Select|Open|Locate) /i, ''));
    });

    const simulation: SimulatedPath = {
      pathSegments,
      targetCount: goal.subtasks.filter(s => s.targetElementText).length
    };

    orchestrator.logEvent(
      'Navigation Planning Agent', 
      `Simulation Mode active. Predicted Path: ${pathSegments.join(' ──► ')}`, 
      'success'
    );

    // Mock MCP server filesystem call to save history
    orchestrator.logMcpToolCall('mcp-server-filesystem', 'saveGoalHistory', JSON.stringify({ goal: goalTitle, stepsCount: goal.subtasks.length }));

    return { goal, simulation };
  }

  public updateProgress(
    activeGoal: Goal,
    currentUrl: string,
    domAnalysis: DOMAnalysisResult,
    orchestrator: OrchestratorAgent
  ): Goal {
    const prevProgress = activeGoal.progress;
    const updatedGoal = updateGoalProgress(activeGoal, currentUrl, domAnalysis);

    if (updatedGoal.progress > prevProgress) {
      orchestrator.logEvent(
        'Navigation Planning Agent', 
        `Goal progress updated: ${prevProgress}% ──► ${updatedGoal.progress}%`, 
        'success'
      );
      if (updatedGoal.completed) {
        orchestrator.logEvent('Navigation Planning Agent', `All steps completed for goal: "${updatedGoal.title}"!`, 'success');
      }
    }

    return updatedGoal;
  }
}
