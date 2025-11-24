import { PrismaClient, Platform } from '@prisma/client';
import { decryptToken, encryptToken } from '../security';

const GRAPH_BASE = process.env.FACEBOOK_GRAPH_BASE || 'https://graph.facebook.com';
const GRAPH_VERSION = process.env.FACEBOOK_GRAPH_VERSION || 'v19.0';

export class TokenRefreshError extends Error {
  code = 'token_expired';
  constructor(message: string, public readonly provider: string) {
    super(message);
  }
}

export async function refreshTokens(
  platform: Platform,
  connectedAccountId: string,
  prisma: PrismaClient,
): Promise<string> {
  const account = await prisma.connectedAccount.findUnique({
    where: { id: connectedAccountId },
  });
  if (!account) {
    throw new TokenRefreshError('Connected account missing', platform.toLowerCase());
  }

  const actualPlatform = account.provider || platform;
  switch (actualPlatform) {
    case Platform.FACEBOOK:
      return refreshFacebook(account, prisma);
    case Platform.TIKTOK:
      return refreshTikTok(account, prisma);
    case Platform.YOUTUBE:
      return refreshYouTube(account, prisma);
    default:
      throw new TokenRefreshError(`Unsupported provider ${actualPlatform}`, actualPlatform.toLowerCase());
  }
}

async function refreshFacebook(account: any, prisma: PrismaClient) {
  const token = decryptToken(account.accessToken);
  if (!token) throw new TokenRefreshError('Missing Facebook token', 'facebook');

  const params = new URLSearchParams({
    grant_type: 'fb_exchange_token',
    client_id: process.env.FACEBOOK_APP_ID || '',
    client_secret: process.env.FACEBOOK_APP_SECRET || '',
    fb_exchange_token: token,
  });

  const res = await fetch(`${GRAPH_BASE}/${GRAPH_VERSION}/oauth/access_token?${params.toString()}`);
  const json = await res.json();
  if (!res.ok || json.error) {
    throw new TokenRefreshError(json.error?.message || 'Facebook refresh failed', 'facebook');
  }

  const expiresAt = new Date(Date.now() + (json.expires_in || 0) * 1000);
  await prisma.connectedAccount.update({
    where: { id: account.id },
    data: { accessToken: encryptToken(json.access_token), expiresAt },
  });
  return json.access_token as string;
}

async function refreshTikTok(account: any, prisma: PrismaClient) {
  const refreshToken = decryptToken(account.refreshToken);
  if (!refreshToken) throw new TokenRefreshError('TikTok refresh token missing', 'tiktok');

  const res = await fetch(`${process.env.TIKTOK_API_BASE || 'https://open.tiktokapis.com'}/v2/oauth/token/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_key: process.env.TIKTOK_CLIENT_KEY || '',
      client_secret: process.env.TIKTOK_CLIENT_SECRET || '',
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }).toString(),
  });
  const json = await res.json();
  if (!res.ok || json.error) {
    throw new TokenRefreshError(json.error_description || json.message || 'TikTok refresh failed', 'tiktok');
  }

  const expiresAt = new Date(Date.now() + (json.data?.expires_in || 0) * 1000);
  await prisma.connectedAccount.update({
    where: { id: account.id },
    data: {
      accessToken: encryptToken(json.data.access_token),
      refreshToken: json.data.refresh_token ? encryptToken(json.data.refresh_token) : account.refreshToken,
      expiresAt,
    },
  });
  return json.data.access_token as string;
}

async function refreshYouTube(account: any, prisma: PrismaClient) {
  const refreshToken = decryptToken(account.refreshToken);
  if (!refreshToken) throw new TokenRefreshError('YouTube refresh token missing', 'youtube');

  const body = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID || '',
    client_secret: process.env.GOOGLE_CLIENT_SECRET || '',
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
  });

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  const json = await res.json();
  if (!res.ok || json.error) {
    throw new TokenRefreshError(json.error_description || json.error || 'YouTube refresh failed', 'youtube');
  }

  const expiresAt = new Date(Date.now() + (json.expires_in || 0) * 1000);
  await prisma.connectedAccount.update({
    where: { id: account.id },
    data: {
      accessToken: encryptToken(json.access_token),
      refreshToken: json.refresh_token ? encryptToken(json.refresh_token) : account.refreshToken,
      expiresAt,
    },
  });
  return json.access_token as string;
}
