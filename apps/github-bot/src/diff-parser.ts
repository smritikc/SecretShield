export interface DiffFile {
  filePath: string;
  addedContent: string;
}

/**
 * Parses unified diff text into file chunks and extracts added lines (+)
 */
export function parseDiff(rawDiff: string): DiffFile[] {
  const files: DiffFile[] = [];
  const lines = rawDiff.split('\n');

  let currentFile: string | null = null;
  let currentAddedLines: string[] = [];

  for (const line of lines) {
    if (line.startsWith('diff --git') || line.startsWith('+++ b/')) {
      if (currentFile && currentAddedLines.length > 0) {
        files.push({
          filePath: currentFile,
          addedContent: currentAddedLines.join('\n')
        });
      }

      if (line.startsWith('+++ b/')) {
        currentFile = line.replace('+++ b/', '').trim();
        currentAddedLines = [];
      } else if (line.startsWith('diff --git')) {
        const parts = line.split(' ');
        if (parts.length >= 4) {
          currentFile = parts[3].replace('b/', '').trim();
          currentAddedLines = [];
        }
      }
    } else if (line.startsWith('+') && !line.startsWith('+++')) {
      // Added line
      currentAddedLines.push(line.slice(1));
    }
  }

  if (currentFile && currentAddedLines.length > 0) {
    files.push({
      filePath: currentFile,
      addedContent: currentAddedLines.join('\n')
    });
  }

  return files;
}
