import crypto from 'crypto';

const ALGO = 'aes-256-gcm';

function getKey() {
  const key = process.env.SECURITY_KEY;
  if (!key || key.length < 32) {
    throw new Error('SECURITY_KEY must be at least 32 characters');
  }
  return crypto.createHash('sha256').update(key).digest();
}

export function encryptToken(plain: string): string {
  if (!plain) return plain;
  if (plain.startsWith('enc::')) return plain;
  const iv = crypto.randomBytes(12);
  const key = getKey();
  const cipher = crypto.createCipheriv(ALGO, key, iv);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc::${Buffer.from(iv).toString('base64')}::${Buffer.from(tag).toString('base64')}::${Buffer.from(encrypted).toString('base64')}`;
}

export function decryptToken(token: string | null | undefined): string | null {
  if (!token) return null;
  if (!token.startsWith('enc::')) return token;
  const [, ivB64, tagB64, dataB64] = token.split('::');
  const iv = Buffer.from(ivB64, 'base64');
  const tag = Buffer.from(tagB64, 'base64');
  const data = Buffer.from(dataB64, 'base64');
  const key = getKey();
  const decipher = crypto.createDecipheriv(ALGO, key, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(data), decipher.final()]);
  return decrypted.toString('utf8');
}
