# SecretShield 🛡️

> High-performance, multi-layer secret & credential leak scanner for codebases, Git pre-commit hooks, CI/CD pipelines, and PR bots.

[![CI](https://github.com/smritikc/SecretShield/actions/workflows/ci.yml/badge.svg)](https://github.com/smritikc/SecretShield/actions)
[![npm version](https://img.shields.io/npm/v/@smriti111kc/secretshield.svg?color=cb3837)](https://www.npmjs.com/package/@smriti111kc/secretshield)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)

---

## ⚡ Quick Start: Use in Any Project (Zero Setup)

You don't need to clone or install SecretShield. Run it directly in the root of **any Git repository** using `npx`:

### Run an Instant Scan
```bash
npx @smriti111kc/secretshield scan .
```

### Install Git Pre-Commit Hook (Permanent Protection)
```bash
npx @smriti111kc/secretshield install-hook
```
*Installs a fast, offline hook into your repository's `.git/hooks/pre-commit`. Future commits containing leaked secrets will be blocked automatically before they leave your computer.*

---

## 🔍 How SecretShield Works

SecretShield evaluates files across a 5-layer detection pipeline designed for sub-100ms scans and ultra-low false positive rates:

1. **Keyword Prefilter** — Skips regex execution for rules whose required prefix or keywords are absent.
2. **Regex Engine** — 18+ high-accuracy rules targeting AWS, GitHub, Stripe, OpenAI, Anthropic, Google Cloud, Slack, database connection strings, private keys, and more.
3. **Shannon Entropy Analysis** — Filters out low-entropy mock strings (e.g. `"12345678"`, `"aaaaabbbbb"`).
4. **Context Confidence Scoring** — Boosts confidence for sensitive variable names (e.g. `api_key`, `secret`, `token`); penalizes documentation, tests, and mock directories.
5. **Deduplication & Fingerprinting** — Computes deterministic SHA-256 fingerprints to eliminate duplicate findings.

> [!IMPORTANT]
> **Zero Plaintext Storage**: Raw secrets are **never** logged, persisted, or displayed. The scanner only outputs masked redactions (e.g. `AKIA****MPLE`) and cryptographic hashes.

---

## 🛠️ CLI Features

| Command | Description |
| :--- | :--- |
| `npx @smriti111kc/secretshield scan .` | Scans the specified directory or file |
| `npx @smriti111kc/secretshield scan --staged` | Scans only staged Git files (used by the pre-commit hook) |
| `npx @smriti111kc/secretshield install-hook` | Installs `.git/hooks/pre-commit` |
| `npx @smriti111kc/secretshield env .` | Automatically detects exposed keys and creates a clean `.env.example` |
| `npx @smriti111kc/secretshield rules` | Displays all built-in rules and severity levels |
| `npx @smriti111kc/secretshield scan . --sarif --output results.sarif` | Generates OASIS SARIF v2.1.0 for GitHub Code Scanning |

---

## 📋 Supported Detection Rules (18 Built-in)

| Rule | Category | Severity |
| :--- | :--- | :--- |
| AWS Access Key ID | Cloud | Critical |
| AWS Secret Access Key | Cloud | Critical |
| GitHub Personal Access Token (Classic) | VCS | Critical |
| GitHub Fine-Grained Token | VCS | Critical |
| GitHub OAuth Token | VCS | High |
| Stripe Live Secret Key | Payment | Critical |
| OpenAI API Key | AI | Critical |
| Anthropic Claude API Key | AI | Critical |
| Google Cloud API Key | Cloud | High |
| Slack Bot Token | Communication | High |
| Slack Incoming Webhook | Communication | Medium |
| RSA / EC / OpenSSH Private Key | Cryptography | Critical |
| JSON Web Token (JWT) | Auth | Medium |
| Database Connection URL (Postgres, MySQL, Mongo) | Database | Critical |
| Discord Bot Token | Communication | High |
| Twilio API Key | Communication | High |
| SendGrid API Key | Communication | High |
| Generic High-Entropy Secret | Generic | Medium |

---

## 🛡️ False Positive Suppression

- **Inline suppression**: Add `// shield:ignore` or `# shield:ignore` on the line to bypass detection.
- **Ignore file**: Create a `.shieldignore` file at your project root:
  ```text
  tests/fixtures/**
  *.test.ts
  *.mock.json
  ```

---

## 🏗️ Repository Architecture

SecretShield is built as a modular monorepo:

```text
SecretShield/
├── apps/
│   ├── cli/           # CLI tool published to npm (@smriti111kc/secretshield)
│   ├── dashboard/     # Live Next.js scanner playground & findings UI
│   └── github-bot/    # Fastify GitHub App webhook bot for PR scanning
├── packages/
│   ├── detectors/     # Multi-layer regex, entropy & context scoring engine
│   ├── remediation/   # Fix guidance & .env.example generator
│   ├── db/            # Prisma schema & SQLite / Postgres database client
│   └── config/        # Shared TypeScript & build configs
└── test-corpus/       # Precision and recall testing fixtures
```

---

## 💻 Local Development

If you want to contribute to the SecretShield monorepo:

```bash
# Clone the repository
git clone https://github.com/smritikc/SecretShield.git
cd SecretShield

# Install dependencies (Node 22+ required)
pnpm install

# Build all packages and applications
pnpm build

# Run the CLI locally
pnpm --filter @smriti111kc/secretshield build
node apps/cli/dist/cli.js scan .
```

---

## 📄 License

Distributed under the [MIT](LICENSE) License. © [Smriti KC](https://github.com/smritikc)
