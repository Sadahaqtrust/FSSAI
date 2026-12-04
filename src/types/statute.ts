export type StatuteType =
  | 'Bare Act (FSSA 2005/2006)'
  | 'Amendment'
  | 'FSS Rules 2011'
  | 'FSSAI Regulation'
  | 'Haryana State Enforcement';

export interface FssaStatute {
  id: string;
  citation: string;
  chapter: string;
  title: string;
  type: StatuteType;
  year: string;
  summaryEn: string;
  summaryHi: string;
  provisionsOverview: string;
  citizenRights: string[];
  penaltiesOrRelief?: string;
  haryanaRelevance: string;
  sourceUrl: string;
  tags: string[];
  pulledVia: 'Statutory Compendium' | 'Live Legal Pull';
  updatedAt: string;
}

export interface AgentChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  language: 'hi' | 'en' | 'bilingual';
  citedStatutes?: Array<{
    id: string;
    citation: string;
    title: string;
  }>;
  haryanaActionSteps?: string[];
  groundingSources?: Array<{
    title: string;
    url: string;
  }>;
  audioBase64?: string;
  timestamp: string;
}

export interface StatutesApiResponse {
  statutes: FssaStatute[];
  counts: {
    total: number;
    bareAct: number;
    amendments: number;
    rules: number;
    regulations: number;
    haryana: number;
  };
}
