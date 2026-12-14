import { DOMAnalysisResult } from '../content/domAnalyzer';

export interface ComplexityAnalysis {
  complexityScore: number; // Scale of 1 to 10
  reasons: string[];
  elementsSummary: {
    links: number;
    buttons: number;
    forms: number;
    dropdowns: number;
    tabs: number;
    tables: number;
  };
}

export function analyzeSiteComplexity(domAnalysis: DOMAnalysisResult): ComplexityAnalysis {
  const linkCount = domAnalysis.links.length;
  const buttonCount = domAnalysis.buttons.length;
  const formCount = domAnalysis.searchBars.length; // inputs + search
  const dropdownCount = domAnalysis.dropdowns.length;
  const tabCount = domAnalysis.tabs.length;
  const tableCount = domAnalysis.tables.length;
  const accordionCount = domAnalysis.accordions.length;
  const modalCount = domAnalysis.modals.length;

  let score = 2; // Starting baseline complexity

  const reasons: string[] = [];

  // 1. Evaluate Links density
  if (linkCount > 40) {
    score += 3;
    reasons.push(`High density of links (${linkCount} navigation items found)`);
  } else if (linkCount > 15) {
    score += 2;
    reasons.push(`${linkCount} navigation links found`);
  }

  // 2. Evaluate Inputs & Form elements
  if (formCount > 5) {
    score += 2;
    reasons.push(`Multiple form inputs or search controllers (${formCount} fields)`);
  } else if (formCount > 1) {
    score += 1;
    reasons.push(`${formCount} search/input fields detected`);
  }

  // 3. Evaluate dropdowns, tabs and accordion menus (nested complexity)
  const nestedCount = dropdownCount + tabCount + accordionCount;
  if (nestedCount > 6) {
    score += 2;
    reasons.push(`Numerous nested/interactive elements (${nestedCount} dropdowns/tabs/accordions)`);
  } else if (nestedCount > 2) {
    score += 1;
    reasons.push(`${nestedCount} interactive dropdowns/tabs detected`);
  }

  // 4. Tables check
  if (tableCount > 2) {
    score += 1;
    reasons.push(`Multiple data tables (${tableCount}) presenting rich datasets`);
  } else if (tableCount === 1) {
    score += 0.5;
    reasons.push('Contains a structured data grid table');
  }

  // 5. Modals check
  if (modalCount > 0) {
    score += 0.5;
    reasons.push('Dynamic popups or modal overlays registered');
  }

  // Round complexity to nearest integer, cap at 10
  const finalScore = Math.min(10, Math.max(1, Math.round(score)));

  // If score is high, add friendly warning
  if (finalScore >= 7) {
    reasons.unshift('This website appears highly complex with dense information architecture.');
  } else if (finalScore >= 4) {
    reasons.unshift('This website has moderate complexity.');
  } else {
    reasons.unshift('This website has a simple, easy-to-navigate layout.');
  }

  return {
    complexityScore: finalScore,
    reasons,
    elementsSummary: {
      links: linkCount,
      buttons: buttonCount,
      forms: formCount,
      dropdowns: dropdownCount,
      tabs: tabCount,
      tables: tableCount,
    },
  };
}
