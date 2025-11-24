export const config = {
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: Number(process.env.REDIS_PORT || 6379),
  },
  facebook: {
    appId: process.env.FACEBOOK_APP_ID || '',
    appSecret: process.env.FACEBOOK_APP_SECRET || '',
    graphVersion: process.env.FACEBOOK_GRAPH_VERSION || 'v19.0',
    graphBase: process.env.FACEBOOK_GRAPH_BASE || 'https://graph.facebook.com',
  },
  tiktok: {
    clientKey: process.env.TIKTOK_CLIENT_KEY || '',
    clientSecret: process.env.TIKTOK_CLIENT_SECRET || '',
    apiBase: process.env.TIKTOK_API_BASE || 'https://open.tiktokapis.com',
  },
  google: {
    apiBase: process.env.GOOGLE_API_BASE || 'https://www.googleapis.com',
    uploadBase: process.env.GOOGLE_UPLOAD_BASE || 'https://www.googleapis.com/upload',
  },
  concurrency: {
    FACEBOOK: Number(process.env.WORKER_CONCURRENCY_FACEBOOK || 2),
    INSTAGRAM: Number(process.env.WORKER_CONCURRENCY_INSTAGRAM || 2),
    TIKTOK: Number(process.env.WORKER_CONCURRENCY_TIKTOK || 1),
    YOUTUBE: Number(process.env.WORKER_CONCURRENCY_YOUTUBE || 1),
  },
  burst: {
    softDelayMs: Number(process.env.WORKER_BURST_SOFT_DELAY_MS || 400),
    hardDelayMs: Number(process.env.WORKER_BURST_HARD_DELAY_MS || 1200),
    spreadMs: Number(process.env.WORKER_BURST_SPREAD_MS || 20_000),
  },
  limiters: {
    FACEBOOK: {
      maxPerWindow: Number(process.env.QUEUE_LIMIT_FACEBOOK_MAX_PER_WINDOW || 30),
      windowMs: Number(process.env.QUEUE_LIMIT_FACEBOOK_WINDOW_MS || 60_000),
      softCap: Number(process.env.QUEUE_LIMIT_FACEBOOK_SOFT_CAP || 15),
      hardCap: Number(process.env.QUEUE_LIMIT_FACEBOOK_HARD_CAP || 30),
    },
    INSTAGRAM: {
      maxPerWindow: Number(process.env.QUEUE_LIMIT_INSTAGRAM_MAX_PER_WINDOW || 30),
      windowMs: Number(process.env.QUEUE_LIMIT_INSTAGRAM_WINDOW_MS || 60_000),
      softCap: Number(process.env.QUEUE_LIMIT_INSTAGRAM_SOFT_CAP || 15),
      hardCap: Number(process.env.QUEUE_LIMIT_INSTAGRAM_HARD_CAP || 30),
    },
    TIKTOK: {
      maxPerWindow: Number(process.env.QUEUE_LIMIT_TIKTOK_MAX_PER_WINDOW || 15),
      windowMs: Number(process.env.QUEUE_LIMIT_TIKTOK_WINDOW_MS || 60_000),
      softCap: Number(process.env.QUEUE_LIMIT_TIKTOK_SOFT_CAP || 8),
      hardCap: Number(process.env.QUEUE_LIMIT_TIKTOK_HARD_CAP || 15),
    },
    YOUTUBE: {
      maxPerWindow: Number(process.env.QUEUE_LIMIT_YOUTUBE_MAX_PER_WINDOW || 15),
      windowMs: Number(process.env.QUEUE_LIMIT_YOUTUBE_WINDOW_MS || 60_000),
      softCap: Number(process.env.QUEUE_LIMIT_YOUTUBE_SOFT_CAP || 8),
      hardCap: Number(process.env.QUEUE_LIMIT_YOUTUBE_HARD_CAP || 15),
    },
  },
};
