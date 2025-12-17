import crypto from "crypto";
import Airtable from "airtable";
import { IntegrationProvider, OAuthState } from "./integrationsService.js";

// ============================================================================
// TypeScript Interfaces
// ============================================================================

export interface OAuthConfig {
  provider: IntegrationProvider;
  clientId: string;
  clientSecret: string;
  authorizationUrl: string;
  tokenUrl: string;
  scopes: string[];
  redirectUri: string;
  usePKCE?: boolean;
  additionalParams?: Record<string, string>;
}

export interface OAuthTokenResponse {
  accessToken: string;
  refreshToken?: string;
  expiresIn: number; // seconds
  tokenType: string;
  scope?: string;
}

export interface OAuthAuthorizationUrl {
  url: string;
  state: string;
  codeVerifier?: string; // for PKCE
}

export interface OAuthProviderConfig {
  provider: IntegrationProvider;
  name: string;
  authorizationUrl: string;
  tokenUrl: string;
  revokeUrl?: string;
  scopes: string[];
  scopeSeparator: string;
  usePKCE: boolean;
  supportsRefresh: boolean;
  additionalAuthParams?: Record<string, string>;
}

// ============================================================================
// OAuth Provider Configurations
// ============================================================================

const OAUTH_PROVIDERS: Record<IntegrationProvider, Partial<OAuthProviderConfig>> = {
  google: {
    provider: 'google',
    name: 'Google',
    authorizationUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    revokeUrl: 'https://oauth2.googleapis.com/revoke',
    scopes: [
      'https://www.googleapis.com/auth/userinfo.email',
      'https://www.googleapis.com/auth/userinfo.profile',
      'https://www.googleapis.com/auth/calendar',
      'https://www.googleapis.com/auth/gmail.readonly'
    ],
    scopeSeparator: ' ',
    usePKCE: false,
    supportsRefresh: true,
    additionalAuthParams: {
      access_type: 'offline',
      prompt: 'consent'
    }
  },
  microsoft: {
    provider: 'microsoft',
    name: 'Microsoft',
    authorizationUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
    tokenUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
    scopes: [
      'openid',
      'profile',
      'email',
      'offline_access',
      'Calendars.ReadWrite',
      'Mail.Read'
    ],
    scopeSeparator: ' ',
    usePKCE: true,
    supportsRefresh: true
  },
  slack: {
    provider: 'slack',
    name: 'Slack',
    authorizationUrl: 'https://slack.com/oauth/v2/authorize',
    tokenUrl: 'https://slack.com/api/oauth.v2.access',
    scopes: [
      'chat:write',
      'channels:read',
      'users:read',
      'files:write'
    ],
    scopeSeparator: ',',
    usePKCE: false,
    supportsRefresh: true
  },
  zoom: {
    provider: 'zoom',
    name: 'Zoom',
    authorizationUrl: 'https://zoom.us/oauth/authorize',
    tokenUrl: 'https://zoom.us/oauth/token',
    scopes: [
      'meeting:write',
      'meeting:read',
      'recording:read'
    ],
    scopeSeparator: ' ',
    usePKCE: false,
    supportsRefresh: true
  },
  salesforce: {
    provider: 'salesforce',
    name: 'Salesforce',
    authorizationUrl: 'https://login.salesforce.com/services/oauth2/authorize',
    tokenUrl: 'https://login.salesforce.com/services/oauth2/token',
    revokeUrl: 'https://login.salesforce.com/services/oauth2/revoke',
    scopes: ['api', 'refresh_token', 'offline_access'],
    scopeSeparator: ' ',
    usePKCE: false,
    supportsRefresh: true
  },
  hubspot: {
    provider: 'hubspot',
    name: 'HubSpot',
    authorizationUrl: 'https://app.hubspot.com/oauth/authorize',
    tokenUrl: 'https://api.hubapi.com/oauth/v1/token',
    scopes: [
      'crm.objects.contacts.read',
      'crm.objects.deals.read',
      'crm.objects.companies.read'
    ],
    scopeSeparator: ' ',
    usePKCE: false,
    supportsRefresh: true
  },
  github: {
    provider: 'github',
    name: 'GitHub',
    authorizationUrl: 'https://github.com/login/oauth/authorize',
    tokenUrl: 'https://github.com/login/oauth/access_token',
    scopes: ['repo', 'read:user', 'read:org'],
    scopeSeparator: ' ',
    usePKCE: false,
    supportsRefresh: false
  },
  zapier: {
    provider: 'zapier',
    name: 'Zapier',
    authorizationUrl: '',
    tokenUrl: '',
    scopes: [],
    scopeSeparator: ' ',
    usePKCE: false,
    supportsRefresh: false
  },
  jira: {
    provider: 'jira',
    name: 'Jira',
    authorizationUrl: 'https://auth.atlassian.com/authorize',
    tokenUrl: 'https://auth.atlassian.com/oauth/token',
    scopes: ['read:jira-work', 'write:jira-work'],
    scopeSeparator: ' ',
    usePKCE: true,
    supportsRefresh: true
  },
  asana: {
    provider: 'asana',
    name: 'Asana',
    authorizationUrl: 'https://app.asana.com/-/oauth_authorize',
    tokenUrl: 'https://app.asana.com/-/oauth_token',
    scopes: ['default'],
    scopeSeparator: ' ',
    usePKCE: false,
    supportsRefresh: true
  },
  trello: {
    provider: 'trello',
    name: 'Trello',
    authorizationUrl: 'https://trello.com/1/authorize',
    tokenUrl: 'https://trello.com/1/OAuthGetAccessToken',
    scopes: ['read', 'write'],
    scopeSeparator: ',',
    usePKCE: false,
    supportsRefresh: false
  },
  notion: {
    provider: 'notion',
    name: 'Notion',
    authorizationUrl: 'https://api.notion.com/v1/oauth/authorize',
    tokenUrl: 'https://api.notion.com/v1/oauth/token',
    scopes: [],
    scopeSeparator: ' ',
    usePKCE: true,
    supportsRefresh: false
  },
  dropbox: {
    provider: 'dropbox',
    name: 'Dropbox',
    authorizationUrl: 'https://www.dropbox.com/oauth2/authorize',
    tokenUrl: 'https://api.dropboxapi.com/oauth2/token',
    revokeUrl: 'https://api.dropboxapi.com/2/auth/token/revoke',
    scopes: [],
    scopeSeparator: ' ',
    usePKCE: true,
    supportsRefresh: true
  },
  box: {
    provider: 'box',
    name: 'Box',
    authorizationUrl: 'https://account.box.com/api/oauth2/authorize',
    tokenUrl: 'https://api.box.com/oauth2/token',
    revokeUrl: 'https://api.box.com/oauth2/revoke',
    scopes: [],
    scopeSeparator: ' ',
    usePKCE: false,
    supportsRefresh: true
  },
  stripe: {
    provider: 'stripe',
    name: 'Stripe',
    authorizationUrl: '',
    tokenUrl: '',
    scopes: [],
    scopeSeparator: ' ',
    usePKCE: false,
    supportsRefresh: false
  },
  quickbooks: {
    provider: 'quickbooks',
    name: 'QuickBooks',
    authorizationUrl: 'https://appcenter.intuit.com/connect/oauth2',
    tokenUrl: 'https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer',
    revokeUrl: 'https://developer.api.intuit.com/v2/oauth2/tokens/revoke',
    scopes: ['com.intuit.quickbooks.accounting'],
    scopeSeparator: ' ',
    usePKCE: false,
    supportsRefresh: true
  },
  mailchimp: {
    provider: 'mailchimp',
    name: 'Mailchimp',
    authorizationUrl: 'https://login.mailchimp.com/oauth2/authorize',
    tokenUrl: 'https://login.mailchimp.com/oauth2/token',
    scopes: [],
    scopeSeparator: ' ',
    usePKCE: false,
    supportsRefresh: false
  },
  sendgrid: {
    provider: 'sendgrid',
    name: 'SendGrid',
    authorizationUrl: '',
    tokenUrl: '',
    scopes: [],
    scopeSeparator: ' ',
    usePKCE: false,
    supportsRefresh: false
  },
  twilio: {
    provider: 'twilio',
    name: 'Twilio',
    authorizationUrl: '',
    tokenUrl: '',
    scopes: [],
    scopeSeparator: ' ',
    usePKCE: false,
    supportsRefresh: false
  },
  calendly: {
    provider: 'calendly',
    name: 'Calendly',
    authorizationUrl: 'https://auth.calendly.com/oauth/authorize',
    tokenUrl: 'https://auth.calendly.com/oauth/token',
    scopes: [],
    scopeSeparator: ' ',
    usePKCE: false,
    supportsRefresh: true
  },
  custom: {
    provider: 'custom',
    name: 'Custom',
    authorizationUrl: '',
    tokenUrl: '',
    scopes: [],
    scopeSeparator: ' ',
    usePKCE: false,
    supportsRefresh: false
  }
};

