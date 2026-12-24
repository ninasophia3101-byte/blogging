import crypto from 'node:crypto';
import { getSetting, setSetting, hashPin, verifyPinHash } from './db.js';

const COOKIE_NAME = 'smartstore_admin';
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

// Simple in-memory rate limiter for PIN guesses
const attemptTracker = new Map();

function getClientKey(req) {
  return req.ip || req.socket?.remoteAddress || 'local';
}

function checkRateLimit(key) {
  const now = Date.now();
  const entry = attemptTracker.get(key);
  if (!entry) return { blocked: false };
  if (entry.blockedUntil && entry.blockedUntil > now) {
    const secondsLeft = Math.ceil((entry.blockedUntil - now) / 1000);
    return { blocked: true, secondsLeft };
  }
  if (entry.blockedUntil && entry.blockedUntil <= now) {
    attemptTracker.delete(key);
  }
  return { blocked: false };
}

function recordFailedAttempt(key) {
  const now = Date.now();
  const entry = attemptTracker.get(key) || { count: 0, blockedUntil: 0 };
  entry.count += 1;
  if (entry.count >= 6) {
    entry.blockedUntil = now + 60_000;
    entry.count = 0;
  }
  attemptTracker.set(key, entry);
}

function clearAttempts(key) {
  attemptTracker.delete(key);
}

function getSessionSecret(authCfg) {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (process.env.ADMIN_SESSION_SECRET) return process.env.ADMIN_SESSION_SECRET;
  if (process.env.VERCEL) {
    const scope = process.env.VERCEL_PROJECT_ID || process.env.VERCEL_GIT_REPO_ID || 'smartstore-reviews';
    return crypto
      .createHmac('sha256', 'smartstore-vercel-session-v1')
      .update(String(scope))
      .digest('hex');
  }
  return authCfg?.sessionSecret || '';
}

function verifyAdminPin(pin, authCfg) {
  if (process.env.ADMIN_PIN && /^\d{4,8}$/.test(process.env.ADMIN_PIN.trim())) {
    const a = Buffer.from(String(pin));
    const b = Buffer.from(process.env.ADMIN_PIN.trim());
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  if (!authCfg?.pinHash || !authCfg?.pinSalt) return false;
  return verifyPinHash(pin, authCfg.pinSalt, authCfg.pinHash);
}

function getCookieOptions(req, includeMaxAge = true) {
  const isHttps = Boolean(req.secure || req.headers['x-forwarded-proto'] === 'https');
  const opts = {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
    path: '/'
  };
  if (includeMaxAge) {
    opts.maxAge = SESSION_TTL_MS;
  }
  return opts;
}

function signToken(payloadObj, secret) {
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token, secret) {
  if (!token || !secret || typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function isAdminAuthenticated(req) {
  const authCfg = getSetting('admin_auth');
  const secret = getSessionSecret(authCfg);
  if (!secret) return false;
  const token = req.cookies?.[COOKIE_NAME];
  return Boolean(verifyToken(token, secret));
}

export function requireAdmin(req, res, next) {
  if (!isAdminAuthenticated(req)) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
}

export function handleSessionStatus(req, res) {
  res.json({ authenticated: isAdminAuthenticated(req) });
}

export function handleAdminLogin(req, res) {
  const key = getClientKey(req);
  const limit = checkRateLimit(key);
  if (limit.blocked) {
    return res.status(429).json({
      error: `Too many incorrect PIN attempts. Try again in ${limit.secondsLeft}s.`
    });
  }

  const pin = String(req.body?.pin ?? '').trim();
  if (!pin || !/^\d{4,8}$/.test(pin)) {
    return res.status(400).json({ error: 'Enter a valid 4–8 digit PIN.' });
  }

  const authCfg = getSetting('admin_auth');
  const secret = getSessionSecret(authCfg);
  if (!secret) {
    return res.status(500).json({ error: 'Admin auth is not configured.' });
  }

  if (!verifyAdminPin(pin, authCfg)) {
    recordFailedAttempt(key);
    return res.status(401).json({ error: 'Incorrect PIN. Please try again.' });
  }

  clearAttempts(key);
  const token = signToken(
    { role: 'admin', iat: Date.now(), exp: Date.now() + SESSION_TTL_MS },
    secret
  );

  res.cookie(COOKIE_NAME, token, getCookieOptions(req, true));
  res.json({ authenticated: true });
}

export function handleAdminLogout(req, res) {
  res.clearCookie(COOKIE_NAME, getCookieOptions(req, false));
  res.json({ authenticated: false });
}

export function handleChangePin(req, res) {
  const currentPin = String(req.body?.currentPin ?? '').trim();
  const newPin = String(req.body?.newPin ?? '').trim();

  if (!/^\d{4,8}$/.test(newPin)) {
    return res.status(400).json({ error: 'New PIN must be 4 to 8 digits.' });
  }

  const authCfg = getSetting('admin_auth');
  if (!verifyAdminPin(currentPin, authCfg)) {
    return res.status(401).json({ error: 'Current PIN is incorrect.' });
  }

  const { salt, hash } = hashPin(newPin);
  const nextSecret = crypto.randomBytes(32).toString('hex');
  const nextCfg = {
    pinHash: hash,
    pinSalt: salt,
    sessionSecret: nextSecret
  };
  setSetting('admin_auth', nextCfg);

  const activeSecret = getSessionSecret(nextCfg);
  const token = signToken(
    { role: 'admin', iat: Date.now(), exp: Date.now() + SESSION_TTL_MS },
    activeSecret
  );

  res.cookie(COOKIE_NAME, token, getCookieOptions(req, true));
  res.json({ ok: true, message: 'PIN updated successfully.' });
}
