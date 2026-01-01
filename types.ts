
export enum ExperienceLevel {
  BEGINNER = '初心者（〜1年）',
  INTERMEDIATE = '中級者（1〜3年）',
  ADVANCED = '上級者（3年以上）'
}

export enum InvestmentStyle {
  HIGH_RISK = '高リスク・高リターン',
  BALANCED = 'バランス型',
  LOW_RISK = '安定・低リスク',
  DIVIDEND = '配当金重視'
}

export enum InvestmentPurpose {
  GROWTH = '資産成長',
  DIVIDEND = '配当収入',
  FIRE = 'FIRE',
  OTHER = 'その他'
}

export interface UserProfile {
  age: string;
  income: string;
  experience: ExperienceLevel;
  style: InvestmentStyle;
  purpose: InvestmentPurpose;
}

export interface GoogleUser {
  name: string;
  email: string;
  picture: string;
}

export enum ProductType {
  SPOT = '現物',
  MARGIN_JP = '信用日本',
  MARGIN_US = '信用米国'
}

export interface PortfolioItem {
  id: string;
  name: string;
  ticker: string;
  market: '日本' | '米国';
  type: ProductType;
  quantity: number;
  entryPrice: number;
  currentPrice: number;
  marketValue: number;
  profitLoss: number;
  sector?: string;
  per?: number;
  pbr?: number;
  marketCap?: number; // In JPY (or USD, but normalized for display)
  marketCapDisplay?: string;
  marginType?: 'Long' | 'Short' | '買建' | '売建';
  isEnriched?: boolean;
}

export interface AnalysisResult {
  summary: {
    spotJp: { investment: number; value: number; profit: number; ratio: number };
    spotUs: { investment: number; value: number; profit: number; ratio: number };
    marginJp: { investment: number; value: number; profit: number; ratio: number };
    marginUs: { investment: number; value: number; profit: number; ratio: number };
    averagePer: number;
    averagePbr: number;
  };
  sectorAnalysis: {
    name: string;
    count: number;
    ratio: number;
    marginRatio: number;
  }[];
  riskAnalysis: string;
  reconstructionPlan: {
    currentEvaluation: {
      positives: string[];
      risks: string[];
      missedPoints: string[];
    };
    strategy: {
      leverageStrategy: string;
      sectorStrategy: string;
      allocationStrategy: string;
      timeframeStrategy: string;
    };
    improvementImage: string[];
  };
}