// ============================================================================
// OAuth Service Implementation
// ============================================================================

class OAuthService {
  private base: Airtable.Base;
  private stateCache: Map<string, OAuthState> = new Map();

  constructor() {
    if (!process.env.AIRTABLE_API_KEY || !process.env.AIRTABLE_BASE_ID) {
      throw new Error("Airtable credentials not configured");
    }
    this.base = new Airtable({ apiKey: process.env.AIRTABLE_API_KEY }).base(
      process.env.AIRTABLE_BASE_ID
    );
  }

  // ============================================================================
  // Authorization Flow
  // ============================================================================

  async generateAuthorizationUrl(params: {
    userId: string;
    provider: IntegrationProvider;
    clientId: string;
    redirectUri: string;
    scopes?: string[];
    metadata?: Record<string, any>;
  }): Promise<OAuthAuthorizationUrl> {
    const providerConfig = OAUTH_PROVIDERS[params.provider];
    if (!providerConfig || !providerConfig.authorizationUrl) {
      throw new Error(`OAuth not supported for provider: ${params.provider}`);
    }

    // Generate secure random state
    const state = this.generateSecureToken(32);

    // Generate PKCE code verifier and challenge if needed
    let codeVerifier: string | undefined;
    let codeChallenge: string | undefined;

    if (providerConfig.usePKCE) {
      codeVerifier = this.generateSecureToken(64);
      codeChallenge = this.generateCodeChallenge(codeVerifier);
    }

    // Store OAuth state
    const stateRecord = await this.createOAuthState({
      userId: params.userId,
      provider: params.provider,
      state,
      codeVerifier,
      redirectUri: params.redirectUri,
      scopes: params.scopes || providerConfig.scopes || [],
      expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(), // 10 minutes
      metadata: params.metadata
    });

    // Build authorization URL
    const scopes = params.scopes || providerConfig.scopes || [];
    const scopeString = scopes.join(providerConfig.scopeSeparator || ' ');

    const authParams = new URLSearchParams({
      client_id: params.clientId,
      redirect_uri: params.redirectUri,
      response_type: 'code',
      state,
      ...(scopeString && { scope: scopeString }),
      ...(codeChallenge && {
        code_challenge: codeChallenge,
        code_challenge_method: 'S256'
      }),
      ...(providerConfig.additionalAuthParams || {})
    });

    const url = `${providerConfig.authorizationUrl}?${authParams.toString()}`;

    return {
      url,
      state,
      codeVerifier
    };
  }

