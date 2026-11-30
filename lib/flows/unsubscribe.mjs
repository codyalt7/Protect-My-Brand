// Signed unsubscribe links: /api/unsubscribe?t=<token>. The token carries the
// email address and an HMAC, so a link cannot be forged for someone else.

import { createHmac, timingSafeEqual } from 'node:crypto';

const b64 = (s) => Buffer.from(s, 'utf8').toString('base64url');
const sig = (email, secret) => createHmac('sha256', secret).update(`unsubscribe:${email}`).digest('base64url').slice(0, 32);

export function unsubscribeToken(email, secret) {
  if (!secret) throw new Error('UNSUBSCRIBE_SECRET is required');
  const e = String(email).trim().toLowerCase();
  return `${b64(e)}.${sig(e, secret)}`;
}

/** Returns the email address for a valid token, or null. */
export function readUnsubscribeToken(token, secret) {
  if (!secret || typeof token !== 'string' || !token.includes('.')) return null;
  const [p, s] = token.split('.', 2);
  let email;
  try { email = Buffer.from(p, 'base64url').toString('utf8'); } catch { return null; }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return null;
  const want = Buffer.from(sig(email, secret));
  const got = Buffer.from(String(s));
  return want.length === got.length && timingSafeEqual(want, got) ? email : null;
}

export const unsubscribeUrl = (site, email, secret) => `${site}/api/unsubscribe?t=${unsubscribeToken(email, secret)}`;
