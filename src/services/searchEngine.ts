import { DOMAnalysisResult, AnalyzedElement } from '../content/domAnalyzer';

export interface SearchCandidate {
  element: AnalyzedElement;
  matchedText: string;
  relevanceScore: number; // Raw text matching score (0.0 to 1.0)
}

export function searchPage(
  query: string,
  domAnalysis: DOMAnalysisResult
): SearchCandidate[] {
  const normalizedQuery = query.toLowerCase().trim();
  if (!normalizedQuery) return [];

  const keywords = normalizedQuery.split(/\s+/).filter(w => w.length > 2);
  if (keywords.length === 0) return [];

  const candidates: SearchCandidate[] = [];

  // Group all elements to scan
  const allElements: AnalyzedElement[] = [
    ...domAnalysis.headings,
    ...domAnalysis.buttons,
    ...domAnalysis.links,
    ...domAnalysis.searchBars,
    ...domAnalysis.dropdowns,
    ...domAnalysis.tabs,
    ...domAnalysis.accordions,
    ...domAnalysis.pagination,
    ...domAnalysis.modals
  ];

  allElements.forEach((el) => {
    const text = (el.text || '').toLowerCase();
    const ariaLabel = (el.ariaLabel || '').toLowerCase();
    const placeholder = (el.placeholder || '').toLowerCase();
    const fullText = `${text} ${ariaLabel} ${placeholder}`.trim();

    if (!fullText) return;

    // Calculate how many keywords match this element
    let matchCount = 0;
    let exactPhraseMatch = false;

    if (fullText.includes(normalizedQuery)) {
      exactPhraseMatch = true;
      matchCount += 2; // Weight exact match higher
    }

    keywords.forEach((word) => {
      if (fullText.includes(word)) {
        matchCount++;
      }
    });

    if (matchCount > 0) {
      // Calculate raw matching score
      const relevanceScore = exactPhraseMatch ? 1.0 : matchCount / (keywords.length + 1);
      candidates.push({
        element: el,
        matchedText: el.text || el.placeholder || el.ariaLabel || 'Unnamed Element',
        relevanceScore: Math.min(1.0, relevanceScore),
      });
    }
  });

  return candidates;
}
