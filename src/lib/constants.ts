export const PAYMENT_TIERS = [
  { key: 'xs' as const, label: 'Starter', min: 1, max: 99, size: 140, description: 'Basic visibility', priority: 1 },
  { key: 'sm' as const, label: 'Bronze', min: 100, max: 499, size: 180, description: 'Enhanced exposure', priority: 2 },
  { key: 'md' as const, label: 'Silver', min: 500, max: 999, size: 220, description: 'Premium placement', priority: 3 },
  { key: 'lg' as const, label: 'Gold', min: 1000, max: 4999, size: 280, description: 'Top tier with link & animation', priority: 4 },
  { key: 'xl' as const, label: 'Platinum', min: 5000, max: Infinity, size: 340, description: 'Maximum visibility & branding', priority: 5 },
] as const;

export const getTierPriority = (tierKey: string): number => {
  const tier = PAYMENT_TIERS.find(t => t.key === tierKey);
  return tier?.priority ?? 0;
};

export const getTierFromAmount = (amount: number) => {
  return PAYMENT_TIERS.find(t => amount >= t.min && amount <= t.max) ?? PAYMENT_TIERS[0];
};

export const COUNTRIES = [
  'global',
  'United States', 'United Kingdom', 'Canada', 'Australia', 'Germany', 'France',
  'Japan', 'South Korea', 'Brazil', 'India', 'South Africa', 'Nigeria',
  'Kenya', 'Mexico', 'Italy', 'Spain', 'Netherlands', 'Sweden', 'Singapore',
  'United Arab Emirates', 'Saudi Arabia', 'China', 'Russia', 'Indonesia',
  'Philippines', 'Thailand', 'Vietnam', 'Colombia', 'Argentina', 'Chile',
  'Egypt', 'Morocco', 'Ghana', 'Tanzania', 'Ethiopia', 'Poland', 'Turkey',
  'Israel', 'New Zealand', 'Ireland', 'Switzerland', 'Austria', 'Belgium',
  'Denmark', 'Norway', 'Finland', 'Portugal', 'Czech Republic', 'Romania',
  'Hungary', 'Ukraine', 'Pakistan', 'Bangladesh', 'Sri Lanka', 'Malaysia',
];

export const BLOCKED_CATEGORIES = [
  'gambling', 'casino', 'betting', 'pornography', 'porn', 'adult content',
  'sex toys', 'escort', 'weapons', 'firearms', 'ammunition', 'military equipment',
  'explosives', 'same sex', 'lgbtq', 'drugs', 'narcotics', 'marijuana',
  'counterfeit', 'piracy',
];

export const MAX_IMAGE_SIZE_MB = 5;
export const ALLOWED_STATIC_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];
export const ALLOWED_ANIMATED_TYPES = ['image/gif', 'image/webp'];
export const MIN_PAYMENT = 1;
export const ANIMATED_MIN_PAYMENT = 1000;
export const LINK_MIN_PAYMENT = 1000;
export const AFFILIATE_RATES = [0.10, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01];
export const MIN_CASHOUT = 100;
