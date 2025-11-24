import { Injectable, InternalServerErrorException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { Platform } from '@prisma/client';
import { env } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';
import { TikTokAuthDto, TikTokRefreshDto } from './channels.dto';
import { encryptToken, decryptToken } from '@packages/shared/security';

@Injectable()
export class TikTokService {
  constructor(private readonly prisma: PrismaService) {}

  async exchangeCode(dto: TikTokAuthDto) {
    const redirectUri = dto.redirectUri || env.tiktok.redirectUri;
    if (!redirectUri) {
      throw new InternalServerErrorException('TikTok redirect URI not configured');
    }

    const token = await this.exchange(dto.code, redirectUri);
    const account = await this.prisma.connectedAccount.upsert({
      where: {
        provider_providerAccountId: {
          provider: Platform.TIKTOK,
          providerAccountId: token.open_id,
        },
      },
      create: {
        provider: Platform.TIKTOK,
        providerAccountId: token.open_id,
        accessToken: encryptToken(token.access_token),
        refreshToken: encryptToken(token.refresh_token),
        expiresAt: new Date(Date.now() + token.expires_in * 1000),
        metadata: token.scope?.split(',') || [],
        userId: dto.userId,
      },
      update: {
        accessToken: encryptToken(token.access_token),
        refreshToken: encryptToken(token.refresh_token),
        expiresAt: new Date(Date.now() + token.expires_in * 1000),
        metadata: token.scope?.split(',') || [],
      },
    });

    const channel = await this.prisma.channel.upsert({
      where: {
        platform_externalId: {
          platform: Platform.TIKTOK,
          externalId: token.open_id,
        },
      },
      create: {
        name: token.open_id,
        externalId: token.open_id,
        platform: Platform.TIKTOK,
        userId: dto.userId,
        connectedAccountId: account.id,
        metadata: { openId: token.open_id },
      },
      update: {
        connectedAccountId: account.id,
      },
    });

    return {
      accountId: account.id,
      channelId: channel.id,
      accessToken: account.accessToken,
    };
  }

  async refresh(dto: TikTokRefreshDto) {
    const account = await this.prisma.connectedAccount.findFirst({
      where: { userId: dto.userId, provider: Platform.TIKTOK },
    });

    const refresh = decryptToken(account?.refreshToken || null);
    if (!refresh) {
      throw new UnauthorizedException({ error: 'token_expired', provider: 'tiktok', message: 'No TikTok refresh token found' });
    }
    if (account?.expiresAt && account.expiresAt < new Date()) {
      throw new UnauthorizedException({ error: 'token_expired', provider: 'tiktok', message: 'TikTok token expired' });
    }

    const refreshed = await this.refreshToken(refresh);
    const updated = await this.prisma.connectedAccount.update({
      where: { id: account.id },
      data: {
        accessToken: encryptToken(refreshed.access_token),
        refreshToken: refreshed.refresh_token ? encryptToken(refreshed.refresh_token) : account.refreshToken,
        expiresAt: new Date(Date.now() + refreshed.expires_in * 1000),
      },
    });

    return { accountId: updated.id, accessToken: updated.accessToken, expiresAt: updated.expiresAt };
  }

  private async exchange(code: string, redirectUri: string) {
    const res = await fetch(`${env.tiktok.apiBase}/v2/oauth/token/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_key: env.tiktok.clientKey,
        client_secret: env.tiktok.clientSecret,
        code,
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
      }).toString(),
    });
    const json = await res.json();
    if (!res.ok || json.error) {
      throw new InternalServerErrorException(json.error_description || json.message || 'TikTok auth failed');
    }
    return json.data as {
      access_token: string;
      expires_in: number;
      refresh_token: string;
      refresh_expires_in: number;
      open_id: string;
      scope?: string;
    };
  }

  private async refreshToken(refreshToken: string) {
    const res = await fetch(`${env.tiktok.apiBase}/v2/oauth/token/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_key: env.tiktok.clientKey,
        client_secret: env.tiktok.clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }).toString(),
    });
    const json = await res.json();
    if (!res.ok || json.error) {
      throw new InternalServerErrorException(json.error_description || json.message || 'TikTok refresh failed');
    }
    return json.data as {
      access_token: string;
      expires_in: number;
      refresh_token?: string;
      refresh_expires_in?: number;
      open_id: string;
    };
  }
}
