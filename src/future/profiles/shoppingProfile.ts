import { SiteProfile } from './genericProfile';

export const shoppingProfile: SiteProfile = {
  type: 'shopping',
  name: 'E-Commerce Profile',
  extraSafety: false,
  detectWorkflow: false,
  description: 'Prioritizes listing grids, shopping carts, item specifications, and search options.',
  suggestedPrompts: [
    'Find checkout page',
    'Where is my shopping cart?',
    'Find product categories',
    'Show filters'
  ],
};
