import { SiteProfile } from './genericProfile';

export const educationProfile: SiteProfile = {
  type: 'education',
  name: 'Academic Institution Profile',
  extraSafety: false,
  detectWorkflow: true,
  description: 'Prioritizes course Catalogs, student dashboards, financial aid resources, and application links.',
  suggestedPrompts: [
    'Apply for scholarships',
    'Find course catalog',
    'Where is the student portal?',
    'Contact admissions'
  ],
};
