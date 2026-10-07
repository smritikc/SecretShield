import type { Finding } from '@secretshield/detectors';

export interface RemediationPlan {
  finding: Finding;
  summary: string;
  immediateAction: string;
  rotationSteps: string[];
  revokeUrl?: string;
  envVarNameSuggested: string;
  gitPurgeCommand: string;
}

export interface EnvTemplateResult {
  envExampleContent: string;
  variablesFound: string[];
}
