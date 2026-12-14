export interface SiteProfile {
  type: 'generic' | 'government' | 'shopping' | 'banking' | 'education';
  name: string;
  extraSafety: boolean;
  detectWorkflow: boolean;
  description: string;
  suggestedPrompts: string[];
}

export const genericProfile: SiteProfile = {
  type: 'generic',
  name: 'Standard Web Profile',
  extraSafety: false,
  detectWorkflow: false,
  description: 'Applies general search heuristics, highlighting, and page navigation assistance.',
  suggestedPrompts: [
    'Explain this page',
    'Find navigation menu',
    'What are the main links?'
  ],
};
