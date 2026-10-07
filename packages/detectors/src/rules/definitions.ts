import type { SecretRule } from '../types.js';

export const BUILTIN_RULES: SecretRule[] = [
  // 1. AWS Access Key ID
  {
    id: 'aws-access-key-id',
    name: 'AWS Access Key ID',
    description: 'Identifies AWS Access Key IDs (AKIA/ASIA prefix)',
    category: 'cloud',
    severity: 'critical',
    regex: /(?:^|[^A-Z0-9])(AKIA[0-9A-Z]{16}|ASIA[0-9A-Z]{16})(?:[^A-Z0-9]|$)/,
    keywords: ['AKIA', 'ASIA'],
    secretGroup: 1,
    entropyThreshold: 3.0,
    remediationHint: 'Rotate the AWS IAM Access Key immediately in the AWS IAM Console and deactivate the exposed key.',
    revokeUrl: 'https://console.aws.amazon.com/iam/home#/security_credentials'
  },

  // 2. AWS Secret Access Key
  {
    id: 'aws-secret-access-key',
    name: 'AWS Secret Access Key',
    description: 'Identifies 40-character AWS Secret Access Keys in variable assignments',
    category: 'cloud',
    severity: 'critical',
    regex: /(?:aws_secret_access_key|aws_secret_key|secret_access_key|aws_key)\s*(?:=|:)\s*['"]?([A-Za-z0-9/+=]{40})['"]?/i,
    keywords: ['aws_secret', 'secret_access_key', 'aws_key'],
    secretGroup: 1,
    entropyThreshold: 4.2,
    remediationHint: 'Revoke and rotate the associated AWS IAM user secret key.',
    revokeUrl: 'https://console.aws.amazon.com/iam/home#/security_credentials'
  },

  // 3. GitHub Personal Access Token (Classic)
  {
    id: 'github-pat-classic',
    name: 'GitHub Personal Access Token (Classic)',
    description: 'Identifies classic GitHub Personal Access Tokens (ghp_ prefix)',
    category: 'vcs',
    severity: 'critical',
    regex: /(?:^|[^a-zA-Z0-9_])(ghp_[a-zA-Z0-9]{36})(?:[^a-zA-Z0-9_]|$)/,
    keywords: ['ghp_'],
    secretGroup: 1,
    entropyThreshold: 3.5,
    remediationHint: 'Revoke the token immediately in GitHub Settings > Developer Settings > Personal Access Tokens.',
    revokeUrl: 'https://github.com/settings/tokens'
  },

  // 4. GitHub Fine-Grained Token
  {
    id: 'github-fine-grained-pat',
    name: 'GitHub Fine-Grained Personal Access Token',
    description: 'Identifies modern fine-grained GitHub tokens (github_pat_ prefix)',
    category: 'vcs',
    severity: 'critical',
    regex: /(?:^|[^a-zA-Z0-9_])(github_pat_[a-zA-Z0-9_]{82})(?:[^a-zA-Z0-9_]|$)/,
    keywords: ['github_pat_'],
    secretGroup: 1,
    entropyThreshold: 3.5,
    remediationHint: 'Revoke this fine-grained token in your GitHub Personal Access Tokens settings.',
    revokeUrl: 'https://github.com/settings/tokens?type=beta'
  },

  // 5. GitHub OAuth Access Token
  {
    id: 'github-oauth-token',
    name: 'GitHub OAuth Access Token',
    description: 'Identifies GitHub OAuth access tokens (gho_ prefix)',
    category: 'vcs',
    severity: 'high',
    regex: /(?:^|[^a-zA-Z0-9_])(gho_[a-zA-Z0-9]{36})(?:[^a-zA-Z0-9_]|$)/,
    keywords: ['gho_'],
    secretGroup: 1,
    remediationHint: 'Revoke the GitHub OAuth application authorization or refresh the token.',
    revokeUrl: 'https://github.com/settings/applications'
  },

  // 6. Stripe Live Secret Key
  {
    id: 'stripe-secret-key',
    name: 'Stripe Live Secret Key',
    description: 'Identifies live Stripe API secret and restricted keys (sk_live_ or rk_live_)',
    category: 'payment',
    severity: 'critical',
    regex: /(?:^|[^a-zA-Z0-9_])((?:sk|rk)_live_[0-9a-zA-Z]{24,99})(?:[^a-zA-Z0-9_]|$)/,
    keywords: ['sk_live_', 'rk_live_'],
    secretGroup: 1,
    entropyThreshold: 3.2,
    remediationHint: 'Roll this API key in the Stripe Dashboard > Developers > API Keys immediately.',
    revokeUrl: 'https://dashboard.stripe.com/apikeys'
  },

  // 7. OpenAI API Key
  {
    id: 'openai-api-key',
    name: 'OpenAI API Key',
    description: 'Identifies OpenAI secret API keys (sk- and sk-proj- prefixes, not Anthropic)',
    category: 'ai',
    severity: 'critical',
    regex: /(?:^|[^a-zA-Z0-9_-])(sk-(?!ant-)(?:proj-)?[a-zA-Z0-9_-]{32,100})(?:[^a-zA-Z0-9_-]|$)/,
    keywords: ['sk-proj-', 'sk-'],
    secretGroup: 1,
    entropyThreshold: 3.8,
    remediationHint: 'Delete and create a replacement secret key in OpenAI API Keys Dashboard.',
    revokeUrl: 'https://platform.openai.com/api-keys'
  },

  // 8. Anthropic API Key
  {
    id: 'anthropic-api-key',
    name: 'Anthropic Claude API Key',
    description: 'Identifies Anthropic Claude API keys (sk-ant-api03- prefix)',
    category: 'ai',
    severity: 'critical',
    regex: /(?:^|[^a-zA-Z0-9_-])(sk-ant-api03-[a-zA-Z0-9_-]{80,110})(?:[^a-zA-Z0-9_-]|$)/,
    keywords: ['sk-ant-api03-'],
    secretGroup: 1,
    entropyThreshold: 3.8,
    remediationHint: 'Revoke and regenerate key in Anthropic Console > Settings > API Keys.',
    revokeUrl: 'https://console.anthropic.com/settings/keys'
  },

  // 9. Google Cloud API Key
  {
    id: 'google-api-key',
    name: 'Google Cloud / Maps / Gemini API Key',
    description: 'Identifies Google API keys (AIza prefix)',
    category: 'cloud',
    severity: 'high',
    regex: /(?:^|[^a-zA-Z0-9_-])(AIza[0-9A-Za-z\-_]{35})(?:[^a-zA-Z0-9_-]|$)/,
    keywords: ['AIza'],
    secretGroup: 1,
    entropyThreshold: 3.5,
    remediationHint: 'Restrict or delete this key in Google Cloud Console > APIs & Services > Credentials.',
    revokeUrl: 'https://console.cloud.google.com/apis/credentials'
  },

  // 10. Slack Bot Token
  {
    id: 'slack-bot-token',
    name: 'Slack Bot Token',
    description: 'Identifies Slack bot user OAuth tokens (xoxb- prefix)',
    category: 'communication',
    severity: 'high',
    regex: /(?:^|[^a-zA-Z0-9_-])(xoxb-[0-9]{10,13}-[0-9]{10,13}-[a-zA-Z0-9]{24})(?:[^a-zA-Z0-9_-]|$)/,
    keywords: ['xoxb-'],
    secretGroup: 1,
    remediationHint: 'Reinstall or revoke the Slack App OAuth token from api.slack.com/apps.',
    revokeUrl: 'https://api.slack.com/apps'
  },

  // 11. Slack Incoming Webhook
  {
    id: 'slack-webhook',
    name: 'Slack Incoming Webhook URL',
    description: 'Identifies webhook URLs that post directly to Slack channels',
    category: 'communication',
    severity: 'medium',
    regex: /(https:\/\/hooks\.slack\.com\/services\/T[0-9A-Z]{8,12}\/B[0-9A-Z]{8,12}\/[0-9a-zA-Z]{24})/,
    keywords: ['https://hooks.slack.com/services/'],
    secretGroup: 1,
    remediationHint: 'Delete this webhook URL in your Slack workspace settings.',
    revokeUrl: 'https://api.slack.com/apps'
  },

  // 12. RSA / Generic Private Key Header
  {
    id: 'private-key-header',
    name: 'Private Key Header',
    description: 'Identifies unencrypted PEM-encoded RSA, EC, DSA, or OpenSSH private keys',
    category: 'crypto',
    severity: 'critical',
    regex: /(-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----)/,
    keywords: ['-----BEGIN', 'PRIVATE KEY-----'],
    secretGroup: 1,
    remediationHint: 'Rotate the compromised private key and update corresponding public keys in authorized_keys or cloud infrastructure.',
    revokeUrl: 'https://docs.github.com/en/authentication/connecting-to-github-with-ssh'
  },

  // 13. JSON Web Token (JWT)
  {
    id: 'jwt-token',
    name: 'JSON Web Token (JWT)',
    description: 'Identifies 3-part base64 encoded JSON Web Tokens',
    category: 'auth',
    severity: 'medium',
    regex: /(?:^|[^a-zA-Z0-9_.-])(eyJ[a-zA-Z0-9_-]{10,}\.eyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,})(?:[^a-zA-Z0-9_.-]|$)/,
    keywords: ['eyJ'],
    secretGroup: 1,
    entropyThreshold: 3.5,
    remediationHint: 'Check if this token contains sensitive claims. Invalidate the signing secret or token session if it has long validity.',
    revokeUrl: 'https://jwt.io'
  },

  // 14. Database Connection String with Credentials
  {
    id: 'database-connection-url',
    name: 'Database Connection String with Password',
    description: 'Identifies Postgres, MySQL, MongoDB, or Redis URLs with embedded passwords',
    category: 'database',
    severity: 'critical',
    regex: /(?:postgres|postgresql|mysql|mongodb|mongodb\+srv|redis):\/\/[^:\s'"]+:([^@\s'"]+)@[a-zA-Z0-9.-]+(?::[0-9]+)?\/[a-zA-Z0-9_.-]*/i,
    keywords: ['postgres://', 'postgresql://', 'mysql://', 'mongodb://', 'mongodb+srv://', 'redis://'],
    secretGroup: 1,
    entropyThreshold: 2.8,
    remediationHint: 'Reset the database user password immediately and move connection strings to secure environment variables.',
    revokeUrl: undefined
  },

  // 15. Discord Bot Token
  {
    id: 'discord-bot-token',
    name: 'Discord Bot Token',
    description: 'Identifies Discord bot tokens',
    category: 'communication',
    severity: 'high',
    regex: /(?:^|[^a-zA-Z0-9_.-])([M-Z][a-zA-Z0-9_-]{23,28}\.[a-zA-Z0-9_-]{6}\.[a-zA-Z0-9_-]{27,38})(?:[^a-zA-Z0-9_.-]|$)/,
    keywords: ['.'],
    secretGroup: 1,
    entropyThreshold: 4.0,
    remediationHint: 'Reset the Discord bot token in the Discord Developer Portal.',
    revokeUrl: 'https://discord.com/developers/applications'
  },

  // 16. Twilio API Key
  {
    id: 'twilio-api-key',
    name: 'Twilio API Key',
    description: 'Identifies Twilio API Keys (SK prefix followed by 32 hex chars)',
    category: 'communication',
    severity: 'high',
    regex: /(?:^|[^a-zA-Z0-9])(SK[0-9a-fA-F]{32})(?:[^a-zA-Z0-9]|$)/,
    keywords: ['SK'],
    secretGroup: 1,
    entropyThreshold: 3.0,
    remediationHint: 'Delete the exposed API key in the Twilio Console.',
    revokeUrl: 'https://console.twilio.com/'
  },

  // 17. SendGrid API Key
  {
    id: 'sendgrid-api-key',
    name: 'SendGrid API Key',
    description: 'Identifies SendGrid API Keys (SG. prefix)',
    category: 'communication',
    severity: 'high',
    regex: /(?:^|[^a-zA-Z0-9_.-])(SG\.[a-zA-Z0-9_-]{22}\.[a-zA-Z0-9_-]{43})(?:[^a-zA-Z0-9_.-]|$)/,
    keywords: ['SG.'],
    secretGroup: 1,
    entropyThreshold: 4.0,
    remediationHint: 'Revoke and recreate the API key in the Twilio SendGrid App settings.',
    revokeUrl: 'https://app.sendgrid.com/settings/api_keys'
  },

  // 18. Generic High-Entropy Secret
  {
    id: 'generic-high-entropy-secret',
    name: 'Generic High-Entropy Secret',
    description: 'Identifies high-entropy strings assigned to sensitive variables (api_key, secret, token)',
    category: 'generic',
    severity: 'medium',
    regex: /(?:api_key|apikey|secret_key|secret|auth_token|access_token|private_key|client_secret)\s*(?:=|:)\s*['"]([A-Za-z0-9+/=_\-.]{20,80})['"]/i,
    keywords: ['api_key', 'apikey', 'secret', 'token', 'client_secret', 'auth_token'],
    secretGroup: 1,
    entropyThreshold: 4.3,
    remediationHint: 'Review this value to determine if it is a real credential and move it to environment variables.',
    revokeUrl: undefined
  }
];
