import { SiteProfile } from './genericProfile';

export const governmentProfile: SiteProfile = {
  type: 'government',
  name: 'Government Services Profile',
  extraSafety: true, // Heightened click/form interception
  detectWorkflow: true, // Active step tracking on
  description: 'Heightens form submission safety checks, alerts about legal terms, and matches structured service workflows.',
  suggestedPrompts: [
    'Renew my passport',
    'Where is the appointment booking?',
    'Find fee schedules',
    'Explain legal terms simply'
  ],
};
