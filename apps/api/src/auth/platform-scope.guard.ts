import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Platform } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const providers = ['facebook', 'instagram', 'tiktok', 'youtube'];

function resolveTarget(req: any): string | null {
  const path = (req.path || req.url || '').toLowerCase();
  for (const provider of providers) {
    if (path.includes(provider)) return provider;
  }
  const platform =
    req.params?.platform || req.body?.platform || req.query?.platform || req.body?.provider || req.query?.provider;
  return platform ? platform.toString().toLowerCase() : null;
}

@Injectable()
export class PlatformScopeGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const target = resolveTarget(req);
    if (!target) return true;

    const userId = req.user?.sub || null;
    if (!userId) {
      throw new ForbiddenException({ message: 'User missing', error: 'scope_denied', provider: target });
    }

    const membership = await this.prisma.workspaceMembership.findFirst({
      where: { userId },
    });
    const workspaceId = membership?.workspaceId || null;

    const accounts = await this.prisma.connectedAccount.findMany({
      where: {
        userId,
        ...(workspaceId ? { workspaceId } : {}),
      },
      select: { provider: true },
    });

    const allowed = new Set(accounts.map((a) => a.provider.toLowerCase()));
    if (!allowed.has(target)) {
      throw new ForbiddenException({
        message: `Missing platform scope for ${target}`,
        error: 'scope_denied',
        provider: target,
      });
    }

    return true;
  }
}
