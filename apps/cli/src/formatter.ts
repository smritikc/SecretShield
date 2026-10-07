import chalk from 'chalk';
import type { Finding, ScanStats } from '@secretshield/detectors';
import { generateRemediationPlan } from '@secretshield/remediation';

export function printBanner(): void {
  console.log(chalk.bold.cyan(`
  🛡️  SecretShield — Leaked Secrets & Token Scanner
  ──────────────────────────────────────────────────`));
}

export function printFinding(finding: Finding, index: number, total: number): void {
  const sevBadge = formatSeverityBadge(finding.severity);
  const confidenceBadge = formatConfidenceBadge(finding.confidence, finding.confidenceScore);

  console.log(`\n${chalk.bold(`[${index + 1}/${total}]`)} ${sevBadge} ${chalk.bold.white(finding.ruleName)} ${confidenceBadge}`);
  console.log(`   ${chalk.gray('File:')}        ${chalk.cyan(finding.filePath)}:${chalk.yellow(finding.lineNumber)}:${chalk.yellow(finding.column)}`);
  console.log(`   ${chalk.gray('Masked:')}      ${chalk.red.bold(finding.maskedSecret)}`);
  console.log(`   ${chalk.gray('Entropy:')}     ${chalk.magenta(finding.entropy.toFixed(2))} bits/char`);
  console.log(`   ${chalk.gray('Fingerprint:')} ${chalk.dim(finding.fingerprint.slice(0, 16))}...`);
  
  if (finding.snippet) {
    console.log(`   ${chalk.gray('Code:')}        ${chalk.bgGray.white(` ${finding.snippet} `)}`);
  }

  // Print remediation advice
  const remediation = generateRemediationPlan(finding);
  console.log(`   ${chalk.gray('Action:')}      ${chalk.yellow(remediation.immediateAction)}`);
  if (finding.remediation.revokeUrl) {
    console.log(`   ${chalk.gray('Revoke URL:')}  ${chalk.underline.blue(finding.remediation.revokeUrl)}`);
  }
}

export function printSummary(stats: ScanStats): void {
  console.log(chalk.bold('\n──────────────────────────────────────────────────'));
  console.log(chalk.bold('📊 Scan Summary:'));
  console.log(`   Files Scanned:   ${chalk.bold(stats.filesScanned)}`);
  console.log(`   Duration:        ${chalk.bold(stats.durationMs)}ms`);
  console.log(`   Total Findings:  ${stats.totalFindings > 0 ? chalk.bold.red(stats.totalFindings) : chalk.bold.green('0 (Clean! No leaks detected)')}`);

  if (stats.totalFindings > 0) {
    console.log(`   Critical:        ${stats.critical > 0 ? chalk.bgRed.white.bold(` ${stats.critical} `) : chalk.gray('0')}`);
    console.log(`   High:            ${stats.high > 0 ? chalk.red.bold(stats.high) : chalk.gray('0')}`);
    console.log(`   Medium:          ${stats.medium > 0 ? chalk.yellow.bold(stats.medium) : chalk.gray('0')}`);
    console.log(`   Low:             ${stats.low > 0 ? chalk.blue.bold(stats.low) : chalk.gray('0')}`);
    console.log(chalk.red.bold('\n⚠️  ACTION REQUIRED: Revoke and rotate exposed credentials immediately!'));
  } else {
    console.log(chalk.green.bold('\n✨ All checks passed! No secrets found.'));
  }
  console.log(chalk.bold('──────────────────────────────────────────────────\n'));
}

function formatSeverityBadge(severity: string): string {
  switch (severity) {
    case 'critical':
      return chalk.bgRed.white.bold(' CRITICAL ');
    case 'high':
      return chalk.bgHex('#FF5722').white.bold(' HIGH ');
    case 'medium':
      return chalk.bgYellow.black.bold(' MEDIUM ');
    case 'low':
      return chalk.bgBlue.white.bold(' LOW ');
    default:
      return chalk.bgGray.white(severity.toUpperCase());
  }
}

function formatConfidenceBadge(confidence: string, score: number): string {
  const label = `(${score}% confidence)`;
  if (confidence === 'high') return chalk.green(label);
  if (confidence === 'medium') return chalk.yellow(label);
  return chalk.gray(label);
}
