import type { Confidence, MatchContext } from './types.js';
import { isTrivialSequence } from './entropy.js';

export interface ScoreAssessment {
  confidence: Confidence;
  confidenceScore: number; // 0 - 100
  isSuppressed: boolean;
  suppressionReason?: string;
  isFalsePositive: boolean;
}

const HIGH_CONFIDENCE_VAR_NAMES = [
  'secret',
  'token',
  'api_key',
  'apikey',
  'auth_token',
  'access_token',
  'private_key',
  'client_secret',
  'password',
  'passwd',
  'pwd',
  'credentials',
  'app_secret',
  'encryption_key'
];

const LOW_CONFIDENCE_INDICATORS = [
  'test',
  'dummy',
  'sample',
  'placeholder',
  'mock',
  'fixture',
  'example',
  'fake'
];

/**
 * Assesses context around a candidate match to score confidence and prune false positives.
 */
export function assessContext(
  matchedSecret: string,
  entropy: number,
  entropyThreshold: number | undefined,
  context: MatchContext
): ScoreAssessment {
  const line = context.lineText;
  const lowerLine = line.toLowerCase();
  const filePath = context.filePath.toLowerCase();

  // 1. Check for inline suppression directives: `shield:ignore` or `gitleaks:allow`
  if (
    lowerLine.includes('shield:ignore') ||
    lowerLine.includes('secret:ignore') ||
    lowerLine.includes('gitleaks:allow') ||
    lowerLine.includes('nosecret')
  ) {
    return {
      confidence: 'low',
      confidenceScore: 0,
      isSuppressed: true,
      suppressionReason: 'Inline comment suppression (shield:ignore)',
      isFalsePositive: true
    };
  }

  // 2. Check for trivial patterns or obvious placeholders
  if (isTrivialSequence(matchedSecret)) {
    return {
      confidence: 'low',
      confidenceScore: 10,
      isSuppressed: false,
      isFalsePositive: true
    };
  }

  // 3. Base score calculation
  let score = 70;

  // Check entropy threshold if rule defined one
  if (entropyThreshold !== undefined) {
    if (entropy < entropyThreshold) {
      score -= 35;
    } else {
      score += 10;
    }
  }

  // Boost for high-confidence variable names nearby on the line
  const hasHighConfidenceVar = HIGH_CONFIDENCE_VAR_NAMES.some((keyword) =>
    lowerLine.includes(keyword)
  );
  if (hasHighConfidenceVar) {
    score += 15;
  }

  // Penalize for test files or documentation
  const isTestOrDocFile =
    filePath.includes('/test/') ||
    filePath.includes('/tests/') ||
    filePath.includes('/__tests__/') ||
    filePath.includes('/spec/') ||
    filePath.includes('/fixtures/') ||
    filePath.includes('/mock/') ||
    filePath.endsWith('.test.ts') ||
    filePath.endsWith('.test.js') ||
    filePath.endsWith('.spec.ts') ||
    filePath.endsWith('.md') ||
    filePath.endsWith('.markdown');

  if (isTestOrDocFile) {
    score -= 20;
  }

  // Penalize for test/dummy variable names
  const hasLowConfidenceVar = LOW_CONFIDENCE_INDICATORS.some((keyword) =>
    lowerLine.includes(keyword)
  );
  if (hasLowConfidenceVar) {
    score -= 15;
  }

  // Clamp score between 0 and 100
  score = Math.max(0, Math.min(100, score));

  // Determine categorical confidence
  let confidence: Confidence = 'medium';
  if (score >= 75) {
    confidence = 'high';
  } else if (score < 45) {
    confidence = 'low';
  }

  // Determine if it should be dismissed as a false positive
  const isFalsePositive = score < 30;

  return {
    confidence,
    confidenceScore: score,
    isSuppressed: false,
    isFalsePositive
  };
}
