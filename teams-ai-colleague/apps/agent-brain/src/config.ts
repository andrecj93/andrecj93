import 'dotenv/config';

/**
 * Centralised, validated configuration. Fail fast and loud if a required value
 * is missing rather than discovering it mid-conversation.
 */
function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${name}. ` +
        `Copy .env.example to .env and fill it in.`,
    );
  }
  return value;
}

function optional(name: string, fallback = ''): string {
  return process.env[name] ?? fallback;
}

export const config = {
  port: Number(optional('PORT', '3978')),
  nodeEnv: optional('NODE_ENV', 'development'),

  bot: {
    appId: required('MICROSOFT_APP_ID'),
    appPassword: required('MICROSOFT_APP_PASSWORD'),
    tenantId: optional('MICROSOFT_APP_TENANT_ID'),
    appType: optional('MICROSOFT_APP_TYPE', 'SingleTenant'),
  },

  foundry: {
    projectEndpoint: required('FOUNDRY_PROJECT_ENDPOINT'),
    agentId: required('FOUNDRY_AGENT_ID'),
  },
} as const;
