import { describe, it, expect } from 'vitest';
import {
  DetectorEngine,
  calculateShannonEntropy,
  maskSecret,
  generateFingerprint,
  formatSarif
} from './index.js';

describe('Entropy and Masking Utilities', () => {
  it('should calculate accurate Shannon entropy', () => {
    // Repeated chars = 0 entropy
    expect(calculateShannonEntropy('AAAAAAAAAAAA')).toBe(0);

    // High randomness string
    const highEntropy = calculateShannonEntropy('sk_live_51NzABC12345XYZabcdef987654321');
    expect(highEntropy).toBeGreaterThan(3.5);
  });

  it('should correctly mask secrets without revealing middle bytes', () => {
    const awsKey = 'AKIAIOSFODNN7EXAMPLE';
    const masked = maskSecret(awsKey);
    expect(masked.startsWith('AKIA')).toBe(true);
    expect(masked.endsWith('MPLE')).toBe(true);
    expect(masked).toContain('***');
    expect(masked.length).toBeGreaterThanOrEqual(awsKey.length);
  });

  it('should generate consistent SHA-256 fingerprints', () => {
    const fp1 = generateFingerprint('aws-key', 'AKIA1234567890ABCDEF');
    const fp2 = generateFingerprint('aws-key', 'AKIA1234567890ABCDEF');
    const fp3 = generateFingerprint('aws-key', 'AKIA1234567890ABCDEG');

    expect(fp1).toBe(fp2);
    expect(fp1).not.toBe(fp3);
    expect(fp1).toHaveLength(64); // SHA-256 hex length
  });
});

describe('DetectorEngine Detection Pipeline', () => {
  const engine = new DetectorEngine();

  it('should detect AWS Access Key ID in code', () => {
    const code = `
      const awsConfig = {
        accessKeyId: "AKIAIOSFODNN7EXAMPLE",
        region: "us-east-1"
      };
    `;
    const findings = engine.scanContent(code, 'src/aws.ts');
    expect(findings.length).toBe(1);
    expect(findings[0].ruleId).toBe('aws-access-key-id');
    expect(findings[0].severity).toBe('critical');
    expect(findings[0].maskedSecret).toContain('AKIA');
  });

  it('should detect Stripe live secret keys', () => {
    const code = `
      const stripeSecret = "sk_live_51NzABC12345XYZabcdef987654321";
    `;
    const findings = engine.scanContent(code, 'src/billing.ts');
    expect(findings.length).toBe(1);
    expect(findings[0].ruleId).toBe('stripe-secret-key');
    expect(findings[0].category).toBe('payment');
  });

  it('should detect GitHub Personal Access Tokens (Classic)', () => {
    const code = `
      const GITHUB_TOKEN = "ghp_1234567890abcdefghijklmnopqrstuvwxyz";
    `;
    const findings = engine.scanContent(code, '.env');
    expect(findings.length).toBe(1);
    expect(findings[0].ruleId).toBe('github-pat-classic');
  });

  it('should detect OpenAI and Anthropic API keys', () => {
    // OpenAI: sk-proj- prefix + 32+ chars
    // Anthropic: sk-ant-api03- prefix + exactly 80-110 chars
    const anthropicKey = 'sk-ant-api03-' + 'A'.repeat(20) + 'B'.repeat(20) + 'C'.repeat(20) + 'D'.repeat(20);
    const code = `
      const openai = "sk-proj-abc1234567890defghijklmnopqrstuvwxyz123456789";
      const claude = "${anthropicKey}";
    `;
    const findings = engine.scanContent(code, 'src/ai-service.ts');
    const ruleIds = findings.map((f) => f.ruleId);
    expect(ruleIds).toContain('openai-api-key');
    expect(ruleIds).toContain('anthropic-api-key');
    // Anthropic key must NOT be double-counted as an OpenAI key
    expect(ruleIds.filter((id) => id === 'anthropic-api-key').length).toBe(1);
  });

  it('should detect Private Key headers', () => {
    const code = `
      const privateKey = "-----BEGIN RSA PRIVATE KEY-----\\nMIIEowIBAAKCAQEA0...";
    `;
    const findings = engine.scanContent(code, 'keys/id_rsa');
    expect(findings.length).toBe(1);
    expect(findings[0].ruleId).toBe('private-key-header');
  });

  it('should suppress findings when inline comment shield:ignore is used', () => {
    const code = `
      const dummyKey = "AKIAIOSFODNN7EXAMPLE"; // shield:ignore
    `;
    const findings = engine.scanContent(code, 'tests/mock.ts');
    expect(findings.length).toBe(0);
  });

  it('should generate valid SARIF 2.1.0 output', () => {
    const code = 'const key = "ghp_1234567890abcdefghijklmnopqrstuvwxyz";';
    const findings = engine.scanContent(code, 'app.ts');
    const sarif = formatSarif(findings) as any;

    expect(sarif.version).toBe('2.1.0');
    expect(sarif.runs[0].tool.driver.name).toBe('SecretShield');
    expect(sarif.runs[0].results.length).toBe(1);
    expect(sarif.runs[0].results[0].ruleId).toBe('github-pat-classic');
  });
});
