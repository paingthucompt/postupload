import { Injectable } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AddMemberDto, CaptionTemplateDto, CreateWorkspaceDto } from './workspaces.dto';

@Injectable()
export class WorkspacesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string) {
    return this.prisma.workspace.findMany({
      where: { members: { some: { userId } } },
      include: { members: true },
    });
  }

  async create(userId: string, dto: CreateWorkspaceDto) {
    const workspace = await this.prisma.workspace.create({
      data: {
        name: dto.name,
        slug: dto.slug,
        members: { create: { userId, role: Role.OWNER } },
      },
    });
    return workspace;
  }

  async addMember(dto: AddMemberDto) {
    return this.prisma.workspaceMembership.upsert({
      where: { userId_workspaceId: { userId: dto.userId, workspaceId: dto.workspaceId } },
      create: { ...dto },
      update: { role: dto.role },
    });
  }

  async createTemplate(userId: string, dto: CaptionTemplateDto) {
    await this.requireRole(userId, dto.workspaceId, [Role.OWNER, Role.EDITOR]);
    return this.prisma.captionTemplate.create({
      data: {
        title: dto.title,
        body: dto.body,
        platform: dto.platform as any,
        workspaceId: dto.workspaceId,
        userId,
      },
    });
  }

  private async requireRole(userId: string, workspaceId: string, roles: Role[]) {
    const membership = await this.prisma.workspaceMembership.findUnique({
      where: { userId_workspaceId: { userId, workspaceId } },
    });
    if (!membership || !roles.includes(membership.role)) {
      throw new Error('Forbidden');
    }
  }
}