  async exchangeCodeForToken(params: {
    provider: IntegrationProvider;
    code: string;
    state: string;
    clientId: string;
    clientSecret: string;
    redirectUri: string;
  }): Promise<OAuthTokenResponse> {
    // Verify and retrieve OAuth state
    const stateRecord = await this.getOAuthState(params.state);
    if (!stateRecord) {
      throw new Error('Invalid or expired OAuth state');
    }

    if (stateRecord.provider !== params.provider) {
      throw new Error('Provider mismatch');
    }

    const providerConfig = OAUTH_PROVIDERS[params.provider];
    if (!providerConfig || !providerConfig.tokenUrl) {
      throw new Error(`OAuth not supported for provider: ${params.provider}`);
    }

    // Build token request
    const tokenParams: any = {
      grant_type: 'authorization_code',
      code: params.code,
      redirect_uri: params.redirectUri,
      client_id: params.clientId,
      client_secret: params.clientSecret
    };

    // Add PKCE code verifier if applicable
    if (providerConfig.usePKCE && stateRecord.codeVerifier) {
      tokenParams.code_verifier = stateRecord.codeVerifier;
    }

    // Exchange code for token (simulated - in production, call actual API)
    // const response = await fetch(providerConfig.tokenUrl, {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    //   body: new URLSearchParams(tokenParams)
    // });

    // For now, return simulated token response
    const tokenResponse: OAuthTokenResponse = {
      accessToken: `access_token_${this.generateSecureToken(32)}`,
      refreshToken: providerConfig.supportsRefresh ? `refresh_token_${this.generateSecureToken(32)}` : undefined,
      expiresIn: 3600,
      tokenType: 'Bearer',
      scope: stateRecord.scopes.join(' ')
    };

    // Clean up OAuth state
    await this.deleteOAuthState(stateRecord.id);

    return tokenResponse;
  }

  async refreshAccessToken(params: {
    provider: IntegrationProvider;
    refreshToken: string;
    clientId: string;
    clientSecret: string;
  }): Promise<OAuthTokenResponse> {
    const providerConfig = OAUTH_PROVIDERS[params.provider];
    if (!providerConfig || !providerConfig.tokenUrl) {
      throw new Error(`OAuth not supported for provider: ${params.provider}`);
    }

    if (!providerConfig.supportsRefresh) {
      throw new Error(`Provider ${params.provider} does not support token refresh`);
    }

    // Build refresh token request
    const tokenParams = {
      grant_type: 'refresh_token',
      refresh_token: params.refreshToken,
      client_id: params.clientId,
      client_secret: params.clientSecret
    };

    // Refresh token (simulated - in production, call actual API)
    // const response = await fetch(providerConfig.tokenUrl, {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    //   body: new URLSearchParams(tokenParams)
    // });

    // For now, return simulated token response
    const tokenResponse: OAuthTokenResponse = {
      accessToken: `access_token_${this.generateSecureToken(32)}`,
      refreshToken: params.refreshToken, // Some providers return new refresh token
      expiresIn: 3600,
      tokenType: 'Bearer'
    };

    return tokenResponse;
  }

