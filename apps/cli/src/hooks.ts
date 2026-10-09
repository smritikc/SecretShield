import fs from 'node:fs';
import path from 'node:path';
import chalk from 'chalk';

function shellQuote(value: string): string {
  return `'${value.replace(/'/g, "'\\''")}'`;
}

export function installPreCommitHook(): void {
  const gitDir = path.resolve(process.cwd(), '.git');
  if (!fs.existsSync(gitDir)) {
    console.error(chalk.red('❌ Error: No .git directory found. Please run this command from the root of a Git repository.'));
    process.exit(1);
  }

  const hooksDir = path.join(gitDir, 'hooks');
  if (!fs.existsSync(hooksDir)) {
    fs.mkdirSync(hooksDir, { recursive: true });
  }

  const hookPath = path.join(hooksDir, 'pre-commit');
  const installedCliPath = path.join(hooksDir, 'secretshield-cli.cjs');
  const cliPath = process.argv[1];
  if (!cliPath) {
    console.error(chalk.red('❌ Error: Could not resolve the SecretShield CLI path.'));
    process.exit(1);
  }
  fs.copyFileSync(path.resolve(cliPath), installedCliPath);

  const hookScript = `#!/usr/bin/env sh
# SecretShield pre-commit hook
# Prevents accidental commits containing credentials and tokens

echo "🛡️  SecretShield: Scanning staged files for secrets..."
node ${shellQuote(installedCliPath)} scan --staged

if [ $? -ne 0 ]; then
  echo ""
  echo "❌ Commit rejected: SecretShield detected potential secrets in your staged files."
  echo "💡 To fix, revoke/replace the secrets, or use '# shield:ignore' if this is a verified false positive."
  exit 1
fi

exit 0
`;

  fs.writeFileSync(hookPath, hookScript, { encoding: 'utf-8', mode: 0o755 });

  console.log(chalk.green.bold('✅ SecretShield pre-commit hook installed successfully!'));
  console.log(chalk.gray(`   Hook file: ${hookPath}`));
  console.log(chalk.cyan('   All future git commits will be automatically scanned before being committed.'));
}
