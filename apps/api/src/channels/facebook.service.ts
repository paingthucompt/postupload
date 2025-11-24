import { Injectable, InternalServerErrorException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { Platform } from '@prisma/client';
import { encryptToken, decryptToken } from '@packages/shared/security';
import { env } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';
import { FacebookAuthDto, FacebookPagesDto, FacebookRefreshDto } from './channels.dto';

const GRAPH = `${env.facebook.graphBase}/${env.facebook.graphVersion}`;

@Injectable()
export class FacebookService {
  constructor(private readonly prisma: PrismaService) {}

  async exchangeCode(dto: FacebookAuthDto) {
    const redirectUri = dto.redirectUri || env.facebook.redirectUri;
    if (!redirectUri) {
      throw new InternalServerErrorException('Redirect URI is not configured');
    }

    const token = await this.exchangeForUserToken(dto.code, redirectUri);
    const longLived = await this.extendUserToken(token.access_token);
    const profile = await this.fetchMe(longLived.access_token);

    const account = await this.prisma.connectedAccount.upsert({
      where: {
        provider_providerAccountId: {
          provider: Platform.FACEBOOK,
          providerAccountId: profile.id,
        },
      },
      create: {
        provider: Platform.FACEBOOK,
        providerAccountId: profile.id,
        accessToken: encryptToken(longLived.access_token),
        expiresAt: new Date(Date.now() + longLived.expires_in * 1000),
        scope: 'facebook_user',
        metadata: profile,
        userId: dto.userId,
      },
      update: {
        accessToken: encryptToken(longLived.access_token),
        expiresAt: new Date(Date.now() + longLived.expires_in * 1000),
        metadata: profile,
      },
    });

    return {
      accountId: account.id,
      userToken: longLived.access_token,
      expiresAt: account.expiresAt,
    };
  }

  async listPages(dto: FacebookPagesDto) {
    const account = await this.getAccount(dto.userId);
    const token = dto.accessToken || decryptToken(account.accessToken) || undefined;
    if (!token) {
      throw new NotFoundException('No Facebook token found for user');
    }

    const pages = await this.fetchPages(token);

    const upserts = await Promise.all(
      pages.map((page) =>
        this.prisma.channel.upsert({
          where: {
            platform_externalId: {
              platform: Platform.FACEBOOK,
              externalId: page.id,
            },
          },
          create: {
            name: page.name,
            externalId: page.id,
            platform: Platform.FACEBOOK,
            userId: dto.userId,
            connectedAccountId: account.id,
            pageAccessToken: page.access_token,
            metadata: page,
          },
          update: {
            name: page.name,
            pageAccessToken: page.access_token,
            connectedAccountId: account.id,
            metadata: page,
          },
        }),
      ),
    );

    return upserts.map((page) => ({ id: page.id, name: page.name, externalId: page.externalId }));
  }

  async refreshUserToken(dto: FacebookRefreshDto) {
    const account = await this.getAccount(dto.userId);
    const decrypted = decryptToken(account.accessToken);
    if (!decrypted) {
      throw new NotFoundException('No token to refresh');
    }

    const refreshed = await this.extendUserToken(decrypted);

    const updated = await this.prisma.connectedAccount.update({
      where: { id: account.id },
      data: {
        accessToken: encryptToken(refreshed.access_token),
        expiresAt: new Date(Date.now() + refreshed.expires_in * 1000),
      },
    });

    return {
      accountId: updated.id,
      userToken: updated.accessToken,
      expiresAt: updated.expiresAt,
    };
  }

  private async exchangeForUserToken(code: string, redirectUri: string) {
    const params = new URLSearchParams({
      client_id: env.facebook.appId,
      redirect_uri: redirectUri,
      client_secret: env.facebook.appSecret,
      code,
    });
    const res = await fetch(`${GRAPH}/oauth/access_token?${params.toString()}`);
    const json = await res.json();
    if (!res.ok) {
      throw new InternalServerErrorException(json.error?.message || 'Failed to exchange code');
    }
    return json as { access_token: string; token_type: string; expires_in: number };
  }

  private async extendUserToken(shortLivedToken: string) {
    const params = new URLSearchParams({
      grant_type: 'fb_exchange_token',
      client_id: env.facebook.appId,
      client_secret: env.facebook.appSecret,
      fb_exchange_token: shortLivedToken,
    });
    const res = await fetch(`${GRAPH}/oauth/access_token?${params.toString()}`);
    const json = await res.json();
    if (!res.ok) {
      throw new InternalServerErrorException(json.error?.message || 'Failed to extend token');
    }
    return json as { access_token: string; token_type: string; expires_in: number };
  }

  private async fetchMe(accessToken: string) {
    const res = await fetch(`${GRAPH}/me?access_token=${accessToken}`);
    const json = await res.json();
    if (!res.ok) {
      throw new InternalServerErrorException(json.error?.message || 'Failed to fetch profile');
    }
    return json as { id: string; name?: string };
  }

  private async fetchPages(accessToken: string) {
    const res = await fetch(`${GRAPH}/me/accounts?access_token=${accessToken}`);
    const json = await res.json();
    if (!res.ok) {
      throw new InternalServerErrorException(json.error?.message || 'Failed to fetch pages');
    }
    return (json.data || []) as Array<{ id: string; name: string; access_token: string }>;
  }

  private async getAccount(userId: string) {
    const account = await this.prisma.connectedAccount.findFirst({
      where: { userId, provider: Platform.FACEBOOK },
    });
    if (!account) {
      throw new NotFoundException('No Facebook account connected');
    }
    if (account.expiresAt && account.expiresAt < new Date()) {
      throw new UnauthorizedException({ error: 'token_expired', provider: 'facebook', message: 'Facebook token expired' });
    }
    return account;
  }
}
