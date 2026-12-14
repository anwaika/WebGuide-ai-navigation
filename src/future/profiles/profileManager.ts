import { SiteProfile, genericProfile } from './genericProfile';
import { governmentProfile } from './governmentProfile';
import { bankingProfile } from './bankingProfile';
import { shoppingProfile } from './shoppingProfile';
import { educationProfile } from './educationProfile';

export function getProfileForUrl(urlStr: string): SiteProfile {
  try {
    const url = new URL(urlStr);
    const hostname = url.hostname.toLowerCase();

    if (hostname.endsWith('.gov') || hostname.includes('gov.')) {
      return governmentProfile;
    }
    if (hostname.endsWith('.edu') || hostname.includes('edu.')) {
      return educationProfile;
    }
    if (
      hostname.includes('bank') ||
      hostname.includes('paypal') ||
      hostname.includes('stripe') ||
      hostname.includes('chase') ||
      hostname.includes('wellsfargo')
    ) {
      return bankingProfile;
    }
    if (
      hostname.includes('shop') ||
      hostname.includes('store') ||
      hostname.includes('amazon') ||
      hostname.includes('ebay') ||
      hostname.includes('shopify')
    ) {
      return shoppingProfile;
    }

    return genericProfile;
  } catch (e) {
    return genericProfile;
  }
}
