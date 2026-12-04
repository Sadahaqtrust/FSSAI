export type AuthorityScope = 'Central (FSSAI)' | 'State FDA';

export type AdCategory =
  | 'Consumer Awareness Campaign'
  | 'Public Notice & Advisory'
  | 'Advertising & Claims Directive'
  | 'Adulteration & Recall Alert'
  | 'Licensing & FBO Compliance';

export type PublishStatus = 'Published' | 'In Review' | 'Archived';

export type CampaignMedium =
  | 'Print & Gazette'
  | 'Television & Radio'
  | 'Digital & Social Media'
  | 'Outdoor & Transit'
  | 'Official Portal Notice';

export interface GroundingSource {
  title: string;
  url: string;
}

export interface FoodSafetyAd {
  id: string;
  accessionNo: string;
  title: string;
  campaignTagline?: string;
  authorityName: string;
  authorityScope: AuthorityScope;
  stateOrUT: string;
  category: AdCategory;
  medium: CampaignMedium;
  fssaReference: string;
  publishedDate: string;
  effectivePeriod: string;
  summary: string;
  fullText: string;
  keyDirectives: string[];
  targetAudience: string;
  sourcePortal: string;
  sourceUrl: string;
  status: PublishStatus;
  featuredTier?: 'lead' | 'secondary' | 'standard';
  visualSlot?: 'eat_right' | 'testing_lab' | 'packaging';
  verifiedAt: string;
  discoveredVia: 'Official Archive' | 'Live Search Sweep' | 'Editorial Submission';
  groundingSources?: GroundingSource[];
}

export interface AggregateSweepRequest {
  jurisdiction: string;
  categoryFocus: string;
  keywords?: string;
}

export interface AggregateSweepResponse {
  added: FoodSafetyAd[];
  skippedDuplicates: number;
  groundingSources: GroundingSource[];
  sweepSummary: string;
  jurisdiction: string;
  timestamp: string;
}

export interface AdsApiResponse {
  ads: FoodSafetyAd[];
  stats: {
    total: number;
    published: number;
    inReview: number;
    centralCount: number;
    stateCount: number;
    statesCovered: number;
  };
}

export const INDIAN_STATES_AND_UTS: string[] = [
  'All India (Central)',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi (NCT)',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu & Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

export const AD_CATEGORIES: AdCategory[] = [
  'Consumer Awareness Campaign',
  'Public Notice & Advisory',
  'Advertising & Claims Directive',
  'Adulteration & Recall Alert',
  'Licensing & FBO Compliance',
];
