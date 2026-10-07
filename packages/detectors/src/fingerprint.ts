import { createHash } from 'node:crypto';

/**
 * Generates a deterministic SHA-256 fingerprint hash for a finding.
 * Format: sha256(ruleId + ":" + rawSecret)
 *
 * This allows deduplicating and triaging findings across multiple scans, PRs,
 * and dashboard views without ever persisting the raw secret in plaintext.
 */
export function generateFingerprint(ruleId: string, rawSecret: string): string {
  const hash = createHash('sha256');
  hash.update(`${ruleId}:${rawSecret.trim()}`);
  return hash.digest('hex');
}
