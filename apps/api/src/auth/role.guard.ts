import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../prisma/prisma.service';
import { ROLES_KEY } from './role.decorator';

@Injectable()
export class RoleGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles || requiredRoles.length === 0) return true;

    const req = context.switchToHttp().getRequest();
    const userId = req.user?.sub || null;
    if (!userId) {
      throw new ForbiddenException({ message: 'User missing', error: 'forbidden' });
    }

    const membership = await this.prisma.workspaceMembership.findFirst({
      where: { userId },
      include: { workspace: true },
    });
    const role = membership?.role?.toLowerCase();

    if (!role || !requiredRoles.map((r) => r.toLowerCase()).includes(role)) {
      throw new ForbiddenException({ message: 'Insufficient role', error: 'forbidden' });
    }

    return true;
  }
}
