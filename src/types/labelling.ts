export type LabellingInstrumentType =
  | 'Gazetted Regulation (Original)'
  | 'Gazetted Amendment'
  | 'Non-Gazetted Direction / Advisory'
  | 'Non-Gazetted E-Commerce Guideline'
  | 'Withdrawn / Superseded Advisory';

export type LegalStatus =
  | 'Active'
  | 'Upcoming Enforcement'
  | 'Superseded'
  | 'Withdrawn';

export interface LabellingRecord {
  id: string;
  versionCode: string;
  instrumentType: LabellingInstrumentType;
  isGazetted: boolean;
  appliesToEcommerce: boolean;
  title: string;
  officialRef: string;
  issuedDate: string;
  effectiveDate: string;
  legalStatus: LegalStatus;
  summaryEn: string;
  summaryHi: string;
  keyMandates: string[];
  ecommerceImpact?: string;
  legalEnforceabilityNote: string;
  sourcePortal: string;
  sourceUrl: string;
  discoveredVia: 'Regulatory Chronology' | 'Live FSSAI Sync' | 'Editorial Entry';
  updatedAt: string;
}

export interface LabellingApiResponse {
  records: LabellingRecord[];
  stats: {
    total: number;
    gazetted: number;
    nonGazetted: number;
    ecommerceCount: number;
    activeCount: number;
    upcomingCount: number;
  };
}

export interface LabellingSyncResponse {
  added: LabellingRecord[];
  skippedDuplicates: number;
  summary: string;
  groundingSources: Array<{ title: string; url: string }>;
  stats: LabellingApiResponse['stats'];
}
