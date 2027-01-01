import 'expo-sqlite/localStorage/install';

import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error('Supabase is not configured. Copy .env.example to .env.local and fill it in.');
}

/** Where the signed-in user is saved on this device. */
export const AUTH_STORAGE_KEY = 'sidebyside-auth';

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    // Undefined while the web build renders on a server.
    storage: globalThis.localStorage,
    storageKey: AUTH_STORAGE_KEY,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Only refresh the sign-in while the app is being used.
AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});
