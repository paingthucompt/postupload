import { Job, Worker } from 'bullmq';
import { JobStatus, Platform, PostType } from '@prisma/client';
import { config } from './config';
import { decryptToken, encryptToken } from '@packages/shared/security';
import { prisma, queueNames, PublishJobData, createPlatformWorker } from './shared';
import { refreshTokens } from '@packages/shared/auth/token-refresh';

const GRAPH = `${config.facebook.graphBase}/${config.facebook.graphVersion}`;

async function refreshUserToken(connectedAccountId: string, token: string | null) {
  if (!token) return null;
  const params = new URLSearchParams({
    grant_type: 'fb_exchange_token',
    client_id: config.facebook.appId,
    client_secret: config.facebook.appSecret,
    fb_exchange_token: token,
  });
  const res = await fetch(`${GRAPH}/oauth/access_token?${params.toString()}`);
  const json = await res.json();
  if (!res.ok || json.error) {
    return null;
  }
  const expiresAt = new Date(Date.now() + (json.expires_in || 0) * 1000);
  await prisma.connectedAccount.update({
    where: { id: connectedAccountId },
    data: { accessToken: encryptToken(json.access_token), expiresAt },
  });
  return json.access_token as string;
}

async function resolvePageAccessToken(target: PublishJobData, forceRefresh = false) {
  const channel = await prisma.channel.findUnique({
    where: { id: target.channelId },
    include: { connectedAccount: true },
  });
  if (!channel) {
    throw new Error('Channel not found');
  }
  if (!channel.connectedAccountId) {
    throw new Error('Channel missing connected account for page token refresh');
  }

  await refreshTokens(channel.platform, channel.connectedAccountId, prisma);

  if (!forceRefresh && channel.pageAccessToken) {
    return channel.pageAccessToken;
  }

  const decryptedUserToken = decryptToken(channel.connectedAccount?.accessToken || null);

  const userToken =
    (forceRefresh ? null : decryptedUserToken) ||
    (await refreshUserToken(channel.connectedAccountId, decryptedUserToken || null));

  if (!userToken) {
    throw new Error('Missing Facebook user token for page refresh');
  }

  const res = await fetch(
    `${GRAPH}/${channel.externalId}?fields=access_token&access_token=${encodeURIComponent(userToken)}`,
  );
  const json = await res.json();
  if (!res.ok || json.error) {
    const error: any = new Error(json.error?.message || 'Failed to fetch page access token');
    error.fbCode = json.error?.code;
    throw error;
  }

  const updated = await prisma.channel.update({
    where: { id: channel.id },
    data: { pageAccessToken: json.access_token },
  });

  return updated.pageAccessToken!;
}

async function publishToFacebook(job: Job<PublishJobData>) {
  const target = await prisma.postTarget.findUnique({
    where: { id: job.data.postTargetId },
    include: {
      channel: true,
      post: {
        include: { mediaFiles: true },
      },
    },
  });

  if (!target || !target.post || !target.channel) {
    throw new Error('Missing target/post/channel');
  }

  await prisma.postTarget.update({
    where: { id: target.id },
    data: { status: JobStatus.RUNNING },
  });

  const post = target.post;
  const channel = target.channel;

  const attemptPublish = async (pageToken: string) => {
    let endpoint = `${GRAPH}/${channel.externalId}/feed`;
    const params = new URLSearchParams({ access_token: pageToken });

    if (post.type === PostType.VIDEO || post.type === PostType.SHORT) {
      const media = post.mediaFiles[0];
      if (!media?.url) throw new Error('Video url missing');
      endpoint = `${GRAPH}/${channel.externalId}/videos`;
      params.set('file_url', media.url);
      params.set('description', post.content);
    } else if (post.type === PostType.IMAGE || post.type === PostType.CAROUSEL) {
      const media = post.mediaFiles[0];
      if (!media?.url) throw new Error('Image url missing');
      endpoint = `${GRAPH}/${channel.externalId}/photos`;
      params.set('url', media.url);
      params.set('caption', post.content);
    } else {
      params.set('message', post.content);
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });
    const json = await res.json();

    if (!res.ok || json.error) {
      const fbError = json.error;
      const message = fbError?.message || 'Facebook publish failed';
      const error: any = new Error(message);
      error.fbCode = fbError?.code;
      error.payload = fbError || json;
      throw error;
    }

    return json;
  };

  let json;
  try {
    const token = await resolvePageAccessToken(job.data);
    json = await attemptPublish(token);
  } catch (err: any) {
    if (err.fbCode === 190) {
      const token = await resolvePageAccessToken(job.data, true);
      json = await attemptPublish(token);
    } else {
      throw err;
    }
  }

  const externalId = json.post_id || json.id || `fb-${job.id}`;

  await prisma.publishLog.create({
    data: {
      postTargetId: target.id,
      platform: Platform.FACEBOOK,
      status: JobStatus.SUCCESS,
      attempt: (job.attemptsMade ?? 0) + 1,
      externalId,
      message: 'Published to Facebook',
      rawPayload: json,
      executedAt: new Date(),
    },
  });

  await prisma.postTarget.update({
    where: { id: target.id },
    data: { status: JobStatus.SUCCESS },
  });

  return { externalId };
}

export const facebookWorker = createPlatformWorker(
  Platform.FACEBOOK,
  config.concurrency.FACEBOOK || 1,
);

facebookWorker.on('failed', async (job, err) => {
  if (!job) return;
  await prisma.postTarget.update({
    where: { id: job.data.postTargetId },
    data: { status: JobStatus.FAILED },
  });
  await prisma.publishLog.create({
    data: {
      postTargetId: job.data.postTargetId,
      platform: Platform.FACEBOOK,
      status: JobStatus.FAILED,
      attempt: (job.attemptsMade ?? 0) + 1,
      message: err.message,
      rawPayload: { error: err.message },
      executedAt: new Date(),
    },
  });
});
