import { NextResponse } from 'next/server';
import { DetectorEngine } from '@secretshield/detectors';
import { generateRemediationPlan, generateEnvExample } from '@secretshield/remediation';

const engine = new DetectorEngine();

export async function POST(req: Request) {
  try {
    const { content, fileName = 'snippet.ts' } = await req.json();

    if (!content || typeof content !== 'string') {
      return NextResponse.json({ error: 'Content is required' }, { status: 400 });
    }

    const findings = engine.scanContent(content, fileName);
    const envTemplate = generateEnvExample(findings);

    const enrichedFindings = findings.map((f) => ({
      ...f,
      remediationPlan: generateRemediationPlan(f)
    }));

    return NextResponse.json({
      findings: enrichedFindings,
      envExample: envTemplate.envExampleContent,
      stats: {
        total: findings.length,
        critical: findings.filter((f) => f.severity === 'critical').length,
        high: findings.filter((f) => f.severity === 'high').length,
        medium: findings.filter((f) => f.severity === 'medium').length,
        low: findings.filter((f) => f.severity === 'low').length
      }
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Scan failed' }, { status: 500 });
  }
}
