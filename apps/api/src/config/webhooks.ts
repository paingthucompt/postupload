import crypto from 'crypto';
import { env } from './env';

export function verifyWebhookSignature(rawBody: Buffer, signature: string) {
  if (!env.security.encryptionKey) return false;
  const hmac = crypto.createHmac('sha256', env.security.encryptionKey);
  hmac.update(rawBody);
  const digest = hmac.digest('hex');
  return signature === digest;
}

export function webhookEndpoint(path: string) {
  const safePath = path.replace(/[^a-zA-Z0-9-]/g, '');
  return `/webhooks/${safePath}-${crypto.createHash('sha1').update(env.security.encryptionKey).digest('hex').slice(0, 8)}`;
}
