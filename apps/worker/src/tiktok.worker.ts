import { Job, Worker } from 'bullmq';
import { JobStatus, Platform } from '@prisma/client';
import { config } from './config';
import { prisma, queueNames, PublishJobData, createPlatformWorker } from './shared';
import { decryptToken, encryptToken } from '@packages/shared/security';
import { refreshTokens } from '@packages/shared/auth/token-refresh';

const BASE = config.tiktok.apiBase || 'https://open.tiktokapis.com';

async function getTikTokTokens(channelId: string) {
  const channel = await prisma.channel.findUnique({
    where: { id: channelId },
    include: { connectedAccount: true },
  });
  if (!channel || !channel.connectedAccount) {
    throw new Error('TikTok channel or tokens not found');
  }
  await refreshTokens(Platform.TIKTOK, channel.connectedAccount.id, prisma);
  return {
    accessToken: decryptToken(channel.connectedAccount.accessToken || null),
    refreshToken: decryptToken(channel.connectedAccount.refreshToken || null),
    connectedAccountId: channel.connectedAccount.id,
  };
}

function ensureMp4(mime?: string, url?: string) {
  const okMime = mime?.includes('mp4');
  const okExt = url?.toLowerCase().endsWith('.mp4');
  if (!okMime && !okExt) {
    throw new Error('TikTok requires mp4/H.264 uploads');
  }
}

async function initUpload(accessToken: string) {
  const res = await fetch(`${BASE}/v2/post/publish/inbox/video/init/`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ source_info: { source: 'FILE_UPLOAD' } }),
  });
  const json = await res.json();
  if (!res.ok || json.error) {
    const err: any = new Error(json.error?.message || 'TikTok init upload failed');
    err.payload = json.error || json;
    throw err;
  }
  return json.data as { upload_url: string; video_id: string };
}

async function uploadVideo(uploadUrl: string, mediaUrl: string) {
  const videoRes = await fetch(mediaUrl);
  if (!videoRes.ok) {
    throw new Error('Failed to fetch video from storage');
  }
  const buffer = Buffer.from(await videoRes.arrayBuffer());
  const res = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': 'video/mp4' },
    body: buffer,
  });
  if (!res.ok) {
    const text = await res.text();
    const err: any = new Error('TikTok video upload failed');
    err.payload = text;
    throw err;
  }
}

async function publishVideo(accessToken: string, videoId: string, title: string) {
  const res = await fetch(`${BASE}/v2/post/publish/inbox/video/`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ video_id: videoId, post_info: { title: title.slice(0, 150) } }),
  });
  const json = await res.json();
  if (!res.ok || json.error) {
    const err: any = new Error(json.error?.message || 'TikTok publish failed');
    err.payload = json.error || json;
    throw err;
  }
  return json.data as { video_id: string; share_url?: string };
}

async function publishToTikTok(job: Job<PublishJobData>) {
  const target = await prisma.postTarget.findUnique({
    where: { id: job.data.postTargetId },
    include: { post: { include: { mediaFiles: true } }, channel: true },
  });
  if (!target?.post || !target.channel) {
    throw new Error('Missing post or channel');
  }

  const media = target.post.mediaFiles[0];
  if (!media?.url) throw new Error('Video url missing');
  ensureMp4(media.mimeType ?? undefined, media.url);

  await prisma.postTarget.update({
    where: { id: target.id },
    data: { status: JobStatus.RUNNING },
  });

  const tokens = await getTikTokTokens(target.channel.id);

  const attempt = async (accessToken: string) => {
    const init = await initUpload(accessToken);
    await uploadVideo(init.upload_url, media.url);
    const published = await publishVideo(accessToken, init.video_id, target.post.content);
    return published;
  };

  let published;
  try {
    published = await attempt(tokens.accessToken);
  } catch (err: any) {
    if (err.payload?.code === 1041) {
      throw err; // daily cap reached
    }
    throw err;
  }

  await prisma.publishLog.create({
    data: {
      postTargetId: target.id,
      platform: Platform.TIKTOK,
      status: JobStatus.SUCCESS,
      attempt: (job.attemptsMade ?? 0) + 1,
      externalId: published.video_id,
      message: 'Published to TikTok',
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

export const tiktokWorker = createPlatformWorker(
  Platform.TIKTOK,
  config.concurrency.TIKTOK || 1,
);

tiktokWorker.on('failed', async (job, err) => {
  if (!job) return;
  await prisma.postTarget.update({
    where: { id: job.data.postTargetId },
    data: { status: JobStatus.FAILED },
  });

  await prisma.publishLog.create({
    data: {
      postTargetId: job.data.postTargetId,
      platform: Platform.TIKTOK,
      status: JobStatus.FAILED,
      attempt: (job.attemptsMade ?? 0) + 1,
      message: err.message,
      rawPayload: err.payload || { error: err.message },
      executedAt: new Date(),
    },
  });
});
