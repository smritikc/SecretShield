import { describe, it, expect } from 'vitest';
import { generateRemediationPlan, generateEnvExample, suggestEnvVarName } from './index.js';
import type { Finding } from '@secretshield/detectors';

describe('Remediation Engine', () => {
  const mockAwsFinding: Finding = {
    ruleId: 'aws-access-key-id',
    ruleName: 'AWS Access Key ID',
    category: 'cloud',
    severity: 'critical',
    description: 'AWS access key',
    filePath: 'src/aws.ts',
    lineNumber: 10,
    column: 5,
    maskedSecret: 'AKIA************MPLE',
    fingerprint: 'aws-fp-123',
    entropy: 3.8,
    confidence: 'high',
    confidenceScore: 85,
    snippet: 'accessKeyId: "AKIAIOSFODNN7EXAMPLE"',
    remediation: {
      hint: 'Revoke AWS key',
      revokeUrl: 'https://console.aws.amazon.com/iam/home#/security_credentials'
    }
  };
// changes
  it('generates a remediation plan with rotation steps and env variable suggestion', () => {
    const plan = generateRemediationPlan(mockAwsFinding);
    expect(plan.envVarNameSuggested).toBe('AWS_ACCESS_KEY_ID');
    expect(plan.rotationSteps.length).toBeGreaterThan(0);
    expect(plan.gitPurgeCommand).toContain('git filter-repo');
  });

  it('suggests appropriate env variable names', () => {
    expect(suggestEnvVarName(mockAwsFinding)).toBe('AWS_ACCESS_KEY_ID');
  });

  it('generates a clean .env.example file from findings', () => {
    const result = generateEnvExample([mockAwsFinding]);
    expect(result.variablesFound).toContain('AWS_ACCESS_KEY_ID');
    expect(result.envExampleContent).toContain('AWS_ACCESS_KEY_ID=your_aws_access_key_id_here');
    expect(result.envExampleContent).toContain('# Safe for committing to Git (.env.example)');
  });
});
