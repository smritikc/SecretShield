# Security Policy

## Reporting Vulnerabilities

If you discover a vulnerability in SecretShield itself, please **do not open a public GitHub issue**. Instead, email **security@your-domain.com** with the details.

We will acknowledge the report within 48 hours and aim to ship a patch within 7 days for confirmed issues.

## Data Handling

SecretShield is designed around a zero-leakage principle:

1. **Raw secrets are never stored** — findings persist only the `sha256(ruleId + ":" + rawSecret)` fingerprint and a masked version like `AKIA****MPLE`.
2. **No secrets transmitted** — the CLI and pre-commit hook operate entirely offline on your machine.
3. **Bot/dashboard findings** — only the masked value, fingerprint, file path, and line number are sent to the database.
4. **Test corpus** — only fake or synthetically generated secrets that match real formats are included. No real credentials ever enter the repository.

## Responsible Usage

- Live key verification (planned opt-in feature) should only be used against keys you own.
- Do not use SecretShield to scan repositories you are not authorized to access.
- Rate limiting and opt-in consent must be enforced for any verification against external provider APIs.