  async revokeToken(params: {
    provider: IntegrationProvider;
    token: string;
    clientId: string;
    clientSecret: string;
  }): Promise<void> {
    const providerConfig = OAUTH_PROVIDERS[params.provider];
    if (!providerConfig || !providerConfig.revokeUrl) {
      throw new Error(`Token revocation not supported for provider: ${params.provider}`);
    }

    // Revoke token (simulated - in production, call actual API)
    // const revokeParams = new URLSearchParams({
    //   token: params.token,
    //   client_id: params.clientId,
    //   client_secret: params.clientSecret
    // });

    // await fetch(providerConfig.revokeUrl, {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    //   body: revokeParams
    // });
  }

  // ============================================================================
  // OAuth State Management
  // ============================================================================

  private async createOAuthState(data: {
    userId: string;
    provider: IntegrationProvider;
    state: string;
    codeVerifier?: string;
    redirectUri: string;
    scopes: string[];
    expiresAt: string;
    metadata?: Record<string, any>;
  }): Promise<OAuthState> {
    const record = await this.base("OAuthStates").create({
      userId: data.userId,
      provider: data.provider,
      state: data.state,
      codeVerifier: data.codeVerifier,
      redirectUri: data.redirectUri,
      scopes: JSON.stringify(data.scopes),
      expiresAt: data.expiresAt,
      metadata: JSON.stringify(data.metadata || {})
    });

    const oauthState = this.mapRecordToOAuthState(record);
    this.stateCache.set(data.state, oauthState);
    return oauthState;
  }

  private async getOAuthState(state: string): Promise<OAuthState | null> {
    // Check cache first
    const cached = this.stateCache.get(state);
    if (cached) {
      // Verify not expired
      if (new Date(cached.expiresAt) > new Date()) {
        return cached;
      }
      this.stateCache.delete(state);
    }

    // Query database
    const records = await this.base("OAuthStates")
      .select({
        filterByFormula: `{state} = '${state}'`,
        maxRecords: 1
      })
      .all();

    if (records.length === 0) {
      return null;
    }

    const oauthState = this.mapRecordToOAuthState(records[0]);

    // Check if expired
    if (new Date(oauthState.expiresAt) <= new Date()) {
      await this.deleteOAuthState(oauthState.id);
      return null;
    }

    this.stateCache.set(state, oauthState);
    return oauthState;
  }

  private async deleteOAuthState(stateId: string): Promise<void> {
    await this.base("OAuthStates").destroy(stateId);
    // Clear from cache
    for (const [key, value] of this.stateCache.entries()) {
      if (value.id === stateId) {
        this.stateCache.delete(key);
        break;
      }
    }
  }

  async cleanupExpiredStates(): Promise<number> {
    const now = new Date().toISOString();
    const records = await this.base("OAuthStates")
      .select({
        filterByFormula: `{expiresAt} < '${now}'`
      })
      .all();

    for (const record of records) {
      await this.base("OAuthStates").destroy(record.id);
    }

    // Clear cache
    this.stateCache.clear();

    return records.length;
  }

  // ============================================================================
  // Provider Configuration
  // ============================================================================

  getProviderConfig(provider: IntegrationProvider): Partial<OAuthProviderConfig> | null {
    return OAUTH_PROVIDERS[provider] || null;
  }

  getAllProviderConfigs(): Partial<OAuthProviderConfig>[] {
    return Object.values(OAUTH_PROVIDERS).filter(p => p.authorizationUrl);
  }

  supportsOAuth(provider: IntegrationProvider): boolean {
    const config = OAUTH_PROVIDERS[provider];
    return !!(config && config.authorizationUrl && config.tokenUrl);
  }

  // ============================================================================
  // Utilities
  // ============================================================================

  private generateSecureToken(length: number): string {
    return crypto.randomBytes(length).toString('base64url');
  }

  private generateCodeChallenge(codeVerifier: string): string {
    return crypto
      .createHash('sha256')
      .update(codeVerifier)
      .digest('base64url');
  }

  private mapRecordToOAuthState(record: any): OAuthState {
    return {
      id: record.id,
      userId: record.fields.userId,
      provider: record.fields.provider,
      state: record.fields.state,
      codeVerifier: record.fields.codeVerifier,
      redirectUri: record.fields.redirectUri,
      scopes: record.fields.scopes ? JSON.parse(record.fields.scopes) : [],
      expiresAt: record.fields.expiresAt,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {}
    };
  }
}

export const oauthService = new OAuthService();
