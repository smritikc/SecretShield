import type { Finding } from '@secretshield/detectors';
import { generateRemediationPlan } from '@secretshield/remediation';

export function formatPrComment(findings: Finding[], repoFullName: string, prNumber: number): string {
  if (findings.length === 0) {
    return `### 🛡️ SecretShield: All Clean! ✨
No leaked secrets, credentials, or API keys were detected in PR #${prNumber}.`;
  }

  const criticalCount = findings.filter((f) => f.severity === 'critical').length;
  const highCount = findings.filter((f) => f.severity === 'high').length;
  const mediumCount = findings.filter((f) => f.severity === 'medium').length;

  const lines = [
    `## 🚨 SecretShield Alert: Potential Secrets Detected in PR #${prNumber}`,
    `> **Warning:** SecretShield found **${findings.length}** potential secret exposure(s) in this pull request. Please resolve them before merging.`,
    '',
    `| Severity | Total |`,
    `| :--- | :--- |`,
    `| 🔴 Critical | **${criticalCount}** |`,
    `| 🟠 High | **${highCount}** |`,
    `| 🟡 Medium | **${mediumCount}** |`,
    '',
    `### 📋 Finding Details`,
    ''
  ];

  findings.forEach((f, idx) => {
    const plan = generateRemediationPlan(f);
    lines.push(`#### ${idx + 1}. \`${f.ruleName}\` (${f.severity.toUpperCase()})`);
    lines.push(`- **Location**: \`${f.filePath}:${f.lineNumber}\``);
    lines.push(`- **Masked Token**: \`${f.maskedSecret}\``);
    lines.push(`- **Entropy**: ${f.entropy.toFixed(2)} bits/char (${f.confidenceScore}% confidence)`);
    lines.push(`- **Fingerprint**: \`${f.fingerprint.slice(0, 16)}...\``);
    lines.push('');
    lines.push('```');
    lines.push(f.snippet);
    lines.push('```');
    lines.push('');
    lines.push(`**Immediate Action**: ${plan.immediateAction}`);
    if (f.remediation.revokeUrl) {
      lines.push(`🔗 [Click here to revoke/rotate in provider console](${f.remediation.revokeUrl})`);
    }
    lines.push('');
  });

  lines.push('---');
  lines.push('*Automated security scan powered by [SecretShield](https://github.com/secret-shield/secret-shield). To suppress false positives, add `# shield:ignore` next to the line.*');

  return lines.join('\n');
}
