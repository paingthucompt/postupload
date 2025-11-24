import { Injectable, NotFoundException } from '@nestjs/common';
import { JobStatus, Platform, PostType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { QueueService } from '../queues/queue.service';
import { CreatePostDto, UpdatePostDto } from './posts.dto';

const planLimits: Record<string, { dailyPosts: number }> = {
  free: { dailyPosts: 10 },
  pro: { dailyPosts: 100 },
  enterprise: { dailyPosts: 1000 },
};

@Injectable()
export class PostsService {
  constructor(private readonly prisma: PrismaService, private readonly queueService: QueueService) {}

  async list() {
    return this.prisma.post.findMany({
      include: { targets: true, mediaFiles: true },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async create(dto: CreatePostDto) {
    if (dto.idempotencyKey) {
      const existing = await this.prisma.post.findUnique({ where: { idempotencyKey: dto.idempotencyKey } });
      if (existing) return existing;
    }

    const user =
      (await this.prisma.user.findFirst({ select: { id: true } })) ||
      (await this.prisma.user.create({ data: { email: `placeholder-${Date.now()}@example.com` } }));

    await this.ensureQuota(user.id);

    const post = await this.prisma.post.create({
      data: {
        title: dto.title,
        content: dto.content,
        type: dto.type as PostType,
        scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : null,
        idempotencyKey: dto.idempotencyKey,
        userId: dto['userId'] || user.id,
      },
    });
    return post;
  }

  async update(id: string, _dto: UpdatePostDto) {
    return this.prisma.post.update({
      where: { id },
      data: {
        title: _dto.title,
        content: _dto.content,
        scheduledAt: _dto.scheduledAt ? new Date(_dto.scheduledAt) : undefined,
        status: _dto.status as JobStatus,
      },
    });
  }

  async publish(postId: string) {
    const targets = await this.prisma.postTarget.findMany({
      where: { postId },
      include: { channel: { select: { platform: true } } },
    });

    if (targets.length === 0) {
      throw new NotFoundException('No targets found for this post');
    }

    const jobs = [];
    for (let index = 0; index < targets.length; index++) {
      const target = targets[index];
      const platform = target.channel.platform as Platform;
      const job = await this.queueService.enqueuePublish(platform, {
        postId,
        postTargetId: target.id,
        channelId: target.channelId,
      }, { bulkIndex: index, bulkTotal: targets.length });

      await this.prisma.postTarget.update({
        where: { id: target.id },
        data: {
          queueJobId: job.id,
          queueName: job.queueName,
          jobMetadata: job.metadata,
          status: JobStatus.PENDING,
        },
      });

      jobs.push(job);
    }

    return { postId, jobs };
  }

  private async ensureQuota(userId: string) {
    const workspace = await this.prisma.workspaceMembership.findFirst({
      where: { userId },
      include: { workspace: true },
    });
    const plan = workspace?.workspace?.plan || 'free';
    const limits = planLimits[plan] || planLimits.free;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const count = await this.prisma.post.count({
      where: { userId, createdAt: { gte: today } },
    });
    if (count >= limits.dailyPosts) {
      throw new Error(`Quota exceeded for plan ${plan}`);
    }
  }
}
