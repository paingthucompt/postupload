import { Injectable } from '@nestjs/common';
import { Job, Queue } from 'bullmq';
import { Platform } from '@prisma/client';
import { env } from '../config/env';

const queueNames: Record<Platform, string> = {
  FACEBOOK: 'post-facebook',
  INSTAGRAM: 'post-instagram',
  TIKTOK: 'post-tiktok',
  YOUTUBE: 'post-youtube',
};

type PublishPayload = {
  postId: string;
  postTargetId: string;
  channelId: string;
};

type EnqueueOptions = {
  bulkIndex?: number;
  bulkTotal?: number;
};

type EnqueueResult = {
  id: string | number;
  queueName: string;
  metadata: Record<string, unknown>;
};

@Injectable()
export class QueueService {
  private queues: Partial<Record<Platform, Queue<PublishPayload>>> = {};

  private getQueue(platform: Platform) {
    if (!this.queues[platform]) {
      const limiter = env.queues.platform[platform];
      this.queues[platform] = new Queue<PublishPayload>(queueNames[platform], {
        connection: {
          host: env.redis.host,
          port: env.redis.port,
        },
        limiter: { max: limiter.maxPerWindow, duration: limiter.windowMs },
      });
    }
    return this.queues[platform]!;
  }

  private async computeDelay(platform: Platform, queue: Queue<PublishPayload>, opts?: EnqueueOptions) {
    const limiter = env.queues.platform[platform];
    const counts = await queue.getJobCounts('waiting', 'active', 'delayed');
    const queued = (counts.waiting || 0) + (counts.active || 0) + (counts.delayed || 0);
    const jitter = Math.floor(Math.random() * 250);

    let delay = jitter;

    if (queued >= limiter.hardCap) {
      const over = queued - limiter.hardCap;
      const headroom = Math.max(1, limiter.hardCap);
      delay += env.queues.burstHardDelayMs + Math.floor((over / headroom) * limiter.windowMs * 0.25);
    } else if (queued >= limiter.softCap) {
      const over = queued - limiter.softCap;
      const span = Math.max(1, limiter.hardCap - limiter.softCap);
      const factor = over / span;
      delay += env.queues.burstSoftDelayMs + Math.floor(factor * env.queues.burstSoftDelayMs);
    }

    if (opts?.bulkTotal && opts.bulkTotal >= env.queues.bulkThreshold) {
      const spread = env.queues.burstSpreadMs;
      const index = opts.bulkIndex ?? 0;
      delay += Math.floor((spread / opts.bulkTotal) * index);
    }

    return delay;
  }

  async enqueuePublish(platform: Platform, payload: PublishPayload, options?: EnqueueOptions): Promise<EnqueueResult> {
    const queue = this.getQueue(platform);
    const delay = await this.computeDelay(platform, queue, options);

    const job = await queue.add(
      'publish',
      payload,
      {
        attempts: 3,
        backoff: { type: 'exponential', delay: 500 },
        removeOnComplete: true,
        removeOnFail: false,
        delay,
      },
    );

    return {
      id: job.id,
      queueName: queue.name,
      metadata: {
        attemptsMade: (job as Job).attemptsMade ?? 0,
        opts: job.opts,
        delayMs: delay,
      },
    };
  }

  async pause(platform: Platform) {
    const queue = this.getQueue(platform);
    await queue.pause();
    return { platform, state: 'paused' };
  }

  async resume(platform: Platform) {
    const queue = this.getQueue(platform);
    await queue.resume();
    return { platform, state: 'resumed' };
  }
}
