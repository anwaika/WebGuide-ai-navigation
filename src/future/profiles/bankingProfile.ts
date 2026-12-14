import { SiteProfile } from './genericProfile';

export const bankingProfile: SiteProfile = {
  type: 'banking',
  name: 'Financial Portal Profile',
  extraSafety: true, // Crucial for banking sites
  detectWorkflow: true,
  description: 'Applies rigorous safety barriers before payments or transfers, masks sensitive forms, and highlights logout states.',
  suggestedPrompts: [
    'Where do I view statements?',
    'Find money transfer page',
    'Open security settings',
    'Explain transaction terms'
  ],
};
