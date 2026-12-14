import { DOMAnalysisResult } from '../content/domAnalyzer';
import { normalizePath } from '../content/websiteGraph';

export interface Subtask {
  id: string;
  text: string;
  status: 'pending' | 'active' | 'completed';
  targetPath?: string;        // Path criteria to trigger completion (e.g., "/services")
  targetElementText?: string;  // Text of target element to search for on-page
  targetElementId?: string;    // Resolved element ID on active page
  explanation: string;
}

export interface Goal {
  title: string;
  progress: number; // 0 to 100
  subtasks: Subtask[];
  completed: boolean;
}

// Generate subtasks list based on user goal and page DOM
export function planGoal(goalTitle: string, domAnalysis: DOMAnalysisResult): Goal {
  const normalizedTitle = goalTitle.toLowerCase();
  let subtasks: Subtask[] = [];

  // Template 1: Passport Renewal
  if (normalizedTitle.includes('passport') || normalizedTitle.includes('renew')) {
    subtasks = [
      {
        id: 'step-1',
        text: 'Navigate to Services Portal',
        status: 'active',
        targetPath: '/services',
        targetElementText: 'services',
        explanation: 'We need to find the overall services section of this portal.',
      },
      {
        id: 'step-2',
        text: 'Select Passport Services',
        status: 'pending',
        targetPath: '/services/passport',
        targetElementText: 'passport',
        explanation: 'Look for the passport category to proceed with renewal.',
      },
      {
        id: 'step-3',
        text: 'Locate Passport Renewal Form',
        status: 'pending',
        targetPath: '/services/passport/renew',
        targetElementText: 'renew',
        explanation: 'Click on the passport renewal links or search for renewal forms.',
      },
      {
        id: 'step-4',
        text: 'Review & Submit Form',
        status: 'pending',
        targetElementText: 'submit',
        explanation: 'Ensure all details are filled, review safety warnings, and hit submit.',
      }
    ];
  }
  // Template 2: Scholarships / Financial Aid
  else if (normalizedTitle.includes('scholarship') || normalizedTitle.includes('apply')) {
    subtasks = [
      {
        id: 'step-1',
        text: 'Open Admissions or Financial Section',
        status: 'active',
        targetPath: '/admissions',
        targetElementText: 'admissions',
        explanation: 'First, find the admissions or financial resources navigation link.',
      },
      {
        id: 'step-2',
        text: 'Locate Scholarship Programs',
        status: 'pending',
        targetPath: '/scholarships',
        targetElementText: 'scholarship',
        explanation: 'Find list of active scholarships, funding, or aid options.',
      },
      {
        id: 'step-3',
        text: 'Click Apply Now',
        status: 'pending',
        targetElementText: 'apply',
        explanation: 'Click the apply or start application button on the page.',
      }
    ];
  }
  // Template 3: Generic Goal Breakdown (Dynamic DOM mapping)
  else {
    // Generate a 3-step workflow by looking for matching links
    const keywords = normalizedTitle.split(' ').filter(w => w.length > 3);
    let matchedId: string | undefined;
    let matchedText = 'Main Section';

    const candidates = [...domAnalysis.links, ...domAnalysis.buttons];
    for (const item of candidates) {
      const itemText = (item.text || '').toLowerCase();
      if (keywords.some(kw => itemText.includes(kw))) {
        matchedId = item.id;
        matchedText = item.text;
        break;
      }
    }

    subtasks = [
      {
        id: 'step-1',
        text: `Find "${matchedText}" Link/Section`,
        status: 'active',
        targetElementId: matchedId,
        targetElementText: matchedText,
        explanation: `Click on the highlighted element "${matchedText}" to proceed with your goal.`,
      },
      {
        id: 'step-2',
        text: 'Review Details & Actions',
        status: 'pending',
        explanation: 'Look for form options or primary actions once on the page.',
      },
      {
        id: 'step-3',
        text: 'Complete Workflow',
        status: 'pending',
        explanation: 'Verify inputs and complete your task.',
      }
    ];
  }

  return updateGoalProgress(
    {
      title: goalTitle,
      progress: 0,
      subtasks,
      completed: false,
    },
    domAnalysis.url,
    domAnalysis
  );
}

// Recalculates subtask checklist active states and progress % depending on URL and active DOM elements
export function updateGoalProgress(
  goal: Goal,
  currentUrl: string,
  domAnalysis: DOMAnalysisResult
): Goal {
  const currentPath = normalizePath(currentUrl);
  let activeIndex = -1;
  const updatedSubtasks = goal.subtasks.map((step, idx) => {
    const updatedStep = { ...step };

    // 1. Resolve element IDs on the active page
    if (updatedStep.targetElementText && !updatedStep.targetElementId) {
      const targetText = updatedStep.targetElementText.toLowerCase();
      
      // Search active DOM buttons, links, etc.
      const match = [
        ...domAnalysis.buttons,
        ...domAnalysis.links,
        ...domAnalysis.searchBars,
        ...domAnalysis.dropdowns
      ].find(el => (el.text || el.placeholder || '').toLowerCase().includes(targetText));

      if (match) {
        updatedStep.targetElementId = match.id;
      }
    }

    // 2. Check path matching condition for completion
    if (updatedStep.targetPath && currentPath.includes(updatedStep.targetPath)) {
      updatedStep.status = 'completed';
    } 
    // If we completed this step, make sure it is marked as completed
    else if (idx < activeIndex) {
      updatedStep.status = 'completed';
    }

    // Keep track of first incomplete step to set as active
    if (updatedStep.status !== 'completed' && activeIndex === -1) {
      activeIndex = idx;
      updatedStep.status = 'active';
    }

    return updatedStep;
  });

  // Calculate progress percent
  const completedCount = updatedSubtasks.filter(s => s.status === 'completed').length;
  const progress = Math.round((completedCount / updatedSubtasks.length) * 100);

  return {
    ...goal,
    progress,
    subtasks: updatedSubtasks,
    completed: progress === 100,
  };
}
