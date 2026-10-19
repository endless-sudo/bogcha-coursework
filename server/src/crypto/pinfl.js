// Protected national identifier (PINFL). Stored encrypted (AES-256-GCM), with
// an HMAC digest for exact-match lookup and last-4 for masked display.
// Plaintext PINFL is never persisted. (LO2 data-protection talking point.)
import crypto from 'node:crypto';
import { config } from '../config.js';

const KEY = Buffer.from(config.identityKey, 'base64'); // 32 bytes

export function normalizePinfl(value) {
  const v = String(value).replace(/\s+/g, '');
  if (!/^\d{14}$/.test(v)) throw Object.assign(new Error('PINFL must be 14 digits'), { status: 400 });
  return v;
}

function encrypt(plain) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', KEY, iv);
  const ct = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, ct]).toString('base64');
}

function digest(plain) {
  return crypto.createHmac('sha256', KEY).update(plain).digest('hex');
}

export function protectPinfl(value) {
  const n = normalizePinfl(value);
  return { ciphertext: encrypt(n), digest: digest(n), last4: n.slice(-4) };
}

export function maskPinfl(last4) {
  return last4 ? `**********${last4}` : null;
}
