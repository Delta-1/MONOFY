import {createCipheriv, createDecipheriv, createHash, randomBytes} from 'node:crypto';
export const ISSUER = 'https://linky.uwy.app/api/identity';
export const MAX = 2_000_000;
export function ownerEmail(value) {
  if (typeof value !== 'string') return '';
  const email=value.trim().toLowerCase();
  return email.length <= 254 && /^[a-z0-9.!#$%&'*+\/=?^_{}|~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(email) ? email : '';
}
export function identity(claims, owner) {
  if (!claims || claims.iss !== ISSUER || typeof claims.sub !== 'string' || !claims.sub || claims.sub.length > 200) return null;
  const email = claims.email_verified === true && typeof claims.email === 'string' && claims.email.length <= 254 ? claims.email.trim().toLowerCase() : '';
  const displayName=typeof claims.name==='string'?claims.name.trim().slice(0,100):'';
  const subject = createHash('sha256').update(JSON.stringify([ISSUER, claims.sub])).digest('hex');
  return {subject, email, displayName, admin: !!email && !!owner && email === owner};
}
export function cookieValue(name, value, seconds) {
  return name+'='+value+'; Max-Age='+seconds+'; Path=/; HttpOnly; Secure; SameSite=Lax';
}
export function seal(secret, purpose, value, now=Date.now()) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', secret, iv);
  cipher.setAAD(Buffer.from(purpose));
  const body = Buffer.concat([cipher.update(JSON.stringify({value, issued:now})),cipher.final()]);
  return Buffer.concat([iv,cipher.getAuthTag(),body]).toString('base64url');
}
export function unseal(secret, purpose, token, ttl, now=Date.now()) {
  try {
    if (typeof token !== 'string' || token.length > 3500) return null;
    const bytes = Buffer.from(token,'base64url');
    const cipher = createDecipheriv('aes-256-gcm',secret,bytes.subarray(0,12));
    cipher.setAAD(Buffer.from(purpose));
    cipher.setAuthTag(bytes.subarray(12,28));
    const {value,issued} = JSON.parse(Buffer.concat([cipher.update(bytes.subarray(28)),cipher.final()]));
    if (!Number.isSafeInteger(issued) || now-issued < 0 || now-issued > ttl) return null;
    return value || null;
  } catch { return null; }
}
export const canMutate = (req, origin) => req.headers.origin === origin;
export const validId = id => typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
export const filterFor = subject => {
  if (!/^[0-9a-f]{64}$/.test(subject)) throw new Error('invalid authenticated subject');
  return {owner:'eq.'+subject};
};

