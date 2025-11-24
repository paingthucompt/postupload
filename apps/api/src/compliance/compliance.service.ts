import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ComplianceService {
  constructor(private readonly prisma: PrismaService) {}

  async deleteUser(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    await this.prisma.publishLog.deleteMany({ where: { postTarget: { post: { userId } } } });
    await this.prisma.postTarget.deleteMany({ where: { post: { userId } } });
    await this.prisma.mediaFile.deleteMany({ where: { post: { userId } } });
    await this.prisma.post.deleteMany({ where: { userId } });
    await this.prisma.connectedAccount.deleteMany({ where: { userId } });
    await this.prisma.workspaceMembership.deleteMany({ where: { userId } });
    await this.prisma.captionTemplate.deleteMany({ where: { userId } });
    await this.prisma.user.delete({ where: { id: userId } });
    return { deleted: true };
  }

  async deleteWorkspace(workspaceId: string) {
    const workspace = await this.prisma.workspace.findUnique({ where: { id: workspaceId } });
    if (!workspace) throw new NotFoundException('Workspace not found');

    await this.prisma.publishLog.deleteMany({ where: { postTarget: { post: { workspaceId } } } });
    await this.prisma.postTarget.deleteMany({ where: { post: { workspaceId } } });
    await this.prisma.mediaFile.deleteMany({ where: { workspaceId } });
    await this.prisma.post.deleteMany({ where: { workspaceId } });
    await this.prisma.channel.deleteMany({ where: { workspaceId } });
    await this.prisma.connectedAccount.deleteMany({ where: { workspaceId } });
    await this.prisma.captionTemplate.deleteMany({ where: { workspaceId } });
    await this.prisma.workspaceMembership.deleteMany({ where: { workspaceId } });
    await this.prisma.workspace.delete({ where: { id: workspaceId } });
    return { deleted: true };
  }

  async exportUser(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const posts = await this.prisma.post.findMany({ where: { userId }, include: { targets: true, mediaFiles: true } });
    const channels = await this.prisma.channel.findMany({ where: { userId } });
    const logs = await this.prisma.publishLog.findMany({ where: { postTarget: { post: { userId } } } });
    return { user, posts, channels, logs };
  }
}
