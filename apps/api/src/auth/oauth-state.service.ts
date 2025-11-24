import { Injectable, InternalServerErrorException } from '@nestjs/common';
import crypto from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { env } from '../config/env';

@Injectable()
export class OAuthStateService {
  constructor(private readonly prisma: PrismaService) {
    if (!env.security.oauthStateSecret) {
      throw new InternalServerErrorException('OAUTH_STATE_SECRET must be configured');
    }
  }

  async createState(provider: string, userId?: string) {
    const raw = crypto.randomBytes(32).toString('hex');
    const signature = crypto.createHmac('sha256', env.security.oauthStateSecret).update(raw).digest('hex');
    const token = `${raw}.${signature}`;
    return this.prisma.oAuthState.create({
      data: {
        state: token,
        provider,
        userId,
      },
    });
  }

  async validateAndConsumeState(state: string, provider: string) {
    const [raw, signature] = state.split('.');
    if (!raw || !signature) {
      return null;
    }
    const expected = crypto.createHmac('sha256', env.security.oauthStateSecret).update(raw).digest('hex');
    if (expected !== signature) {
      return null;
    }
    const existing = await this.prisma.oAuthState.findUnique({ where: { state } });
    if (!existing || existing.provider !== provider) {
      return null;
    }
    await this.prisma.oAuthState.delete({ where: { state } });
    return existing;
  }
}
