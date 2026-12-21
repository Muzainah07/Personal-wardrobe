/**
 * Pure helpers that check the Supabase settings from the environment.
 * Kept free of React Native imports so they can be unit tested.
 */

const PLACEHOLDER_HINTS = ['YOUR-', 'your-project', 'YOUR_', 'xxxx', 'example.supabase'];

function looksLikePlaceholder(value) {
  const lower = String(value).toLowerCase();
  return PLACEHOLDER_HINTS.some((hint) => lower.includes(hint.toLowerCase()));
}

/** Decodes the payload of a JWT without verifying it. Returns null on failure. */
export function decodeJwtPayload(token) {
  try {
    const part = String(token).split('.')[1];
    if (!part) return null;
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    let json;
    if (typeof atob === 'function') {
      json = atob(padded);
    } else if (typeof Buffer !== 'undefined') {
      json = Buffer.from(padded, 'base64').toString('utf8');
    } else {
      return null;
    }
    return JSON.parse(json);
  } catch {
    return null;
  }
}

/** True when the key is a Supabase secret / service-role key (must never be in the app). */
export function isSecretKey(key) {
  const value = String(key || '').trim();
  if (value.startsWith('sb_secret_')) return true;
  const payload = decodeJwtPayload(value);
  return Boolean(payload && payload.role === 'service_role');
}

/**
 * Returns null when the configuration looks usable, otherwise a short
 * human-readable problem description.
 */
export function getConfigProblem(url, key) {
  const cleanUrl = String(url || '').trim();
  const cleanKey = String(key || '').trim();

  if (!cleanUrl || !cleanKey) {
    return 'Supabase is not configured yet. The URL and the publishable key are missing.';
  }
  if (looksLikePlaceholder(cleanUrl) || looksLikePlaceholder(cleanKey)) {
    return 'The Supabase values are still the placeholders from .env.example. Replace them with your own.';
  }
  if (!/^https?:\/\//i.test(cleanUrl)) {
    return 'EXPO_PUBLIC_SUPABASE_URL must start with https://';
  }
  if (isSecretKey(cleanKey)) {
    return 'A secret / service_role key was detected. It must NEVER be used in a mobile app. Use the publishable (or anon) key instead.';
  }
  return null;
}
