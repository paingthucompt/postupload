import { Injectable, NotFoundException, InternalServerErrorException, UnauthorizedException } from '@nestjs/common';
import { Platform } from '@prisma/client';
import { env } from '../config/env';
import { decryptToken } from '@packages/shared/security';
import { PrismaService } from '../prisma/prisma.service';
import { InstagramAccountsDto } from './channels.dto';

const GRAPH = `${env.facebook.graphBase}/${env.facebook.graphVersion}`;

@Injectable()
export class InstagramService {
  constructor(private readonly prisma: PrismaService) {}

  async listBusinessAccounts(dto: InstagramAccountsDto) {
    const account = await this.prisma.connectedAccount.findFirst({
      where: { userId: dto.userId, provider: Platform.FACEBOOK },
    });

    const token = decryptToken(account?.accessToken || null);
    if (!token) {
      throw new UnauthorizedException({ error: 'token_expired', provider: 'instagram', message: 'Facebook token missing or expired' });
    }
    if (account?.expiresAt && account.expiresAt < new Date()) {
      throw new UnauthorizedException({ error: 'token_expired', provider: 'instagram', message: 'Facebook token expired' });
    }

    const pages = await this.fetchPages(token);
    const igPages = await this.fetchIgAccountsForPages(pages);

    const upserts = await Promise.all(
      igPages.map((ig) =>
        this.prisma.channel.upsert({
          where: {
            platform_externalId: {
              platform: Platform.INSTAGRAM,
              externalId: ig.instagramId,
            },
          },
          create: {
            name: ig.username || ig.pageName || 'Instagram',
            externalId: ig.instagramId,
            platform: Platform.INSTAGRAM,
            userId: dto.userId,
            connectedAccountId: account.id,
            pageAccessToken: ig.pageAccessToken,
            metadata: ig,
          },
          update: {
            name: ig.username || ig.pageName || 'Instagram',
            pageAccessToken: ig.pageAccessToken,
            connectedAccountId: account.id,
            metadata: ig,
          },
        }),
      ),
    );

    return upserts.map((item) => ({ id: item.id, name: item.name, externalId: item.externalId }));
  }

  private async fetchPages(userAccessToken: string) {
    const res = await fetch(`${GRAPH}/me/accounts?access_token=${userAccessToken}`);
    const json = await res.json();
    if (!res.ok) {
      throw new InternalServerErrorException(json.error?.message || 'Failed to fetch pages');
    }
    return (json.data || []) as Array<{ id: string; name: string; access_token: string }>;
  }

  private async fetchIgAccountsForPages(pages: Array<{ id: string; name: string; access_token: string }>) {
    const results: Array<{
      pageId: string;
      pageName: string;
      instagramId: string;
      username?: string;
      pageAccessToken: string;
    }> = [];

    for (const page of pages) {
      const res = await fetch(
        `${GRAPH}/${page.id}?fields=instagram_business_account&access_token=${page.access_token}`,
      );
      const json = await res.json();
      if (!res.ok || !json.instagram_business_account) {
        continue;
      }

      const igId = json.instagram_business_account.id;
      const igProfile = await this.fetchIgProfile(igId, page.access_token);

      results.push({
        pageId: page.id,
        pageName: page.name,
        instagramId: igId,
        username: igProfile?.username,
        pageAccessToken: page.access_token,
      });
    }

    return results;
  }

  private async fetchIgProfile(igId: string, accessToken: string) {
    const res = await fetch(`${GRAPH}/${igId}?fields=id,username&access_token=${accessToken}`);
    const json = await res.json();
    if (!res.ok) {
      return null;
    }
    return json as { id: string; username?: string };
  }
}
