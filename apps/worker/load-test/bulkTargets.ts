import { Queue } from 'bullmq';
import { queueNames } from '../src/shared';

const connection = {
  host: process.env.REDIS_HOST || 'localhost',
  port: Number(process.env.REDIS_PORT || 6379),
};

async function main() {
  const queues = Object.values(queueNames).map((name) => new Queue(name, { connection }));
  const jobs = [];
  for (let i = 0; i < 100; i++) {
    const payload = {
      postId: `post-${i}`,
      postTargetId: `target-${i}`,
      channelId: `channel-${i}`,
    };
    jobs.push(...queues.map((queue) => queue.add('publish', payload)));
  }
  await Promise.all(jobs);
  // eslint-disable-next-line no-console
  console.log('Enqueued bulk targets');
}

main();
