export type Severity = 'critical' | 'high' | 'medium' | 'low';
export type Confidence = 'high' | 'medium' | 'low';

export type SecretCategory =
  | 'cloud'
  | 'vcs'
  | 'payment'
  | 'ai'
  | 'auth'
  | 'communication'
  | 'database'
  | 'crypto'
  | 'generic';

export interface MatchContext {
  lineText: string;
  lineNumber: number;
  filePath: string;
  beforeLines?: string[];
  afterLines?: string[];
}

export interface SecretRule {
  id: string;
  name: string;
  description: string;
  category: SecretCategory;
  severity: Severity;
  regex: RegExp;
  keywords: string[];
  entropyThreshold?: number;
  secretGroup?: number; // Regex capture group representing the actual secret payload
  validator?: (match: string, context: MatchContext) => boolean;
  remediationHint: string;
  revokeUrl?: string;
}

export interface Finding {
  ruleId: string;
  ruleName: string;
  category: SecretCategory;
  severity: Severity;
  description: string;
  filePath: string;
  lineNumber: number;
  column: number;
  maskedSecret: string;
  fingerprint: string;
  entropy: number;
  confidence: Confidence;
  confidenceScore: number; // 0 - 100
  snippet: string;
  remediation: {
    hint: string;
    revokeUrl?: string;
  };
  author?: string;
  commit?: string;
  date?: string;
}

export interface ScanOptions {
  minSeverity?: Severity;
  rules?: string[];
  ignoreRules?: string[];
  allowlist?: string[];
  maxFileSizeKb?: number;
  includeEntropyGeneric?: boolean;
}

export interface ScanStats {
  filesScanned: number;
  durationMs: number;
  totalFindings: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export interface ScanResult {
  findings: Finding[];
  stats: ScanStats;
}
