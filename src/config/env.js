import { getConfigProblem } from './validateConfig';

// Expo only inlines variables that are written out in full, so each one is
// referenced explicitly here. Both the new "publishable" key name and the
// legacy "anon" key name are accepted.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const supabaseConfig = {
  url: String(url || '').trim(),
  key: String(key || '').trim(),
};

export const configProblem = getConfigProblem(supabaseConfig.url, supabaseConfig.key);
export const isSupabaseConfigured = configProblem === null;

export const IMAGE_BUCKET = 'wardrobe-images';
export const SIGNED_URL_TTL_SECONDS = 60 * 60; // 1 hour
