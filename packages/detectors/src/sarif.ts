import type { Finding } from './types.js';

/**
 * Converts SecretShield findings into OASIS SARIF v2.1.0 standard format.
 * Can be uploaded to GitHub Code Scanning via actions/upload-sarif.
 */
export function formatSarif(findings: Finding[]): object {
  const rulesMap = new Map<string, Finding>();
  for (const f of findings) {
    if (!rulesMap.has(f.ruleId)) {
      rulesMap.set(f.ruleId, f);
    }
  }

  const sarifRules = Array.from(rulesMap.values()).map((f) => ({
    id: f.ruleId,
    name: f.ruleName,
    shortDescription: {
      text: f.description
    },
    help: {
      text: `${f.remediation.hint}${f.remediation.revokeUrl ? ` Revoke here: ${f.remediation.revokeUrl}` : ''}`,
      markdown: `### Secret Exposure Detected\n\n**Rule**: ${f.ruleName}\n**Severity**: ${f.severity}\n\n**Remediation**:\n${f.remediation.hint}\n\n${f.remediation.revokeUrl ? `[Revoke credentials](${f.remediation.revokeUrl})` : ''}`
    },
    defaultConfiguration: {
      level: f.severity === 'critical' || f.severity === 'high' ? 'error' : 'warning'
    },
    properties: {
      category: f.category,
      tags: ['security', 'secrets', f.category]
    }
  }));

  const results = findings.map((f) => ({
    ruleId: f.ruleId,
    level: f.severity === 'critical' || f.severity === 'high' ? 'error' : 'warning',
    message: {
      text: `Potential secret leak detected: ${f.ruleName} (Fingerprint: ${f.fingerprint.slice(0, 8)}...)`
    },
    locations: [
      {
        physicalLocation: {
          artifactLocation: {
            uri: f.filePath.replace(/\\/g, '/')
          },
          region: {
            startLine: f.lineNumber,
            startColumn: f.column,
            snippet: {
              text: f.snippet
            }
          }
        }
      }
    ],
    properties: {
      maskedSecret: f.maskedSecret,
      entropy: f.entropy,
      confidence: f.confidence
    }
  }));

  return {
    $schema: 'https://raw.githubusercontent.com/oasis-tcs/sarif-spec/master/Schemata/sarif-schema-2.1.0.json',
    version: '2.1.0',
    runs: [
      {
        tool: {
          driver: {
            name: 'SecretShield',
            version: '0.1.0',
            informationUri: 'https://github.com/secret-shield/secret-shield',
            rules: sarifRules
          }
        },
        results
      }
    ]
  };
}
