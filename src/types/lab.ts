export type FssaiApprovalStatus =
  | 'FSSAI Notified — Referral Lab (Sec. 43(2))'
  | 'FSSAI Notified — Primary Lab (Sec. 43(1))'
  | 'FSSAI Notified — State Public Food Lab'
  | 'Non-FSSAI Approved — NABL Accredited Private'
  | 'Non-FSSAI Approved — Unaccredited / Suspended';

export type LabOwnership =
  | 'Central Government / Apex'
  | 'State Government'
  | 'Private Commercial'
  | 'Institutional / University';

export type LabRegion = 'North' | 'West' | 'South' | 'East' | 'Central' | 'North-East';

export type TestingScope =
  | 'Chemical'
  | 'Biological'
  | 'Radiological'
  | 'Packaging & Mechanical'
  | 'Pesticide & Heavy Metals';

export interface FoodTestingLab {
  id: string;
  registryCode: string;
  name: string;
  city: string;
  stateOrUT: string;
  region: LabRegion;
  address: string;
  ownership: LabOwnership;
  approvalStatus: FssaiApprovalStatus;
  isFssaiApproved: boolean;
  nablAccredited: boolean;
  nablCertRef: string;
  infolnetLinked: boolean;
  fssaLegalBasis: string;
  canIssueFormVIIA: boolean;
  acceptsCitizenSection40: boolean;
  certificationsIssued: string[];
  testingScopes: TestingScope[];
  specialties: string[];
  contactInfo: string;
  sourcePortal: string;
  sourceUrl: string;
  legalAdvisoryNote: string;
  verifiedAt: string;
  discoveredVia: 'Official Directory' | 'Live INFoLNET Sweep' | 'Editorial Entry';
}

export interface LabsApiResponse {
  labs: FoodTestingLab[];
  stats: {
    total: number;
    fssaiApproved: number;
    nonApproved: number;
    referralLabs: number;
    statePublicLabs: number;
    formVIIAEligible: number;
    statesCovered: number;
  };
}

export interface LabDiscoveryResponse {
  added: FoodTestingLab[];
  skippedDuplicates: number;
  summary: string;
  groundingSources: Array<{ title: string; url: string }>;
  stats: LabsApiResponse['stats'];
}

export const LAB_APPROVAL_STATUSES: FssaiApprovalStatus[] = [
  'FSSAI Notified — Referral Lab (Sec. 43(2))',
  'FSSAI Notified — Primary Lab (Sec. 43(1))',
  'FSSAI Notified — State Public Food Lab',
  'Non-FSSAI Approved — NABL Accredited Private',
  'Non-FSSAI Approved — Unaccredited / Suspended',
];
