import { Job, Worker } from 'bullmq';
import { JobStatus, Platform } from '@prisma/client';
import { config } from './config';
import { prisma, queueNames, PublishJobData, createPlatformWorker } from './shared';
import { decryptToken } from '@packages/shared/security';
import { refreshTokens } from '@packages/shared/auth/token-refresh';

const API_BASE = config.google?.apiBase || 'https://www.googleapis.com';
const UPLOAD_BASE = config.google?.uploadBase || 'https://www.googleapis.com/upload';

async function getTokens(channelId: string) {
  const channel = await prisma.channel.findUnique({
    where: { id: channelId },
    include: { connectedAccount: true },
  });
  if (!channel?.connectedAccount) {
    throw new Error('YouTube tokens not found');
  }
  await refreshTokens(Platform.YOUTUBE, channel.connectedAccount.id, prisma);
  return {
    accessToken: decryptToken(channel.connectedAccount.accessToken || null),
    refreshToken: decryptToken(channel.connectedAccount.refreshToken || null),
    connectedAccountId: channel.connectedAccount.id,
  };
}

async function uploadResumable(accessToken: string, mediaUrl: string, metadata: any) {
  const initRes = await fetch(
    `${UPLOAD_BASE}/youtube/v3/videos?uploadType=resumable&part=snippet,status`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
      },
      body: JSON.stringify(metadata),
    },
  );

  if (initRes.status === 401) {
    const err: any = new Error('Unauthorized');
    err.code = 401;
    throw err;
  }

  if (!initRes.ok) {
    const text = await initRes.text();
    const err: any = new Error('Failed to init resumable upload');
    err.payload = text;
    throw err;
  }

  const uploadUrl = initRes.headers.get('location');
  if (!uploadUrl) {
    throw new Error('Missing upload URL from YouTube');
  }

  const mediaRes = await fetch(mediaUrl);
  if (!mediaRes.ok) {
    throw new Error('Failed to fetch media for YouTube upload');
  }
  const buffer = Buffer.from(await mediaRes.arrayBuffer());

  const uploadRes = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': 'video/*',
      'Content-Length': `${buffer.length}`,
    },
    body: buffer,
  });
  const json = await uploadRes.json();
  if (!uploadRes.ok) {
    const err: any = new Error(json.error?.message || 'YouTube upload failed');
    err.payload = json;
    err.code = uploadRes.status;
    throw err;
  }

  return json as { id: string };
}

async function publishToYouTube(job: Job<PublishJobData>) {
  const target = await prisma.postTarget.findUnique({
    where: { id: job.data.postTargetId },
    include: { post: { include: { mediaFiles: true } }, channel: true },
  });
  if (!target?.post || !target.channel) {
    throw new Error('Missing post or channel');
  }

  const media = target.post.mediaFiles[0];
  if (!media?.url) {
    throw new Error('Video url missing');
  }

  await prisma.postTarget.update({
    where: { id: target.id },
    data: { status: JobStatus.RUNNING },
  });

  const tokens = await getTokens(target.channel.id);

  const metadata = {
    snippet: {
      title: target.post.title || target.post.content.slice(0, 95),
      description: target.post.content,
      tags: Array.isArray(target.post.metadata?.tags) ? target.post.metadata?.tags : undefined,
    },
    status: {
      privacyStatus: 'private',
      publishAt: target.scheduledFor ?? null,
    },
  };

  let uploaded;
  try {
    uploaded = await uploadResumable(tokens.accessToken, media.url, metadata);
  } catch (err: any) {
    if (err.code === 401) {
      throw err;
    }
    throw err;
  }

  await prisma.publishLog.create({
    data: {
      postTargetId: target.id,
      platform: Platform.YOUTUBE,
      status: JobStatus.SUCCESS,
      attempt: (job.attemptsMade ?? 0) + 1,
      externalId: uploaded.id,
      message: 'Published to YouTube',
      rawPayload: uploaded,
      executedAt: new Date(),
    },
  });

  await prisma.postTarget.update({
    where: { id: target.id },
    data: { status: JobStatus.SUCCESS },
  });

  return { youtube_video_id: uploaded.id };
}

export const youtubeWorker = createPlatformWorker(
  Platform.YOUTUBE,
  config.concurrency.YOUTUBE || 1,
);

youtubeWorker.on('failed', async (job, err) => {
  if (!job) return;
  await prisma.postTarget.update({
    where: { id: job.data.postTargetId },
    data: { status: JobStatus.FAILED },
  });

  await prisma.publishLog.create({
    data: {
      postTargetId: job.data.postTargetId,
      platform: Platform.YOUTUBE,
      status: JobStatus.FAILED,
      attempt: (job.attemptsMade ?? 0) + 1,
      message: err.message,
      rawPayload: err.payload || { error: err.message },
      executedAt: new Date(),
    },
  });
});
