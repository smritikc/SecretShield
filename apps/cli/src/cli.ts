import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import fs from 'node:fs';
import { BUILTIN_RULES, formatSarif, type Severity } from '@secretshield/detectors';
import { generateEnvExample } from '@secretshield/remediation';
import { ScannerService } from './scanner.js';
import { printBanner, printFinding, printSummary } from './formatter.js';
import { installPreCommitHook } from './hooks.js';

const program = new Command();
const scanner = new ScannerService();
// hjhjhjhj
program
  .name('shield')
  .description('🛡️  SecretShield — High-speed leaked secret & credential scanner')
  .version('0.1.0');

program
  .command('scan [path]')
  .description('Scan a directory or file for leaked secrets')
  .option('--staged', 'Scan only staged git changes')
  .option('--min-severity <severity>', 'Minimum severity to report: critical, high, medium, low', 'low')
  .option('--json', 'Output results as JSON')
  .option('--sarif', 'Output results in OASIS SARIF v2.1.0 format (for GitHub Code Scanning)')
  .option('--output <file>', 'Write output to specified file path')
  .option('--fail-on <severity>', 'Exit with error code 1 if findings meet or exceed severity', 'high')
  .option('--no-gitignore', 'Do not respect .gitignore rules')
  .action(async (targetPath = '.', options) => {
    const isJson = options.json;
    const isSarif = options.sarif;
    const isQuiet = isJson || isSarif;

    if (!isQuiet) {
      printBanner();
    }

    const spinner = !isQuiet ? ora('Scanning repository for exposed secrets...').start() : null;

    try {
      let result;
      if (options.staged) {
        result = await scanner.scanStaged({
          minSeverity: options.minSeverity as Severity,
          respectGitignore: options.gitignore
        });
      } else {
        result = await scanner.scanPath(targetPath, {
          minSeverity: options.minSeverity as Severity,
          respectGitignore: options.gitignore
        });
      }

      if (spinner) {
        spinner.stop();
      }

      if (isSarif) {
        const sarifData = formatSarif(result.findings);
        const sarifString = JSON.stringify(sarifData, null, 2);
        if (options.output) {
          fs.writeFileSync(options.output, sarifString, 'utf-8');
        } else {
          console.log(sarifString);
        }
      } else if (isJson) {
        const jsonString = JSON.stringify(result, null, 2);
        if (options.output) {
          fs.writeFileSync(options.output, jsonString, 'utf-8');
        } else {
          console.log(jsonString);
        }
      } else {
        // Pretty terminal output
        result.findings.forEach((finding, idx) => {
          printFinding(finding, idx, result.findings.length);
        });
        printSummary(result.stats);
      }

      // Handle exit code
      const severityOrder: Record<string, number> = { low: 1, medium: 2, high: 3, critical: 4 };
      const failThreshold = severityOrder[options.failOn?.toLowerCase() || 'high'] || 3;

      const hasBlockingFinding = result.findings.some(
        (f) => severityOrder[f.severity] >= failThreshold
      );

      if (hasBlockingFinding) {
        process.exit(1);
      }
    } catch (err: any) {
      if (spinner) spinner.fail('Scan failed');
      console.error(chalk.red(`\n❌ Error: ${err.message}`));
      process.exit(1);
    }
  });

program
  .command('rules')
  .description('List all supported secret detection rules')
  .action(() => {
    printBanner();
    console.log(chalk.bold(`\n📋 Supported Detection Rules (${BUILTIN_RULES.length} total):\n`));
    for (const rule of BUILTIN_RULES) {
      console.log(`  • ${chalk.cyan(rule.id.padEnd(28))} ${chalk.yellow(rule.category.padEnd(14))} ${chalk.bold.white(rule.name)}`);
      console.log(`    ${chalk.gray(rule.description)}`);
    }
    console.log('');
  });

program
  .command('install-hook')
  .description('Install a git pre-commit hook in the current repository')
  .action(() => {
    installPreCommitHook();
  });

program
  .command('env [path]')
  .description('Scan files and generate a safe .env.example template')
  .option('--output <file>', 'Output template file', '.env.example')
  .action(async (targetPath = '.', options) => {
    printBanner();
    const spinner = ora('Generating sanitized .env.example template...').start();
    try {
      const result = await scanner.scanPath(targetPath, { respectGitignore: false });
      const envResult = generateEnvExample(result.findings);

      fs.writeFileSync(options.output, envResult.envExampleContent, 'utf-8');
      spinner.succeed(`Generated ${options.output} with ${envResult.variablesFound.length} variable templates!`);
      console.log(chalk.gray(`\n${envResult.envExampleContent}`));
    } catch (err: any) {
      spinner.fail('Failed to generate template');
      console.error(chalk.red(err.message));
    }
  });

program.parse(process.argv);
