/**
 * Masks a sensitive secret string so that it can be safely stored,
 * displayed in terminal outputs, posted to PR comments, and rendered in the dashboard.
 *
 * Example:
 * AKIAIOSFODNN7EXAMPLE -> AKIA***************MPLE
 * sk_live_51NzABC12345XYZ -> sk_live_*********5XYZ
 */
export function maskSecret(secret: string): string {
  if (!secret) return '***';

  const len = secret.length;

  if (len <= 6) {
    return '*'.repeat(len);
  }

  if (len <= 12) {
    const visiblePrefix = secret.slice(0, 2);
    const visibleSuffix = secret.slice(-2);
    const maskedMiddle = '*'.repeat(len - 4);
    return `${visiblePrefix}${maskedMiddle}${visibleSuffix}`;
  }

  // For longer secrets, preserve prefix indicators (e.g. sk_live_, AKIA, ghp_)
  let prefixLen = 4;
  if (secret.startsWith('sk_live_') || secret.startsWith('sk_test_') || secret.startsWith('rk_live_')) {
    prefixLen = 8;
  } else if (secret.startsWith('github_pat_')) {
    prefixLen = 11;
  } else if (secret.startsWith('sk-ant-api03-')) {
    prefixLen = 13;
  } else if (secret.startsWith('sk-proj-')) {
    prefixLen = 8;
  }

  const suffixLen = 4;
  const visiblePrefix = secret.slice(0, prefixLen);
  const visibleSuffix = secret.slice(-suffixLen);
  const maskedCount = Math.max(6, len - prefixLen - suffixLen);
  const maskedMiddle = '*'.repeat(maskedCount);

  return `${visiblePrefix}${maskedMiddle}${visibleSuffix}`;
}
