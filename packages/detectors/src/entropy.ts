/**
 * Calculates the Shannon Entropy of a given string.
 * H(X) = -sum(P(x) * log2(P(x)))
 *
 * Random tokens (like AES keys, Stripe keys, GitHub PATs) generally have high entropy (> 3.5 - 4.2).
 * Simple dummy strings (like "12345678" or "aaaaaaaa") have very low entropy.
 */
export function calculateShannonEntropy(str: string): number {
  if (!str || str.length === 0) return 0;

  const charCounts = new Map<string, number>();
  for (let i = 0; i < str.length; i++) {
    const char = str[i];
    charCounts.set(char, (charCounts.get(char) || 0) + 1);
  }

  let entropy = 0;
  const len = str.length;
  for (const count of charCounts.values()) {
    const p = count / len;
    entropy -= p * Math.log2(p);
  }

  return Number(entropy.toFixed(3));
}

/**
 * Checks if a string looks like a repetitive or sequential placeholder
 */
export function isTrivialSequence(str: string): boolean {
  if (!str || str.length < 4) return true;

  // Check if character variety is extremely low across a substantial length
  const uniqueChars = new Set(str).size;
  if (uniqueChars <= 3 && str.length >= 10) return true;

  // Check for repeated single character (e.g., "aaaaaaaaaaaa", "0000000000")
  if (/^(.)\1+$/.test(str)) return true;

  const lower = str.toLowerCase();

  // If the string is purely a standard dummy placeholder
  const dummyStrings = [
    'your_key_here',
    'your_api_key_here',
    'insert_token_here',
    'change_me',
    'placeholder',
    'xxxx-xxxx-xxxx-xxxx',
    '00000000-0000-0000-0000-000000000000',
    'dummy_secret_token_123',
    'example_secret_key'
  ];

  if (dummyStrings.some((d) => lower === d || lower.includes('your_api_key') || lower.includes('insert_secret'))) {
    return true;
  }

  // If short and sequential
  if (str.length <= 16 && (lower.includes('12345678') || lower.includes('abcdefgh') || lower.includes('qwertyui'))) {
    return true;
  }

  return false;
}
