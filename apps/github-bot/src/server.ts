import Fastify from 'fastify';
import dotenv from 'dotenv';
import { Octokit } from '@octokit/rest';
import { DetectorEngine } from '@secretshield/detectors';
import { prisma } from '@secretshield/db';
import { parseDiff } from './diff-parser.js';
import { formatPrComment } from './pr-comment.js';

dotenv.config();

const fastify = Fastify({ logger: true });
const engine = new DetectorEngine();

const PORT = Number(process.env.PORT || 3001);
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || '';

const octokit = GITHUB_TOKEN ? new Octokit({ auth: GITHUB_TOKEN }) : null;

// Health check endpoint
fastify.get('/health', async () => {
  return { status: 'healthy', service: 'secret-shield-github-bot', timestamp: new Date().toISOString() };
});

// Manual / API scan simulation endpoint (useful for testing without live GitHub App keys)
fastify.post('/api/scan-diff', async (request, reply) => {
  const body = request.body as { diff?: string; repoName?: string; prNumber?: number };
  if (!body.diff) {
    return reply.status(400).send({ error: 'Missing required field: diff' });
  }

  const diffFiles = parseDiff(body.diff);
  const scanFiles = diffFiles.map((df) => ({ path: df.filePath, content: df.addedContent }));
  const scanResult = engine.scanFiles(scanFiles);

  const commentMarkdown = formatPrComment(
    scanResult.findings,
    body.repoName || 'test/sample-repo',
    body.prNumber || 1
  );

  return {
    findings: scanResult.findings,
    stats: scanResult.stats,
    commentMarkdown
  };
});

// GitHub Webhook handler
fastify.post('/api/webhooks', async (request, reply) => {
  const event = request.headers['x-github-event'] as string;
  const payload = request.body as any;

  fastify.log.info(`Received GitHub webhook event: ${event}`);

  if (event === 'pull_request') {
    const action = payload.action;
    if (action === 'opened' || action === 'synchronize' || action === 'reopened') {
      const repoFullName = payload.repository.full_name;
      const prNumber = payload.pull_request.number;
      const commitSha = payload.pull_request.head.sha;
      const branch = payload.pull_request.head.ref;
      const owner = payload.repository.owner.login;
      const repoName = payload.repository.name;

      fastify.log.info(`Scanning PR #${prNumber} on ${repoFullName} (commit: ${commitSha})`);

      try {
        let diffContent = '';

        if (octokit) {
          const diffResponse = await octokit.pulls.get({
            owner,
            repo: repoName,
            pull_number: prNumber,
            mediaType: {
              format: 'diff'
            }
          });
          diffContent = diffResponse.data as unknown as string;
        }

        if (diffContent) {
          const diffFiles = parseDiff(diffContent);
          const scanFiles = diffFiles.map((df) => ({ path: df.filePath, content: df.addedContent }));
          const scanResult = engine.scanFiles(scanFiles);

          // Save to database
          try {
            const repository = await prisma.repository.upsert({
              where: { fullName: repoFullName },
              update: { name: repoName, owner },
              create: { name: repoName, fullName: repoFullName, owner, url: payload.repository.html_url }
            });

            const scan = await prisma.scan.create({
              data: {
                repositoryId: repository.id,
                commitSha,
                branch,
                trigger: 'pr',
                status: 'completed',
                totalFindings: scanResult.findings.length,
                durationMs: scanResult.stats.durationMs
              }
            });

            for (const f of scanResult.findings) {
              await prisma.finding.create({
                data: {
                  scanId: scan.id,
                  repositoryId: repository.id,
                  ruleId: f.ruleId,
                  ruleName: f.ruleName,
                  category: f.category,
                  severity: f.severity,
                  filePath: f.filePath,
                  lineNumber: f.lineNumber,
                  column: f.column,
                  maskedSecret: f.maskedSecret,
                  fingerprint: f.fingerprint,
                  entropy: f.entropy,
                  confidence: f.confidence,
                  confidenceScore: f.confidenceScore,
                  snippet: f.snippet,
                  status: 'OPEN',
                  remediationHint: f.remediation.hint,
                  revokeUrl: f.remediation.revokeUrl,
                  commitSha
                }
              });
            }
          } catch (dbErr) {
            fastify.log.warn(`Could not persist scan to database: ${dbErr}`);
          }

          // Post comment to PR if secrets found
          if (octokit && scanResult.findings.length > 0) {
            const commentBody = formatPrComment(scanResult.findings, repoFullName, prNumber);
            await octokit.issues.createComment({
              owner,
              repo: repoName,
              issue_number: prNumber,
              body: commentBody
            });
            fastify.log.info(`Posted alert comment on PR #${prNumber}`);
          }
        }
      } catch (err: any) {
        fastify.log.error(`Error processing PR #${prNumber}: ${err.message}`);
      }
    }
  }

  return reply.status(200).send({ ok: true });
});

async function start() {
  try {
    await fastify.listen({ port: PORT, host: '0.0.0.0' });
    console.log(`🚀 SecretShield GitHub Bot running on http://localhost:${PORT}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
}

start();
