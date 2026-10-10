# @smriti111kc/secretshield

> 🛡️ High-speed, zero-dependency CLI secret scanner and pre-commit hook runner. Detects leaked credentials, API keys, private keys, and tokens before they hit git history.

[![npm version](https://img.shields.io/npm/v/@smriti111kc/secretshield.svg?color=cb3837)](https://www.npmjs.com/package/@smriti111kc/secretshield)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)

---

## ⚡ Quick Start (No Installation Needed)

You can run SecretShield in any project root using `npx` — **no cloning or installing required**:

### 1. Scan Current Project
```bash
npx @smriti111kc/secretshield scan .
```

### 2. Install Git Pre-Commit Hook (Permanent Protection)
Install the automated pre-commit hook in your repository:
```bash
npx @smriti111kc/secretshield install-hook
```
*Once installed, every `git commit` will automatically scan staged files. If a secret is detected, the commit will be blocked immediately.*

---

## 📦 Installation (Optional)

If you prefer installing it globally or inside your project `devDependencies`:

```bash
# Global installation
npm install -g @smriti111kc/secretshield

# Local project installation
npm install -D @smriti111kc/secretshield
# or
pnpm add -D @smriti111kc/secretshield
```

Once installed, use the short `shield` command:
```bash
shield scan .
shield install-hook
```

---

## 🚀 CLI Commands & Options

### `scan [path]`
Scan a directory or specific file for exposed secrets.

```bash
# Scan whole directory
npx @smriti111kc/secretshield scan .

# Scan only staged Git changes (fast pre-commit check)
npx @smriti111kc/secretshield scan --staged

# Output as JSON
npx @smriti111kc/secretshield scan . --json

# Export OASIS SARIF v2.1.0 for GitHub Code Scanning
npx @smriti111kc/secretshield scan . --sarif --output results.sarif

# Configure failure threshold (critical, high, medium, low)
npx @smriti111kc/secretshield scan . --fail-on high
```

### `install-hook`
Copies a lightweight, self-contained hook into `.git/hooks/pre-commit`.
```bash
npx @smriti111kc/secretshield install-hook
```

### `env [path]`
Scans your repository for leaked keys and generates a clean, sanitized `.env.example` template:
```bash
npx @smriti111kc/secretshield env .
```

### `rules`
Lists all 18+ built-in detection rules and patterns:
```bash
npx @smriti111kc/secretshield rules
```

---

## 🛡️ False Positive Suppression

- **Inline comment**: Add `// shield:ignore` or `# shield:ignore` on any line you wish to ignore.
- **Ignore file**: Create a `.shieldignore` file at your repository root with paths or glob patterns (e.g. `tests/fixtures/**`).

---

## 🔒 Security Guarantee

- **Zero plaintext storage**: SecretShield **never** stores, logs, or prints plaintext secrets. Findings are masked (e.g., `AKIA****MPLE`) and fingerprinted via SHA-256.
- **Offline & Private**: The CLI runs 100% locally on your machine. Your code and secrets never leave your system.

---

## License

MIT © [Smriti KC](https://github.com/smritikc)
