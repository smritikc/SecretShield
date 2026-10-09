# SecretShield

> High-performance multi-layer secret & credential leak scanner for codebases, PRs, and git history.

[![CI](https://github.com/smritikc/SecretShield/actions/workflows/ci.yml/badge.svg)](https://github.com/smritikc/SecretShield/actions)

## What it detects

SecretShield scans code using a 5-layer detection pipeline:

1. **Keyword prefilter** — skips regex evaluation for rules whose keywords aren't present (fast!)
2. **Regex engine** — 18+ high-quality rules for AWS, GitHub, Stripe, OpenAI, Anthropic, Google, Slack, Discord, JWT, database URLs, private keys, and more
3. **Shannon entropy** — rejects trivial low-entropy strings like `"aaaa"` or `"12345678"` that aren't real secrets
4. **Context scoring** — boosts confidence for `api_key`, `secret`, `token` variable names; reduces it for test files and `# shield:ignore` comments
5. **Deduplication** — SHA-256 fingerprinting prevents duplicate findings across scans

**Critical security property**: Raw secrets are **never stored or printed**. Only masked versions (e.g. `AKIA****MPLE`) and SHA-256 hashes are persisted.

## Architecture

```
secret-shield/
├── apps/
│   ├── cli/           # Local CLI — pre-commit hook, CI scanner
│   ├── github-bot/    # Fastify webhook server for PR scanning & alerts
│   └── dashboard/     # Next.js live playground + findings UI
├── packages/
│   ├── detectors/     # Core engine: regex + entropy + context scoring
│   ├── remediation/   # Step-by-step fix guidance + .env.example generator
│   ├── db/            # Prisma schema + typed client
│   └── config/        # Shared tsconfig
└── test-corpus/       # Fake leaked + clean files for precision/recall testing
```

## Quick Start

```bash
# Install
pnpm install

# Build the workspace
pnpm build

# Scan your current directory
node apps/cli/dist/cli.cjs scan .

# Scan only staged git files (pre-commit)
node apps/cli/dist/cli.cjs scan --staged

# Build the workspace and install the pre-commit hook
pnpm install-hook

# Export SARIF for GitHub Code Scanning
node apps/cli/dist/cli.cjs scan . --sarif --output results.sarif
```

## Use in an Existing Project

After the CLI package is published to npm, run this from the root of your Git repository to install the pre-commit hook:

```bash
npx --yes @secretshield/cli install-hook
```

To scan the repository manually, run `npx --yes @secretshield/cli scan .` from its root.

## Supported Rules (18 built-in)

| Rule | Category | Severity |
| :--- | :--- | :--- |
| AWS Access Key ID | cloud | Critical |
| AWS Secret Access Key | cloud | Critical |
| GitHub PAT (Classic) | vcs | Critical |
| GitHub Fine-Grained Token | vcs | Critical |
| GitHub OAuth Token | vcs | High |
| Stripe Live Secret Key | payment | Critical |
| OpenAI API Key | ai | Critical |
| Anthropic Claude Key | ai | Critical |
| Google Cloud API Key | cloud | High |
| Slack Bot Token | communication | High |
| Slack Incoming Webhook | communication | Medium |
| RSA / EC / SSH Private Key | crypto | Critical |
| JSON Web Token (JWT) | auth | Medium |
| Database Connection URL | database | Critical |
| Discord Bot Token | communication | High |
| Twilio API Key | communication | High |
| SendGrid API Key | communication | High |
| Generic High-Entropy Secret | generic | Medium |

## False Positive Reduction

- Inline suppression: add `// shield:ignore` to skip a line
- `.shieldignore` file for paths to exclude
- Automatic penalties for test files, mock fixtures, and documentation
- Entropy threshold per rule — rejects trivially short or repeated strings

## Security Model

- Raw secrets are **never stored anywhere** — only `sha256(ruleId + ":" + secret)` hashes and `sk_live_****5XYZ` masked versions
- Pre-commit hook blocks commits, not just reports
- Live key verification is **opt-in only** and only intended for keys the developer owns

## License

MIT
