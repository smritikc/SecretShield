import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import fg from 'fast-glob';
import { DetectorEngine, type Finding, type ScanOptions, type ScanResult } from '@secretshield/detectors';

const DEFAULT_IGNORES = [
  '**/node_modules/**',
  '**/.git/**',
  '**/.next/**',
  '**/dist/**',
  '**/build/**',
  '**/coverage/**',
  '**/*.png',
  '**/*.jpg',
  '**/*.jpeg',
  '**/*.gif',
  '**/*.ico',
  '**/*.pdf',
  '**/*.zip',
  '**/*.tar',
  '**/*.gz',
  '**/*.mp4',
  '**/*.webp',
  '**/package-lock.json',
  '**/pnpm-lock.yaml',
  '**/yarn.lock'
];

export class ScannerService {
  private engine: DetectorEngine;

  constructor() {
    this.engine = new DetectorEngine();
  }

  /**
   * Scans a target directory or specific file path
   */
  public async scanPath(targetPath: string, options?: ScanOptions): Promise<ScanResult> {
    const absoluteTarget = path.resolve(process.cwd(), targetPath);

    if (!fs.existsSync(absoluteTarget)) {
      throw new Error(`Target path does not exist: ${targetPath}`);
    }

    const stat = fs.statSync(absoluteTarget);
    const filesToScan: { path: string; content: string }[] = [];

    if (stat.isFile()) {
      const content = fs.readFileSync(absoluteTarget, 'utf-8');
      filesToScan.push({ path: targetPath, content });
    } else {
      const customIgnore = this.loadShieldIgnore(absoluteTarget);
      const ignorePatterns = [...DEFAULT_IGNORES, ...customIgnore];

      const entries = await fg(['**/*'], {
        cwd: absoluteTarget,
        dot: true,
        ignore: ignorePatterns,
        onlyFiles: true
      });

      for (const relativePath of entries) {
        const fullPath = path.join(absoluteTarget, relativePath);
        try {
          const fileSize = fs.statSync(fullPath).size;
          // Skip files larger than 1MB by default to keep scanning snappy
          if (fileSize > (options?.maxFileSizeKb ? options.maxFileSizeKb * 1024 : 1024 * 1024)) {
            continue;
          }
          const content = fs.readFileSync(fullPath, 'utf-8');
          filesToScan.push({ path: relativePath, content });
        } catch {
          // Ignore unreadable or binary files
        }
      }
    }

    return this.engine.scanFiles(filesToScan, options);
  }

  /**
   * Scans only git staged files before commit
   */
  public async scanStaged(options?: ScanOptions): Promise<ScanResult> {
    try {
      const output = execSync('git diff --cached --name-only --diff-filter=ACM', {
        encoding: 'utf-8',
        stdio: ['pipe', 'pipe', 'ignore']
      });

      const files = output.split('\n').map((s) => s.trim()).filter(Boolean);
      const filesToScan: { path: string; content: string }[] = [];

      for (const relFile of files) {
        if (DEFAULT_IGNORES.some((pattern) => relFile.includes(pattern.replace(/\*/g, '')))) {
          continue;
        }

        try {
          const content = execSync(`git show :${relFile}`, { encoding: 'utf-8' });
          filesToScan.push({ path: relFile, content });
        } catch {
          // If file was deleted or unreadable
        }
      }

      return this.engine.scanFiles(filesToScan, options);
    } catch {
      throw new Error('Failed to inspect git staged files. Are you in a git repository?');
    }
  }

  private loadShieldIgnore(baseDir: string): string[] {
    const ignorePath = path.join(baseDir, '.shieldignore');
    if (fs.existsSync(ignorePath)) {
      const content = fs.readFileSync(ignorePath, 'utf-8');
      return content
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l && !l.startsWith('#'));
    }
    return [];
  }
}
