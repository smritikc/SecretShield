# SecretShield CLI

Install the pre-commit hook from the root of your Git repository:

```bash
npx --yes @secretshield/cli install-hook
```

The hook scans staged files before each commit and blocks commits when it finds a high-severity secret.

To scan manually:

```bash
npx --yes @secretshield/cli scan .
```

The npm package must be published before these commands are available from the registry.
