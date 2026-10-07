import type { SecretRule, Severity } from '../types.js';
import { BUILTIN_RULES } from './definitions.js';

export { BUILTIN_RULES };

export class RuleRegistry {
  private rules: Map<string, SecretRule> = new Map();

  constructor(initialRules: SecretRule[] = BUILTIN_RULES) {
    for (const rule of initialRules) {
      this.rules.set(rule.id, rule);
    }
  }

  public register(rule: SecretRule): void {
    this.rules.set(rule.id, rule);
  }

  public getRule(id: string): SecretRule | undefined {
    return this.rules.get(id);
  }

  public getAllRules(): SecretRule[] {
    return Array.from(this.rules.values());
  }

  public getFilteredRules(options?: {
    minSeverity?: Severity;
    includeRules?: string[];
    excludeRules?: string[];
  }): SecretRule[] {
    const severityOrder: Record<Severity, number> = {
      low: 1,
      medium: 2,
      high: 3,
      critical: 4
    };

    const minLevel = options?.minSeverity ? severityOrder[options.minSeverity] : 1;

    return this.getAllRules().filter((rule) => {
      if (options?.includeRules && !options.includeRules.includes(rule.id)) {
        return false;
      }
      if (options?.excludeRules && options.excludeRules.includes(rule.id)) {
        return false;
      }
      if (severityOrder[rule.severity] < minLevel) {
        return false;
      }
      return true;
    });
  }
}
