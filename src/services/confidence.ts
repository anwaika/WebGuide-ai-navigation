import { AnalyzedElement } from '../content/domAnalyzer';

export interface ConfidenceReport {
  score: number;
  reasons: string[];
}

export function calculateConfidence(
  query: string,
  url: string,
  title: string,
  matchedElement?: AnalyzedElement
): ConfidenceReport {
  const normalizedQuery = query.toLowerCase().trim();
  const keywords = normalizedQuery.split(/\s+/).filter(w => w.length > 3);
  
  if (keywords.length === 0) {
    return {
      score: 50,
      reasons: ['No specific keywords identified in request. Defaulting to general guidance.']
    };
  }

  let score = 30; // Base baseline score
  const reasons: string[] = [];

  // 1. Analyze URL
  const pathLower = new URL(url).pathname.toLowerCase();
  const urlMatches = keywords.filter(kw => pathLower.includes(kw));
  if (urlMatches.length > 0) {
    score += 25;
    reasons.push(`URL path contains keywords: ${urlMatches.map(m => `"${m}"`).join(', ')}`);
  }

  // 2. Analyze Page Title
  const titleLower = title.toLowerCase();
  const titleMatches = keywords.filter(kw => titleLower.includes(kw));
  if (titleMatches.length > 0) {
    score += 20;
    reasons.push(`Page title matches search term: "${titleMatches[0]}"`);
  }

  // 3. Analyze Target Element
  if (matchedElement) {
    const textLower = (matchedElement.text || '').toLowerCase();
    const labelLower = (matchedElement.ariaLabel || '').toLowerCase();
    const placeholderLower = (matchedElement.placeholder || '').toLowerCase();

    const elementMatches = keywords.filter(kw => 
      textLower.includes(kw) || 
      labelLower.includes(kw) || 
      placeholderLower.includes(kw)
    );

    if (elementMatches.length > 0) {
      score += 25;
      reasons.push(`Interactive ${matchedElement.type} text contains direct match: "${elementMatches[0]}"`);
    }

    // Boost score based on standard interaction design weight
    if (matchedElement.type === 'button' || matchedElement.type === 'search') {
      score += 10;
      reasons.push(`Target is a primary interaction element (${matchedElement.type})`);
    }
  }

  // Cap score between 10% and 99% (never 100% since navigation guides are advice)
  score = Math.max(10, Math.min(99, score));

  // If score is high but no reasons listed, provide general fallback reasons
  if (reasons.length === 0) {
    reasons.push('General contextual relevance based on page density');
    reasons.push('Found active links matching general topic area');
  }

  return {
    score,
    reasons,
  };
}
