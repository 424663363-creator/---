export enum RiskLevel {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH'
}

export enum Severity {
  INFO = 'INFO',
  WARNING = 'WARNING',
  CRITICAL = 'CRITICAL'
}

export interface AuditIssue {
  category: string;
  description: string;
  severity: Severity;
  probability: number; // 0-100 confidence that this issue exists
  ruleReference?: string; // Which specific rule was violated
}

export interface TextAnalysis {
  typos: string[];           // List of spelling errors found
  punctuation: string[];     // List of punctuation issues
  betterPhrasing: string[];  // Suggestions for sentence structure optimization
}

export interface AuditResult {
  overallScore: number; // 0-100 (100 is perfect)
  riskLevel: RiskLevel;
  summary: string;
  issues: AuditIssue[];
  // New fields
  textAnalysis?: TextAnalysis;
  optimizationSuggestions?: string[]; // General improvement suggestions (for image or text)
}

export interface AnalysisItem {
  id: string;
  type: 'image' | 'text';
  title: string;
  // Image specific
  file?: File;
  previewUrl?: string;
  // Text specific
  textContent?: string;
  
  status: 'pending' | 'analyzing' | 'complete' | 'error';
  result: AuditResult | null;
  error: string | null;
}

export interface AnalysisState {
  items: AnalysisItem[];
  activeItemId: string | null;
}