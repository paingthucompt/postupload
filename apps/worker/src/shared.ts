import { Job, Queue, Worker } from 'bullmq';
import { JobStatus, Platform, PrismaClient } from '@prisma/client';
import { config } from './config';

export const queueNames: Record<Platform, string> = {
  FACEBOOK: 'post-facebook',
  INSTAGRAM: 'post-instagram',
  TIKTOK: 'post-tiktok',
  YOUTUBE: 'post-youtube',
};

export type PublishJobData = {
  postId: string;
  postTargetId: string;
  channelId: string;
};

export const prisma = new PrismaClient();

async function simulateDelay() {
  const delay = 600 + Math.round(Math.random() * 600);
  await new Promise((resolve) => setTimeout(resolve, delay));
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function createPlatformWorker(platform: Platform, concurrency = 1) {
  const queueName = queueNames[platform];
  const limiter = config.limiters[platform];
  const queue = new Queue<PublishJobData>(queueName, { connection: config.redis });

  const maybeThrottle = async () => {
    if (!limiter) return;
    const counts = await queue.getJobCounts('active', 'waiting');
    const inFlight = (counts.active || 0) + (counts.waiting || 0);
    const jitter = Math.floor(Math.random() * 150);

    if (inFlight >= limiter.hardCap) {
      await sleep(config.burst.hardDelayMs + jitter);
    } else if (inFlight >= limiter.softCap) {
      await sleep(config.burst.softDelayMs + jitter);
    }
  };

  const worker = new Worker<PublishJobData>(
    queueName,
    async (job: Job<PublishJobData>) => {
      const startedAt = new Date();

      await maybeThrottle();
      await prisma.postTarget.update({
        where: { id: job.data.postTargetId },
        data: { status: JobStatus.RUNNING },
      });

      await simulateDelay();

      await prisma.publishLog.create({
        data: {
          postTargetId: job.data.postTargetId,
          platform,
          status: JobStatus.SUCCESS,
          attempt: (job.attemptsMade ?? 0) + 1,
          externalId: `sim-${platform.toLowerCase()}-${job.id}`,
          message: `Simulated publish to ${platform}`,
          rawPayload: job.data,
          executedAt: startedAt,
        },
      });

      await prisma.postTarget.update({
        where: { id: job.data.postTargetId },
        data: { status: JobStatus.SUCCESS },
      });

      return { delivered: true, platform };
    },
    {
      connection: config.redis,
      concurrency,
      limiter: limiter
        ? {
            max: limiter.maxPerWindow,
            duration: limiter.windowMs,
          }
        : undefined,
    },
  );

  worker.on('failed', async (job, err) => {
    if (!job) return;
    await prisma.postTarget.update({
      where: { id: job.data.postTargetId },
      data: { status: JobStatus.FAILED },
    });

    await prisma.publishLog.create({
      data: {
        postTargetId: job.data.postTargetId,
        platform,
        status: JobStatus.FAILED,
        attempt: (job.attemptsMade ?? 0) + 1,
        message: err.message,
        rawPayload: job.data,
        executedAt: new Date(),
      },
    });
  });

  return worker;
}
