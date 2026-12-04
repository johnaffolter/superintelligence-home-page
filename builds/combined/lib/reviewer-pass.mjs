import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const REVIEW_COOKIE = 'si_review_sandbox';
export const MAX_PASS_SECONDS = 7 * 24 * 3600;
const codePattern = /^[A-Za-z0-9_-]{43}$/;

const digest = (code) => createHash('sha256').update(code).digest('hex');
const stamp = (entry) => createHmac('sha256', Buffer.from(entry.hash, 'hex'))
  .update(`si-review-sandbox:v1:${entry.issued}:${entry.expires}`).digest('base64url');
const match = (a, b) => timingSafeEqual(Buffer.from(a), Buffer.from(b));

function activeGrants(config, now) {
  return config.split(',').slice(0, 100).flatMap((value) => {
    const fields = /^(\d{10})\.(\d{10})\.([a-f0-9]{64})$/.exec(value.trim());
    if (!fields) return [];
    const [, issuedText, expiresText, hash] = fields;
    const issued = Number(issuedText);
    const expires = Number(expiresText);
    return issued <= now && expires > now && expires - issued <= MAX_PASS_SECONDS ? [{ issued, expires, hash }] : [];
  });
}

export function generateReviewPass(hours = 24, now = Math.floor(Date.now() / 1000)) {
  if (!Number.isSafeInteger(hours) || hours < 1 || hours * 3600 > MAX_PASS_SECONDS) throw new Error('Pass duration must be 1–168 whole hours.');
  const code = randomBytes(32).toString('base64url');
  const expires = now + hours * 3600;
  return { code, grant: `${now}.${expires}.${digest(code)}`, expires };
}

export function reviewPassesEnabled(config = process.env.REVIEW_ACCESS_GRANTS ?? '', now = Math.floor(Date.now() / 1000)) {
  return activeGrants(config, now).length > 0;
}

export function redeemReviewPass(code, config = process.env.REVIEW_ACCESS_GRANTS ?? '', now = Math.floor(Date.now() / 1000)) {
  if (typeof code !== 'string' || code.length !== 43 || !codePattern.test(code)) return null;
  const hash = digest(code);
  const entry = activeGrants(config, now).find((item) => match(item.hash, hash));
  return entry ? { session: stamp(entry), expires: entry.expires } : null;
}

export function readReviewPass(session, config = process.env.REVIEW_ACCESS_GRANTS ?? '', now = Math.floor(Date.now() / 1000)) {
  if (typeof session !== 'string' || session.length !== 43 || !codePattern.test(session)) return null;
  const entry = activeGrants(config, now).find((item) => match(stamp(item), session));
  return entry ? { expires: entry.expires } : null;
}
