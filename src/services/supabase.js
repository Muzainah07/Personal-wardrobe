import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import { configProblem, isSupabaseConfigured, supabaseConfig } from '../config/env';
import { AppError } from '../utils/errors';

let client = null;

/**
 * Returns the single shared Supabase client. Only the public (publishable / anon)
 * key is ever used here; row level security protects the data.
 */
export function getSupabase() {
  if (!isSupabaseConfigured) {
    throw new AppError(configProblem || 'Supabase is not configured.', { code: 'NOT_CONFIGURED' });
  }
  if (!client) {
    client = createClient(supabaseConfig.url, supabaseConfig.key, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });

    if (Platform.OS !== 'web') {
      // Refresh tokens only while the app is in the foreground.
      AppState.addEventListener('change', (state) => {
        if (state === 'active') client.auth.startAutoRefresh();
        else client.auth.stopAutoRefresh();
      });
    }
  }
  return client;
}

export { isSupabaseConfigured, configProblem };
