import type { Finding } from '@secretshield/detectors';
import type { RemediationPlan } from './types.js';

export function generateRemediationPlan(finding: Finding): RemediationPlan {
  const envVarName = suggestEnvVarName(finding);

  let summary = `Credential exposed in \`${finding.filePath}\` at line ${finding.lineNumber}.`;
  let immediateAction = 'Deactivate or rotate this credential immediately to prevent unauthorized access.';
  let rotationSteps: string[] = [];

  switch (finding.ruleId) {
    case 'aws-access-key-id':
    case 'aws-secret-access-key':
      summary = 'AWS IAM credential exposed in source code.';
      immediateAction = 'Deactivate the key in the AWS IAM Console and review CloudTrail logs for unusual activity.';
      rotationSteps = [
        'Open the AWS IAM Console > Users > Security Credentials.',
        'Create a new Access Key and store it in your AWS Secrets Manager or secure `.env` file.',
        'Update your production applications to use the new credentials.',
        'Deactivate the old key, verify everything works, then permanently delete it.',
        'Review AWS CloudTrail event history for any unauthorized API calls.'
      ];
      break;

    case 'stripe-secret-key':
      summary = 'Stripe Live Secret Key exposed in source code.';
      immediateAction = 'Roll the API key in the Stripe Dashboard immediately to stop fraudulent charges.';
      rotationSteps = [
        'Navigate to Stripe Dashboard > Developers > API Keys.',
        'Click "Roll key" next to the compromised key.',
        'Choose an expiration window for the old key (e.g., 12 hours) while updating your backend.',
        'Store the new key in your server environment variables (`STRIPE_SECRET_KEY`).'
      ];
      break;

    case 'github-pat-classic':
    case 'github-fine-grained-pat':
    case 'github-oauth-token':
      summary = 'GitHub Personal Access / OAuth Token exposed.';
      immediateAction = 'Revoke the token in GitHub Developer Settings immediately.';
      rotationSteps = [
        'Go to GitHub.com > Settings > Developer Settings > Personal Access Tokens.',
        'Locate the matching token and click "Delete" or "Revoke".',
        'Generate a new token with the minimum required scopes and set an expiration date.',
        'Store the new token in GitHub Actions Secrets or secure environment variables.'
      ];
      break;

    case 'openai-api-key':
    case 'anthropic-api-key':
      summary = 'AI Provider API Key exposed in source code.';
      immediateAction = 'Revoke the key immediately in your AI provider dashboard to prevent credit exhaustion.';
      rotationSteps = [
        'Open the provider developer dashboard (platform.openai.com or console.anthropic.com).',
        'Revoke/Delete the exposed secret key.',
        'Generate a replacement key and set usage rate limits or budgets.',
        'Save the key into `.env` (never commit `.env` to Git).'
      ];
      break;

    case 'database-connection-url':
      summary = 'Database connection string with plain password exposed.';
      immediateAction = 'Reset database user password and restrict network access / IP whitelisting.';
      rotationSteps = [
        'Change the user password in your database management console (Postgres, Mongo, etc.).',
        'Update connection string in your deployment environment variables.',
        'Ensure the database is not exposed publicly on 0.0.0.0 without IP restrictions.'
      ];
      break;

    case 'private-key-header':
      summary = 'Unencrypted cryptographic private key exposed.';
      immediateAction = 'Assume the key is fully compromised and revoke all matching public keys.';
      rotationSteps = [
        'Remove the public key from `authorized_keys`, server SSH agents, or certificate authorities.',
        'Generate a new SSH or RSA/EC key pair: `ssh-keygen -t ed25519 -C "admin@company.com"`.',
        'Distribute only the new `.pub` public key.'
      ];
      break;

    default:
      rotationSteps = [
        `Locate credential in the ${finding.ruleName} management portal.`,
        'Revoke the current key and generate a fresh replacement.',
        `Move the value to an environment variable (\`${envVarName}\`).`,
        'Verify that `.env` is listed in `.gitignore`.'
      ];
  }

  const gitPurgeCommand = `git filter-repo --invert-paths --path "${finding.filePath}"`;

  return {
    finding,
    summary,
    immediateAction,
    rotationSteps,
    revokeUrl: finding.remediation.revokeUrl,
    envVarNameSuggested: envVarName,
    gitPurgeCommand
  };
}

export function suggestEnvVarName(finding: Finding): string {
  switch (finding.ruleId) {
    case 'aws-access-key-id':
      return 'AWS_ACCESS_KEY_ID';
    case 'aws-secret-access-key':
      return 'AWS_SECRET_ACCESS_KEY';
    case 'github-pat-classic':
    case 'github-fine-grained-pat':
    case 'github-oauth-token':
      return 'GITHUB_TOKEN';
    case 'stripe-secret-key':
      return 'STRIPE_SECRET_KEY';
    case 'openai-api-key':
      return 'OPENAI_API_KEY';
    case 'anthropic-api-key':
      return 'ANTHROPIC_API_KEY';
    case 'google-api-key':
      return 'GOOGLE_API_KEY';
    case 'slack-bot-token':
      return 'SLACK_BOT_TOKEN';
    case 'slack-webhook':
      return 'SLACK_WEBHOOK_URL';
    case 'database-connection-url':
      return 'DATABASE_URL';
    case 'discord-bot-token':
      return 'DISCORD_BOT_TOKEN';
    case 'twilio-api-key':
      return 'TWILIO_API_KEY';
    case 'sendgrid-api-key':
      return 'SENDGRID_API_KEY';
    default:
      return `${finding.category.toUpperCase()}_SECRET_KEY`;
  }
}
