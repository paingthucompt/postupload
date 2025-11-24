import { Injectable, NotFoundException } from '@nestjs/common';
import { JobStatus, Platform } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { QueueService } from '../queues/queue.service';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService, private readonly queueService: QueueService) {}

  async listJobs() {
    return this.prisma.postTarget.findMany({
      select: {
        id: true,
        status: true,
        queueJobId: true,
        queueName: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async listTokens() {
    return this.prisma.connectedAccount.findMany({
      select: {
        id: true,
        provider: true,
        providerAccountId: true,
        userId: true,
        workspaceId: true,
        expiresAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async listLogs() {
    return this.prisma.publishLog.findMany({
      select: {
        id: true,
        platform: true,
        status: true,
        postTargetId: true,
        externalId: true,
        message: true,
        executedAt: true,
      },
      orderBy: { executedAt: 'desc' },
      take: 100,
    });
  }

  async metrics() {
    const statusCounts = await this.prisma.postTarget.groupBy({
      by: ['status'],
      _count: { _all: true },
    });

    const failedCount = statusCounts.find((s) => s.status === JobStatus.FAILED)?._count._all || 0;
    const total = statusCounts.reduce((acc, s) => acc + s._count._all, 0);

    const recentLogs = await this.prisma.publishLog.findMany({
      orderBy: { executedAt: 'desc' },
      take: 50,
      include: { postTarget: { select: { createdAt: true } } },
    });
    const latencies = recentLogs
      .map((log) => {
        if (!log.executedAt || !log.postTarget?.createdAt) return null;
        return log.executedAt.getTime() - log.postTarget.createdAt.getTime();
      })
      .filter((v): v is number => typeof v === 'number');

    const retryCount = await this.prisma.publishLog.count({
      where: { status: JobStatus.FAILED },
    });

    const alertMessages = [];
    if (failedCount > 3) alertMessages.push('High failure rate detected');
    if (latencies.length && Math.max(...latencies) > 5 * 60 * 1000) {
      alertMessages.push('Publish latency exceeded 5 minutes');
    }

    return {
      jobs: {
        total,
        failed: failedCount,
        statusCounts,
      },
      retries: retryCount,
      latencySamples: latencies,
      alerts: alertMessages,
    };
  }

  async errors() {
    return this.prisma.publishLog.findMany({
      where: { status: JobStatus.FAILED },
      orderBy: { executedAt: 'desc' },
      take: 50,
      select: {
        id: true,
        platform: true,
        message: true,
        postTargetId: true,
        rawPayload: true,
        executedAt: true,
      },
    });
  }

  async rerun(postTargetId: string) {
    const target = await this.prisma.postTarget.findUnique({
      where: { id: postTargetId },
      include: { channel: true },
    });
    if (!target?.channel) throw new NotFoundException('Target not found');

    const job = await this.queueService.enqueuePublish(target.channel.platform as Platform, {
      postId: target.postId,
      postTargetId: target.id,
      channelId: target.channelId,
    });

    await this.prisma.postTarget.update({
      where: { id: target.id },
      data: {
        queueJobId: job.id,
        queueName: job.queueName,
        jobMetadata: job.metadata,
        status: JobStatus.PENDING,
      },
    });

    return { rerun: true, job };
  }

  async pauseQueue(platform: Platform) {
    return this.queueService.pause(platform);
  }

  async resumeQueue(platform: Platform) {
    return this.queueService.resume(platform);
  }
}
