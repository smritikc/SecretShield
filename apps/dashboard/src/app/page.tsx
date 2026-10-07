'use client';

import React, { useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  Key,
  AlertTriangle,
  ExternalLink,
  Copy,
  Check,
  Terminal,
  FileCode,
  Sparkles,
  Download,
  Info,
  Layers,
  Search,
  CheckCircle,
  HelpCircle,
  Code2
} from 'lucide-react';

interface FindingItem {
  ruleId: string;
  ruleName: string;
  category: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  description: string;
  filePath: string;
  lineNumber: number;
  column: number;
  maskedSecret: string;
  fingerprint: string;
  entropy: number;
  confidence: string;
  confidenceScore: number;
  snippet: string;
  remediationPlan?: {
    summary: string;
    immediateAction: string;
    rotationSteps: string[];
    revokeUrl?: string;
    envVarNameSuggested: string;
    gitPurgeCommand: string;
  };
}

const SAMPLE_CODE_SNIPPETS = {
  aws: `// Example AWS Configuration
import { S3Client } from "@aws-sdk/client-s3";

export const s3 = new S3Client({
  region: "us-east-1",
  credentials: {
    accessKeyId: "AKIAIOSFODNN7EXAMPLE",
    secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"
  }
});`,
  stripe_openai: `// Payment and AI Service
const STRIPE_SECRET = "sk_live_51NzABC12345XYZabcdef987654321";
const OPENAI_API_KEY = "sk-proj-abc1234567890defghijklmnopqrstuvwxyz123456789";

async function chargeCustomer(amount: number) {
  // Processing charge...
}`,
  clean: `// Clean implementation reading from process.env
export const dbConfig = {
  url: process.env.DATABASE_URL,
  secret: process.env.AUTH_SECRET,
  apiKey: process.env.OPENAI_API_KEY,
};`
};

