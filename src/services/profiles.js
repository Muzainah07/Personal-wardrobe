import { DEFAULT_SORT } from '../constants/sorting';
import { clean } from '../utils/format';
import { unwrap } from '../utils/errors';
import { getSupabase } from './supabase';

export async function fetchProfile(userId) {
  const supabase = getSupabase();
  const existing = unwrap(
    await supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    'Could not load your profile.',
  );
  if (existing) return existing;

  // The signup trigger normally creates the row; this is a safety net.
  return unwrap(
    await supabase.from('profiles').insert({ id: userId }).select('*').single(),
    'Could not create your profile.',
  );
}

export async function saveProfile(userId, { displayName, onboardingCompleted } = {}) {
  const patch = {};
  if (displayName !== undefined) patch.display_name = clean(displayName);
  if (onboardingCompleted !== undefined) patch.onboarding_completed = Boolean(onboardingCompleted);

  return unwrap(
    await getSupabase().from('profiles').update(patch).eq('id', userId).select('*').single(),
    'Could not save your profile.',
  );
}

export const DEFAULT_PREFERENCES = {
  style_tags: [],
  favorite_colors: [],
  default_sort: DEFAULT_SORT,
};

export async function fetchPreferences(userId) {
  const row = unwrap(
    await getSupabase().from('user_preferences').select('*').eq('user_id', userId).maybeSingle(),
    'Could not load your preferences.',
  );
  return row || { user_id: userId, ...DEFAULT_PREFERENCES };
}

export async function savePreferences(userId, { styleTags, favoriteColors, defaultSort }) {
  return unwrap(
    await getSupabase()
      .from('user_preferences')
      .upsert(
        {
          user_id: userId,
          style_tags: styleTags,
          favorite_colors: favoriteColors,
          default_sort: defaultSort,
        },
        { onConflict: 'user_id' },
      )
      .select('*')
      .single(),
    'Could not save your preferences.',
  );
}
