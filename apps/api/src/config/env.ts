import path from 'path';
import { Platform } from '@prisma/client';

export type StorageDriver = 'local' | 's3';

type S3Config = {
  bucket: string;
  region: string;
  endpoint?: string;
  accessKeyId?: string;
  secretAccessKey?: string;
};

type EnvConfig = {
  storageDriver: StorageDriver;
  uploadsDir: string;
  s3: S3Config;
  redis: {
    host: string;
    port: number;
  };
  queues: {
    bulkThreshold: number;
    burstSoftDelayMs: number;
    burstHardDelayMs: number;
    burstSpreadMs: number;
    platform: Record<
      Platform,
      {
        maxPerWindow: number;
        windowMs: number;
        softCap: number;
        hardCap: number;
      }
    >;
  };
  facebook: {
    appId: string;
    appSecret: string;
    graphVersion: string;
    graphBase: string;
    redirectUri?: string;
  };
  tiktok: {
    clientKey: string;
    clientSecret: string;
    redirectUri?: string;
    apiBase: string;
  };
  google: {
    clientId: string;
    clientSecret: string;
    redirectUri?: string;
    apiBase: string;
    uploadBase: string;
  };
  security: {
    encryptionKey: string;
    apiKey: string;
    csrfSecret: string;
    oauthStateSecret: string;
    jwtSecret: string;
    jwtRefreshSecret: string;
  };
  stripe: {
    secretKey: string;
    publishableKey: string;
    webhookSecret?: string;
    priceFree: string;
    pricePro: string;
    priceEnterprise: string;
  };
};

const defaultPlatformLimiters: Record<
  Platform,
  { maxPerWindow: number; windowMs: number; softCap: number; hardCap: number }
> = {
  FACEBOOK: { maxPerWindow: 30, windowMs: 60_000, softCap: 15, hardCap: 30 },
  INSTAGRAM: { maxPerWindow: 30, windowMs: 60_000, softCap: 15, hardCap: 30 },
  TIKTOK: { maxPerWindow: 15, windowMs: 60_000, softCap: 8, hardCap: 15 },
  YOUTUBE: { maxPerWindow: 15, windowMs: 60_000, softCap: 8, hardCap: 15 },
};

function limiterFromEnv(platform: Platform) {
  const base = defaultPlatformLimiters[platform];
  const prefix = `QUEUE_LIMIT_${platform}`;
  return {
    maxPerWindow: Number(process.env[`${prefix}_MAX_PER_WINDOW`] || base.maxPerWindow),
    windowMs: Number(process.env[`${prefix}_WINDOW_MS`] || base.windowMs),
    softCap: Number(process.env[`${prefix}_SOFT_CAP`] || base.softCap),
    hardCap: Number(process.env[`${prefix}_HARD_CAP`] || base.hardCap),
  };
}

function ensureSecret(value: string | undefined | null, name: string): string {
  if (!value) {
    throw new Error(`${name} is required`);
  }
  return value;
}

export const env: EnvConfig = {
  storageDriver: (process.env.STORAGE_DRIVER as StorageDriver) || 'local',
  uploadsDir: process.env.UPLOADS_DIR || path.join(process.cwd(), 'uploads'),
  s3: {
    bucket: process.env.S3_BUCKET || '',
    region: process.env.S3_REGION || 'us-east-1',
    endpoint: process.env.S3_ENDPOINT,
    accessKeyId: process.env.S3_ACCESS_KEY_ID,
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
  },
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: Number(process.env.REDIS_PORT || 6379),
  },
  queues: {
    bulkThreshold: Number(process.env.QUEUE_BULK_THRESHOLD || 50),
    burstSoftDelayMs: Number(process.env.QUEUE_BURST_SOFT_DELAY_MS || 400),
    burstHardDelayMs: Number(process.env.QUEUE_BURST_HARD_DELAY_MS || 1_200),
    burstSpreadMs: Number(process.env.QUEUE_BURST_SPREAD_MS || 20_000),
    platform: {
      FACEBOOK: limiterFromEnv(Platform.FACEBOOK),
      INSTAGRAM: limiterFromEnv(Platform.INSTAGRAM),
      TIKTOK: limiterFromEnv(Platform.TIKTOK),
      YOUTUBE: limiterFromEnv(Platform.YOUTUBE),
    },
  },
  facebook: {
    appId: process.env.FACEBOOK_APP_ID || '',
    appSecret: process.env.FACEBOOK_APP_SECRET || '',
    graphVersion: process.env.FACEBOOK_GRAPH_VERSION || 'v19.0',
    graphBase: process.env.FACEBOOK_GRAPH_BASE || 'https://graph.facebook.com',
    redirectUri: process.env.FACEBOOK_REDIRECT_URI,
  },
  tiktok: {
    clientKey: process.env.TIKTOK_CLIENT_KEY || '',
    clientSecret: process.env.TIKTOK_CLIENT_SECRET || '',
    redirectUri: process.env.TIKTOK_REDIRECT_URI,
    apiBase: process.env.TIKTOK_API_BASE || 'https://open.tiktokapis.com',
  },
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    redirectUri: process.env.GOOGLE_REDIRECT_URI,
    apiBase: process.env.GOOGLE_API_BASE || 'https://www.googleapis.com',
    uploadBase: process.env.GOOGLE_UPLOAD_BASE || 'https://www.googleapis.com/upload',
  },
  security: {
    encryptionKey: process.env.SECURITY_KEY || '',
    apiKey: process.env.API_KEY || '',
    csrfSecret: ensureSecret(process.env.CSRF_SECRET, 'CSRF_SECRET'),
    oauthStateSecret: process.env.OAUTH_STATE_SECRET || '',
    jwtSecret: process.env.JWT_SECRET || '',
    jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || '',
  },
  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY || 'sk_test_dummy',
    publishableKey: process.env.STRIPE_PUBLISHABLE_KEY || '',
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
    priceFree: process.env.STRIPE_PRICE_FREE || '',
    pricePro: process.env.STRIPE_PRICE_PRO || '',
    priceEnterprise: process.env.STRIPE_PRICE_ENTERPRISE || '',
  },
};
