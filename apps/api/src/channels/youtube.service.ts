import { Injectable, InternalServerErrorException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { Platform } from '@prisma/client';
import { encryptToken, decryptToken } from '@packages/shared/security';
import { env } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';
import { YouTubeAuthDto, YouTubeRefreshDto } from './channels.dto';

const TOKEN_URL = 'https://oauth2.googleapis.com/token';

@Injectable()
export class YouTubeService {
  constructor(private readonly prisma: PrismaService) {}

  async exchangeCode(dto: YouTubeAuthDto) {
    const redirectUri = dto.redirectUri || env.google.redirectUri;
    if (!redirectUri) {
      throw new InternalServerErrorException('Google redirect URI not configured');
    }

    const token = await this.fetchToken({
      code: dto.code,
      redirectUri,
      grantType: 'authorization_code',
    });

    const channelInfo = await this.fetchChannel(token.access_token);

    const account = await this.prisma.connectedAccount.upsert({
      where: {
        provider_providerAccountId: {
          provider: Platform.YOUTUBE,
          providerAccountId: channelInfo.id,
        },
      },
      create: {
        provider: Platform.YOUTUBE,
        providerAccountId: channelInfo.id,
        accessToken: encryptToken(token.access_token),
        refreshToken: token.refresh_token ? encryptToken(token.refresh_token) : null,
        expiresAt: new Date(Date.now() + token.expires_in * 1000),
        metadata: channelInfo,
        userId: dto.userId,
      },
      update: {
        accessToken: encryptToken(token.access_token),
        refreshToken: token.refresh_token ? encryptToken(token.refresh_token) : account.refreshToken,
        expiresAt: new Date(Date.now() + token.expires_in * 1000),
        metadata: channelInfo,
      },
    });

    const channel = await this.prisma.channel.upsert({
      where: {
        platform_externalId: {
          platform: Platform.YOUTUBE,
          externalId: channelInfo.id,
        },
      },
      create: {
        name: channelInfo.title,
        externalId: channelInfo.id,
        platform: Platform.YOUTUBE,
        userId: dto.userId,
        connectedAccountId: account.id,
        metadata: channelInfo,
      },
      update: {
        name: channelInfo.title,
        connectedAccountId: account.id,
        metadata: channelInfo,
      },
    });

    return { accountId: account.id, channelId: channel.id, accessToken: token.access_token };
  }

  async refresh(dto: YouTubeRefreshDto) {
    const account = await this.prisma.connectedAccount.findFirst({
      where: { userId: dto.userId, provider: Platform.YOUTUBE },
    });

    const refresh = decryptToken(account?.refreshToken || null);
    if (!refresh) {
      throw new UnauthorizedException({ error: 'token_expired', provider: 'youtube', message: 'No YouTube refresh token found' });
    }
    if (account?.expiresAt && account.expiresAt < new Date()) {
      throw new UnauthorizedException({ error: 'token_expired', provider: 'youtube', message: 'YouTube token expired' });
    }

    const token = await this.fetchToken({ grantType: 'refresh_token', refreshToken: refresh });

    const updated = await this.prisma.connectedAccount.update({
      where: { id: account.id },
      data: {
        accessToken: encryptToken(token.access_token),
        refreshToken: token.refresh_token ? encryptToken(token.refresh_token) : account.refreshToken,
        expiresAt: new Date(Date.now() + token.expires_in * 1000),
      },
    });

    return { accountId: updated.id, accessToken: updated.accessToken, expiresAt: updated.expiresAt };
  }

  private async fetchToken(params: {
    code?: string;
    redirectUri?: string;
    grantType: 'authorization_code' | 'refresh_token';
    refreshToken?: string;
  }) {
    const body = new URLSearchParams({
      client_id: env.google.clientId,
      client_secret: env.google.clientSecret,
      grant_type: params.grantType,
    });
    if (params.grantType === 'authorization_code' && params.code && params.redirectUri) {
      body.set('code', params.code);
      body.set('redirect_uri', params.redirectUri);
    }
    if (params.grantType === 'refresh_token' && params.refreshToken) {
      body.set('refresh_token', params.refreshToken);
    }

    const res = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
    const json = await res.json();
    if (!res.ok || json.error) {
      throw new InternalServerErrorException(json.error_description || json.error || 'Google token error');
    }
    return json as {
      access_token: string;
      expires_in: number;
      refresh_token?: string;
      scope?: string;
      token_type?: string;
    };
  }

  private async fetchChannel(accessToken: string) {
    const res = await fetch(
      `${env.google.apiBase}/youtube/v3/channels?part=id,snippet&mine=true`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    );
    const json = await res.json();
    if (!res.ok || !json.items?.length) {
      throw new InternalServerErrorException(json.error?.message || 'Failed to fetch YouTube channel');
    }
    const channel = json.items[0];
    return {
      id: channel.id as string,
      title: channel.snippet?.title as string,
      description: channel.snippet?.description as string,
      thumbnails: channel.snippet?.thumbnails,
    };
  }
}
