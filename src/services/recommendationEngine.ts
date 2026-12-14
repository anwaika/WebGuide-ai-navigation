import { SearchCandidate, searchPage } from './searchEngine';
import { calculateConfidence } from './confidence';
import { DOMAnalysisResult, AnalyzedElement } from '../content/domAnalyzer';
import { Goal } from './goalPlanner';

export interface Recommendation {
  element: AnalyzedElement;
  score: number;      // Overall score 0-100 used for ordering
  confidence: number; // Evaluated confidence rating
  reasons: string[];  // Bullet justifications
}

export function rankRecommendations(
  query: string,
  domAnalysis: DOMAnalysisResult,
  activeGoal: Goal | null = null,
  clickedElementIds: string[] = []
): Recommendation[] {
  // 1. Gather candidates from Search Engine
  const candidates = searchPage(query, domAnalysis);

  // 2. Score and rank candidates
  const recommendations: Recommendation[] = candidates.map((cand) => {
    let score = cand.relevanceScore * 50; // Start with base text match relevance (max 50 points)

    // Boost based on element interaction suitability
    const type = cand.element.type;
    if (type === 'button' || type === 'search' || type === 'tab') {
      score += 15;
    } else if (type === 'link' || type === 'dropdown' || type === 'accordion') {
      score += 10;
    }

    // Boost if element matches current active goal subtask
    if (activeGoal) {
      const activeSubtask = activeGoal.subtasks.find(s => s.status === 'active');
      if (activeSubtask) {
        const subtaskText = activeSubtask.text.toLowerCase();
        const elementText = (cand.element.text || '').toLowerCase();
        const subtaskKeywords = subtaskText.split(/\s+/).filter(w => w.length > 3);
        
        const subtaskMatch = subtaskKeywords.some(kw => elementText.includes(kw));
        if (subtaskMatch) {
          score += 20; // High boost for matching current subtask
        }
      }
    }

    // Boost if user has clicked this element ID earlier
    if (clickedElementIds.includes(cand.element.id)) {
      score += 10; // Boost for historical success
    }

    // 3. Compute detailed confidence using trust engine
    const trustReport = calculateConfidence(query, domAnalysis.url, domAnalysis.title, cand.element);

    // Final score out of 100
    const finalScore = Math.min(100, Math.round(score + (trustReport.score * 0.3)));

    return {
      element: cand.element,
      score: finalScore,
      confidence: trustReport.score,
      reasons: trustReport.reasons,
    };
  });

  // Sort descending by score
  return recommendations.sort((a, b) => b.score - a.score);
}
