import type { Finding, MatchContext, ScanOptions, ScanResult, ScanStats, SecretRule } from './types.js';
import { calculateShannonEntropy } from './entropy.js';
import { maskSecret } from './masker.js';
import { generateFingerprint } from './fingerprint.js';
import { assessContext } from './context-scorer.js';
import { RuleRegistry } from './rules/index.js';

export class DetectorEngine {
  private registry: RuleRegistry;

  constructor(registry?: RuleRegistry) {
    this.registry = registry || new RuleRegistry();
  }

  /**
   * Scans a single text content (e.g. from a file or diff chunk) and returns detected findings.
   */
  public scanContent(content: string, filePath: string, options?: ScanOptions): Finding[] {
    if (!content || content.trim().length === 0) {
      return [];
    }

    const rules = this.registry.getFilteredRules({
      minSeverity: options?.minSeverity,
      includeRules: options?.rules,
      excludeRules: options?.ignoreRules
    });

    const lines = content.split(/\r?\n/);
    const findings: Finding[] = [];
    const seenFingerprints = new Set<string>();

    for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
      const lineText = lines[lineIdx];
      if (lineText.length === 0 || lineText.length > 5000) {
        // Skip empty or excessively long minified lines
        continue;
      }

      // Context window: 2 lines before and 2 lines after
      const beforeLines = lines.slice(Math.max(0, lineIdx - 2), lineIdx);
      const afterLines = lines.slice(lineIdx + 1, Math.min(lines.length, lineIdx + 3));

      const context: MatchContext = {
        lineText,
        lineNumber: lineIdx + 1,
        filePath,
        beforeLines,
        afterLines
      };

      for (const rule of rules) {
        // 1. Fast Keyword Prefilter:
        // Skip regex evaluation entirely if none of the rule's keywords are in the line
        if (rule.keywords.length > 0) {
          const hasKeyword = rule.keywords.some((kw) => lineText.includes(kw));
          if (!hasKeyword) {
            continue;
          }
        }

        // 2. Regex match
        const regex = new RegExp(rule.regex.source, rule.regex.flags.includes('g') ? rule.regex.flags : rule.regex.flags + 'g');
        let match: RegExpExecArray | null;

        while ((match = regex.exec(lineText)) !== null) {
          const secretPayload = rule.secretGroup && match[rule.secretGroup] ? match[rule.secretGroup] : match[0];
          if (!secretPayload || secretPayload.length < 6) {
            continue;
          }

          // 3. Custom validator if defined
          if (rule.validator && !rule.validator(secretPayload, context)) {
            continue;
          }

          // 4. Entropy calculation
          const entropy = calculateShannonEntropy(secretPayload);

          // 5. Context assessment and false positive prune
          const assessment = assessContext(secretPayload, entropy, rule.entropyThreshold, context);
          if (assessment.isFalsePositive || assessment.isSuppressed) {
            continue;
          }

          // 6. Fingerprint generation & deduplication
          const fingerprint = generateFingerprint(rule.id, secretPayload);
          if (seenFingerprints.has(fingerprint)) {
            continue;
          }
          seenFingerprints.add(fingerprint);

          // 7. Mask secret
          const masked = maskSecret(secretPayload);

          // 8. Create Snippet
          const colIndex = match.index >= 0 ? match.index + 1 : 1;
          const snippet = lineText.trim();

          findings.push({
            ruleId: rule.id,
            ruleName: rule.name,
            category: rule.category,
            severity: rule.severity,
            description: rule.description,
            filePath,
            lineNumber: lineIdx + 1,
            column: colIndex,
            maskedSecret: masked,
            fingerprint,
            entropy,
            confidence: assessment.confidence,
            confidenceScore: assessment.confidenceScore,
            snippet,
            remediation: {
              hint: rule.remediationHint,
              revokeUrl: rule.revokeUrl
            }
          });
        }
      }
    }

    return findings;
  }

  /**
   * Scans multiple files and returns structured results and statistics.
   */
  public scanFiles(files: { path: string; content: string }[], options?: ScanOptions): ScanResult {
    const startTime = Date.now();
    const allFindings: Finding[] = [];

    for (const file of files) {
      const fileFindings = this.scanContent(file.content, file.path, options);
      allFindings.push(...fileFindings);
    }

    const durationMs = Date.now() - startTime;
    const stats: ScanStats = {
      filesScanned: files.length,
      durationMs,
      totalFindings: allFindings.length,
      critical: allFindings.filter((f) => f.severity === 'critical').length,
      high: allFindings.filter((f) => f.severity === 'high').length,
      medium: allFindings.filter((f) => f.severity === 'medium').length,
      low: allFindings.filter((f) => f.severity === 'low').length
    };

    return {
      findings: allFindings,
      stats
    };
  }
}
