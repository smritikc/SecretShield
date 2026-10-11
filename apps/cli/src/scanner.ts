import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import fg from 'fast-glob';
import ignore from 'ignore';
import { DetectorEngine, type Finding, type ScanOptions, type ScanResult } from '@secretshield/detectors';

export interface CliScanOptions extends ScanOptions {
  respectGitignore?: boolean;
}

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
  public async scanPath(targetPath: string, options?: CliScanOptions): Promise<ScanResult> {
    const absoluteTarget = path.resolve(process.cwd(), targetPath);

    if (!fs.existsSync(absoluteTarget)) {
      throw new Error(`Target path does not exist: ${targetPath}`);
    }

    const respectGitignore = options?.respectGitignore !== false;
    const gitRoot = this.findGitRoot(absoluteTarget);
    const ig = respectGitignore ? this.buildIgnoreManager(gitRoot, absoluteTarget) : null;

    const stat = fs.statSync(absoluteTarget);
    const filesToScan: { path: string; content: string }[] = [];

    if (stat.isFile()) {
      const relToGit = path.relative(gitRoot, absoluteTarget).replace(/\\/g, '/');
      if (ig && ig.ignores(relToGit)) {
        return this.engine.scanFiles([], options);
      }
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
        const relToGit = path.relative(gitRoot, fullPath).replace(/\\/g, '/');

        if (ig && ig.ignores(relToGit)) {
          continue;
        }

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
  public async scanStaged(options?: CliScanOptions): Promise<ScanResult> {
    try {
      const output = execSync('git diff --cached --name-only --diff-filter=ACM', {
        encoding: 'utf-8',
        stdio: ['pipe', 'pipe', 'ignore']
      });

      const respectGitignore = options?.respectGitignore !== false;
      const gitRoot = this.findGitRoot(process.cwd());
      const ig = respectGitignore ? this.buildIgnoreManager(gitRoot, process.cwd()) : null;

      const files = output.split('\n').map((s) => s.trim()).filter(Boolean);
      const filesToScan: { path: string; content: string }[] = [];

      for (const relFile of files) {
        if (DEFAULT_IGNORES.some((pattern) => relFile.includes(pattern.replace(/\*/g, '')))) {
          continue;
        }

        const normalizedRel = relFile.replace(/\\/g, '/');
        if (ig && ig.ignores(normalizedRel)) {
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

  private findGitRoot(startDir: string): string {
    let curr = path.resolve(startDir);
    while (true) {
      if (fs.existsSync(path.join(curr, '.git'))) {
        return curr;
      }
      const parent = path.dirname(curr);
      if (parent === curr) break;
      curr = parent;
    }
    return path.resolve(startDir);
  }

  private buildIgnoreManager(gitRoot: string, targetDir: string): ReturnType<typeof ignore> {
    const ig = ignore();

    const addFilePatterns = (filePath: string) => {
      try {
        if (!fs.existsSync(filePath)) return;
        const fileDir = path.dirname(filePath);
        const relPrefix = path.relative(gitRoot, fileDir).replace(/\\/g, '/');
        const content = fs.readFileSync(filePath, 'utf-8');

        for (let line of content.split(/\r?\n/)) {
          line = line.trim();
          if (!line || line.startsWith('#')) continue;
          if (relPrefix && relPrefix !== '.' && !relPrefix.startsWith('..')) {
            const isNegated = line.startsWith('!');
            const clean = isNegated ? line.slice(1) : line;
            const prefixed = `${relPrefix.replace(/\/$/, '')}/${clean.replace(/^\//, '')}`;
            ig.add(isNegated ? `!${prefixed}` : prefixed);
          } else {
            ig.add(line);
          }
        }
      } catch {
        // Ignore unreadable files
      }
    };

    // 1. Root .gitignore and .shieldignore
    addFilePatterns(path.join(gitRoot, '.gitignore'));
    addFilePatterns(path.join(gitRoot, '.shieldignore'));

    // 2. Working directory .gitignore and .shieldignore if different
    const cwd = process.cwd();
    if (path.resolve(cwd) !== path.resolve(gitRoot)) {
      addFilePatterns(path.join(cwd, '.gitignore'));
      addFilePatterns(path.join(cwd, '.shieldignore'));
    }

    // 3. Target directory .gitignore and .shieldignore if different
    if (
      path.resolve(targetDir) !== path.resolve(gitRoot) &&
      path.resolve(targetDir) !== path.resolve(cwd)
    ) {
      addFilePatterns(path.join(targetDir, '.gitignore'));
      addFilePatterns(path.join(targetDir, '.shieldignore'));
    }

    // 4. Any nested .gitignore / .shieldignore in subdirectories within targetDir
    try {
      const nestedIgnores = fg.sync(['**/.gitignore', '**/.shieldignore'], {
        cwd: targetDir,
        dot: true,
        ignore: DEFAULT_IGNORES,
        onlyFiles: true
      });
      for (const nested of nestedIgnores) {
        addFilePatterns(path.join(targetDir, nested));
      }
    } catch {
      // Ignore directory traversal errors
    }

    return ig;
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
