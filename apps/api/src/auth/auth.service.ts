import { Injectable, UnauthorizedException } from '@nestjs/common';
import jwt from 'jsonwebtoken';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto, RegisterDto } from './auth.dto';
import { env } from '../config/env';

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async login(_dto: LoginDto) {
    const user =
      (await this.prisma.user.findUnique({ where: { email: _dto.email } })) ||
      (await this.prisma.user.create({ data: { email: _dto.email } }));
    // NOTE: Password verification skipped for brevity; replace with proper hash check.
    return this.signTokens(user.id);
  }

  async register(_dto: RegisterDto) {
    const user = await this.prisma.user.create({
      data: {
        email: _dto.email,
        name: _dto.name,
      },
    });
    return this.signTokens(user.id);
  }

  async refresh(refreshToken: string) {
    try {
      const payload = jwt.verify(refreshToken, env.security.jwtRefreshSecret) as any;
      return this.signTokens(payload.sub);
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  private signTokens(userId: string) {
    const accessToken = jwt.sign({ sub: userId }, env.security.jwtSecret, { expiresIn: '15m' });
    const refreshToken = jwt.sign({ sub: userId }, env.security.jwtRefreshSecret, { expiresIn: '30d' });
    return { accessToken, refreshToken, userId };
  }
}
