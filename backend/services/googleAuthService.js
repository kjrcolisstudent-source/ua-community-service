import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { CONFIG } from '../config.js';

const GOOGLE_JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const JWKS_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

let cachedJwks = null;
let cachedAt = 0;

async function fetchGoogleJwks(forceRefresh = false) {
  if (!forceRefresh && cachedJwks && Date.now() - cachedAt < JWKS_CACHE_TTL_MS) {
    return cachedJwks;
  }

  const res = await fetch(GOOGLE_JWKS_URL);
  if (!res.ok) {
    throw new Error(`Failed to fetch Google JWKS (${res.status})`);
  }
  const data = await res.json();
  if (!Array.isArray(data.keys)) {
    throw new Error('Invalid Google JWKS response');
  }
  cachedJwks = data.keys;
  cachedAt = Date.now();
  return cachedJwks;
}

/**
 * Verifies a Google Identity Services ID token (JWT) against Google's JWKS.
 * Supports optional overrides for deterministic unit testing.
 */
export async function verifyGoogleIdToken(idToken, {
  clientId = CONFIG.GOOGLE_CLIENT_ID,
  keysOverride = null
} = {}) {
  if (!idToken || typeof idToken !== 'string') {
    throw new Error('Missing Google credential token');
  }
  if (!clientId) {
    throw new Error('Google Sign-In is not configured on the server (missing GOOGLE_CLIENT_ID)');
  }

  const decodedComplete = jwt.decode(idToken, { complete: true });
  if (!decodedComplete || !decodedComplete.header?.kid) {
    throw new Error('Invalid Google ID token format');
  }

  const kid = decodedComplete.header.kid;
  let keys = keysOverride || await fetchGoogleJwks(false);
  let jwk = keys.find(k => k.kid === kid);

  if (!jwk && !keysOverride) {
    keys = await fetchGoogleJwks(true);
    jwk = keys.find(k => k.kid === kid);
  }

  if (!jwk) {
    throw new Error('Unable to find matching Google signing key');
  }

  const publicKey = crypto.createPublicKey({ key: jwk, format: 'jwk' });
  const payload = jwt.verify(idToken, publicKey, {
    algorithms: ['RS256'],
    audience: clientId,
    issuer: ['https://accounts.google.com', 'accounts.google.com']
  });

  if (!payload.email || payload.email_verified !== true) {
    throw new Error('Google account email is not verified');
  }

  return payload;
}
