import { Job, Worker } from 'bullmq';
import { JobStatus, Platform, PostType } from '@prisma/client';
import { config } from './config';
import { prisma, queueNames, PublishJobData, createPlatformWorker } from './shared';
import { decryptToken } from '@packages/shared/security';
import { refreshTokens } from '@packages/shared/auth/token-refresh';

const GRAPH = `${config.facebook.graphBase}/${config.facebook.graphVersion}`;

async function fetchPageToken(channelId: string) {
  const channel = await prisma.channel.findUnique({
    where: { id: channelId },
    include: { connectedAccount: true },
  });
  if (!channel) throw new Error('Channel not found');
  if (!channel.connectedAccountId) throw new Error('Missing connected account');

  await refreshTokens(Platform.FACEBOOK, channel.connectedAccountId, prisma);

  if (channel.pageAccessToken) return channel.pageAccessToken;

  const pageId = (channel.metadata as any)?.pageId;
  const userToken = decryptToken(channel.connectedAccount?.accessToken || null);
  if (!pageId || !userToken) throw new Error('Missing page id or user token');

  const res = await fetch(`${GRAPH}/${pageId}?fields=access_token&access_token=${userToken}`);
  const json = await res.json();
  if (!res.ok || json.error) {
    throw new Error(json.error?.message || 'Failed to fetch page token');
  }

  const updated = await prisma.channel.update({
    where: { id: channel.id },
    data: { pageAccessToken: json.access_token },
  });

  return updated.pageAccessToken!;
}

async function createContainer(igId: string, accessToken: string, post: { content: string; type: PostType; mediaUrl?: string }) {
  const params = new URLSearchParams({ access_token: accessToken, caption: post.content });
  if (post.type === PostType.VIDEO || post.type === PostType.SHORT) {
    if (!post.mediaUrl) throw new Error('Video url missing');
    params.set('media_type', 'VIDEO');
    params.set('video_url', post.mediaUrl);
  } else if (post.mediaUrl) {
    params.set('image_url', post.mediaUrl);
  } else {
    params.delete('caption');
    params.set('image_url', '');
  }

  const res = await fetch(`${GRAPH}/${igId}/media`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
  });
  const json = await res.json();
  if (!res.ok || json.error) {
    const err = json.error;
    const error: any = new Error(err?.message || 'Failed to create IG container');
    error.fbCode = err?.code;
    error.payload = err || json;
    throw error;
  }
  return json as { id: string };
}

async function publishContainer(igId: string, creationId: string, accessToken: string) {
  const res = await fetch(`${GRAPH}/${igId}/media_publish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ access_token: accessToken, creation_id: creationId }).toString(),
  });
  const json = await res.json();
  if (!res.ok || json.error) {
    const err = json.error;
    const error: any = new Error(err?.message || 'Failed to publish IG media');
    error.fbCode = err?.code;
    error.payload = err || json;
    throw error;
  }
  return json as { id: string };
}

async function publishToInstagram(job: Job<PublishJobData>) {
  const target = await prisma.postTarget.findUnique({
    where: { id: job.data.postTargetId },
    include: { channel: true, post: { include: { mediaFiles: true } } },
  });

  if (!target?.channel || !target.post) {
    throw new Error('Missing target/channel/post');
  }

  await prisma.postTarget.update({
    where: { id: target.id },
    data: { status: JobStatus.RUNNING },
  });

  const mediaUrl = target.post.mediaFiles[0]?.url;
  const accessToken = await fetchPageToken(target.channel.id);

  const attempt = async (token: string) => {
    const creation = await createContainer(target.channel.externalId, token, {
      content: target.post.content,
      type: target.post.type,
      mediaUrl,
    });
    const published = await publishContainer(target.channel.externalId, creation.id, token);
    return { creationId: creation.id, publishedId: published.id };
  };

  let published;
  try {
    published = await attempt(accessToken);
  } catch (err: any) {
    if (err.fbCode === 4 || err.fbCode === 17 || err.fbCode === 613) {
      throw err; // rate limit
    }
    const refreshed = await fetchPageToken(target.channel.id);
    published = await attempt(refreshed);
  }

  await prisma.publishLog.create({
    data: {
      postTargetId: target.id,
      platform: Platform.INSTAGRAM,
      status: JobStatus.SUCCESS,
      attempt: (job.attemptsMade ?? 0) + 1,
      externalId: published.publishedId,
      message: 'Published to Instagram',
      rawPayload: published,
      executedAt: new Date(),
    },
  });

  await prisma.postTarget.update({
    where: { id: target.id },
    data: { status: JobStatus.SUCCESS },
  });

  return published;
}

export const instagramWorker = createPlatformWorker(
  Platform.INSTAGRAM,
  config.concurrency.INSTAGRAM || 1,
);

instagramWorker.on('failed', async (job, err) => {
  if (!job) return;
  await prisma.postTarget.update({
    where: { id: job.data.postTargetId },
    data: { status: JobStatus.FAILED },
  });

  await prisma.publishLog.create({
    data: {
      postTargetId: job.data.postTargetId,
      platform: Platform.INSTAGRAM,
      status: JobStatus.FAILED,
      attempt: (job.attemptsMade ?? 0) + 1,
      message: err.message,
      rawPayload: err.payload || { error: err.message },
      executedAt: new Date(),
    },
  });
});