export default function DashboardPage() {
  const [inputCode, setInputCode] = useState(SAMPLE_CODE_SNIPPETS.aws);
  const [isScanning, setIsScanning] = useState(false);
  const [findings, setFindings] = useState<FindingItem[]>([]);
  const [envExample, setEnvExample] = useState<string>('');
  const [selectedFinding, setSelectedFinding] = useState<FindingItem | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [stats, setStats] = useState({ total: 0, critical: 0, high: 0, medium: 0, low: 0 });
  const [hasScanned, setHasScanned] = useState(false);

  const handleScan = async (codeToScan = inputCode) => {
    setIsScanning(true);
    try {
      const res = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: codeToScan, fileName: 'src/config.ts' }),
      });
      const data = await res.json();
      setFindings(data.findings || []);
      setEnvExample(data.envExample || '');
      setStats(data.stats || { total: 0, critical: 0, high: 0, medium: 0, low: 0 });
      setHasScanned(true);
      if (data.findings && data.findings.length > 0) {
        setSelectedFinding(data.findings[0]);
      } else {
        setSelectedFinding(null);
      }
    } catch (err) {
      console.error('Scan failed', err);
    } finally {
      setIsScanning(false);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const loadPreset = (presetKey: keyof typeof SAMPLE_CODE_SNIPPETS) => {
    const code = SAMPLE_CODE_SNIPPETS[presetKey];
    setInputCode(code);
    handleScan(code);
  };

  return (
    <div className="space-y-8">
      {/* Welcome & Security Health Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-gradient-to-br from-white to-slate-50 border border-slate-200/80 rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-center space-x-2 text-teal-700 font-semibold text-xs tracking-wider uppercase mb-2">
            <Sparkles className="w-4 h-4" />
            <span>Developer Protection Hub</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Stop credential leaks before they reach Git.
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
            SecretShield scans your code, staged commits, and GitHub Pull Requests with multi-layer keyword pre-filtering, Shannon entropy analysis, and context scoring.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              onClick={() => handleScan()}
              disabled={isScanning}
              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 active:scale-[0.99] text-white font-medium text-sm transition-all shadow-sm shadow-teal-600/30 disabled:opacity-50 cursor-pointer"
            >
              <Key className="w-4 h-4" />
              <span>{isScanning ? 'Analyzing Code...' : 'Scan Code Snippet'}</span>
            </button>

            <div className="flex items-center bg-slate-100/80 p-1 rounded-xl border border-slate-200 text-xs">
              <span className="px-2 text-slate-500 font-medium">Try Presets:</span>
              <button
                onClick={() => loadPreset('aws')}
                className="px-2.5 py-1 rounded-lg hover:bg-white text-slate-700 font-medium transition-colors"
              >
                AWS Leak
              </button>
              <button
                onClick={() => loadPreset('stripe_openai')}
                className="px-2.5 py-1 rounded-lg hover:bg-white text-slate-700 font-medium transition-colors"
              >
                Stripe & AI
              </button>
              <button
                onClick={() => loadPreset('clean')}
                className="px-2.5 py-1 rounded-lg hover:bg-white text-emerald-700 font-medium transition-colors"
              >
                Clean Code
              </button>
            </div>
          </div>
        </div>

        {/* Status Card */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Detection Status</span>
              {hasScanned && stats.total === 0 ? (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Clean & Protected
                </span>
              ) : hasScanned && stats.total > 0 ? (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-200">
                  {stats.total} Leak{stats.total > 1 ? 's' : ''} Found
                </span>
              ) : (
                <span className="text-xs text-slate-400">Ready to scan</span>
              )}
            </div>

            <div className="mt-4">
              <div className="text-3xl font-extrabold text-slate-900">
                {hasScanned ? (stats.total === 0 ? '100%' : `${Math.max(10, 100 - stats.critical * 40 - stats.high * 20)}%`) : '—'}
              </div>
              <p className="text-xs text-slate-500 mt-1">Repository Health Score</p>
            </div>

            <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-slate-100 text-center">
              <div className="bg-slate-50 p-2 rounded-lg border border-slate-100">
                <div className="text-xs font-bold text-red-600">{stats.critical}</div>
                <div className="text-[10px] text-slate-500">Critical</div>
              </div>
              <div className="bg-slate-50 p-2 rounded-lg border border-slate-100">
                <div className="text-xs font-bold text-orange-600">{stats.high}</div>
                <div className="text-[10px] text-slate-500">High</div>
              </div>
              <div className="bg-slate-50 p-2 rounded-lg border border-slate-100">
                <div className="text-xs font-bold text-amber-600">{stats.medium}</div>
                <div className="text-[10px] text-slate-500">Medium</div>
              </div>
            </div>
          </div>

          <div className="mt-4 text-[11px] text-slate-400 flex items-center space-x-1">
            <Info className="w-3.5 h-3.5 flex-shrink-0" />
            <span>Raw secrets are never saved. Only hashes & masks.</span>
          </div>
        </div>
      </div>

      {/* Interactive Code Editor & Live Findings Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Code Input */}
        <div className="lg:col-span-6 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
            <div className="flex items-center space-x-2">
              <Code2 className="w-4 h-4 text-slate-600" />
              <span className="font-semibold text-sm text-slate-800">Source Code / Config Input</span>
            </div>
            <span className="text-xs text-slate-400">src/config.ts</span>
          </div>

          <div className="flex-1 relative font-mono text-xs">
            <textarea
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
              placeholder="Paste any file content, credentials, or git diff here to scan..."
              rows={14}
              className="w-full h-full min-h-[300px] p-3 rounded-xl bg-slate-900 text-slate-100 font-mono text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-teal-500/50 resize-y"
            />
          </div>

          <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
            <span>Tip: Add <code className="bg-slate-100 px-1 py-0.5 rounded text-teal-700">// shield:ignore</code> to test suppression.</span>
            <button
              onClick={() => handleScan()}
              className="text-teal-600 font-semibold hover:underline"
            >
              Re-scan ↵
            </button>
          </div>
        </div>

        {/* Right Column: Findings & Remediation Guidance */}
        <div className="lg:col-span-6 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
            <div className="flex items-center space-x-2">
              <ShieldAlert className="w-4 h-4 text-teal-600" />
              <span className="font-semibold text-sm text-slate-800">
                Detected Secrets ({findings.length})
              </span>
            </div>
            {hasScanned && (
              <span className="text-xs text-slate-500">
                {findings.length === 0 ? 'No leaks detected' : 'Click a finding to see fix'}
              </span>
            )}
          </div>

          {!hasScanned ? (
            <div className="flex-1 flex flex-col items-center justify-center py-12 text-center text-slate-400">
              <Key className="w-10 h-10 text-slate-300 stroke-1 mb-2" />
              <p className="text-sm font-medium text-slate-600">No scan executed yet</p>
              <p className="text-xs max-w-xs mt-1">Click "Scan Code Snippet" above to run the detection engine.</p>
            </div>
          ) : findings.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-12 text-center text-emerald-600">
              <ShieldCheck className="w-12 h-12 text-emerald-500 stroke-1 mb-2" />
              <p className="text-base font-semibold text-slate-800">All Clear! No Exposed Secrets</p>
              <p className="text-xs text-slate-500 max-w-sm mt-1">
                Your code passed all 18+ high-entropy, AWS, GitHub, Stripe, OpenAI, and Private Key rules.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Finding Selection Tabs */}
              <div className="flex flex-wrap gap-2">
                {findings.map((finding, idx) => (
                  <button
                    key={finding.fingerprint + idx}
                    onClick={() => setSelectedFinding(finding)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border text-left transition-all flex items-center space-x-2 cursor-pointer ${
                      selectedFinding?.fingerprint === finding.fingerprint
                        ? 'bg-teal-50 border-teal-300 text-teal-900 shadow-xs'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${
                      finding.severity === 'critical' ? 'bg-red-500' : finding.severity === 'high' ? 'bg-orange-500' : 'bg-yellow-500'
                    }`} />
                    <span>{finding.ruleName}</span>
                    <span className="text-[10px] text-slate-400">L{finding.lineNumber}</span>
                  </button>
                ))}
              </div>

              {/* Active Finding Humanized Remediation Box */}
              {selectedFinding && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-slate-900 text-sm">{selectedFinding.ruleName}</span>
                        <span className="uppercase text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-100 text-red-800">
                          {selectedFinding.severity}
                        </span>
                        <span className="text-[11px] text-slate-500 font-medium">
                          ({selectedFinding.confidenceScore}% confidence)
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{selectedFinding.description}</p>
                    </div>

                    {selectedFinding.remediationPlan?.revokeUrl && (
                      <a
                        href={selectedFinding.remediationPlan.revokeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center space-x-1 text-xs font-medium text-teal-700 hover:text-teal-800 bg-teal-50 hover:bg-teal-100 px-2.5 py-1 rounded-lg border border-teal-200 transition-colors"
                      >
                        <span>Revoke Key</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  {/* Code Line Snapshot */}
                  <div className="bg-slate-900 text-slate-200 p-2.5 rounded-lg font-mono text-xs overflow-x-auto">
                    <div className="text-[10px] text-slate-400 mb-1">Line {selectedFinding.lineNumber}:</div>
                    <code>{selectedFinding.snippet}</code>
                  </div>

                  {/* Masked Secret & Fingerprint */}
                  <div className="grid grid-cols-2 gap-2 text-xs bg-white p-2.5 rounded-lg border border-slate-200/80">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-semibold">Masked Exposure</span>
                      <span className="font-mono font-medium text-red-600">{selectedFinding.maskedSecret}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-semibold">Entropy / Fingerprint</span>
                      <span className="font-mono text-slate-600 text-[11px]">
                        {selectedFinding.entropy.toFixed(2)} bits | {selectedFinding.fingerprint.slice(0, 8)}...
                      </span>
                    </div>
                  </div>

                  {/* Human Step-by-Step Fix */}
                  {selectedFinding.remediationPlan && (
                    <div className="space-y-1.5 pt-1">
                      <div className="text-xs font-bold text-slate-800 flex items-center space-x-1.5">
                        <CheckCircle className="w-3.5 h-3.5 text-teal-600" />
                        <span>Recommended Rotation Steps:</span>
                      </div>
                      <ol className="list-decimal list-inside text-xs text-slate-600 space-y-1 pl-1">
                        {selectedFinding.remediationPlan.rotationSteps.map((step, idx) => (
                          <li key={idx} className="leading-relaxed">{step}</li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Auto-Generated .env.example Section */}
      {hasScanned && envExample && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <FileCode className="w-5 h-5 text-teal-600" />
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Safe Replacement: Auto-Generated .env.example</h3>
                <p className="text-xs text-slate-500">Safely commit this file to your repository to document required variables without leaking values.</p>
              </div>
            </div>

            <button
              onClick={() => handleCopy(envExample, 'env')}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors cursor-pointer"
            >
              {copiedKey === 'env' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey === 'env' ? 'Copied!' : 'Copy .env.example'}</span>
            </button>
          </div>

          <pre className="bg-slate-900 text-slate-100 p-4 rounded-xl text-xs font-mono overflow-x-auto leading-relaxed">
            {envExample}
          </pre>
        </div>
      )}

      {/* Quick Integration Guide (Pre-commit hook & CLI) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center space-x-2 text-teal-700 font-semibold text-xs tracking-wider uppercase mb-1">
            <Terminal className="w-4 h-4" />
            <span>CLI & Pre-Commit Hook</span>
          </div>
          <h3 className="text-base font-bold text-slate-900">Prevent Commits Locally</h3>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            Install the pre-commit hook with one command to automatically block any staged secret before it gets committed.
          </p>

          <div className="mt-4 bg-slate-900 rounded-xl p-3 text-xs font-mono text-slate-200 flex items-center justify-between">
            <code>npx @secretshield/cli install-hook</code>
            <button
              onClick={() => handleCopy('npx @secretshield/cli install-hook', 'cli-hook')}
              className="text-slate-400 hover:text-white transition-colors"
            >
              {copiedKey === 'cli-hook' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center space-x-2 text-teal-700 font-semibold text-xs tracking-wider uppercase mb-1">
            <Layers className="w-4 h-4" />
            <span>CI & GitHub Security</span>
          </div>
          <h3 className="text-base font-bold text-slate-900">GitHub Actions & SARIF Export</h3>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            Export findings in standard OASIS SARIF v2.1.0 to view findings right inside your GitHub repository's Security tab.
          </p>

          <div className="mt-4 bg-slate-900 rounded-xl p-3 text-xs font-mono text-slate-200 flex items-center justify-between">
            <code>npx @secretshield/cli scan --sarif &gt; results.sarif</code>
            <button
              onClick={() => handleCopy('npx @secretshield/cli scan --sarif > results.sarif', 'sarif-cmd')}
              className="text-slate-400 hover:text-white transition-colors"
            >
              {copiedKey === 'sarif-cmd' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
