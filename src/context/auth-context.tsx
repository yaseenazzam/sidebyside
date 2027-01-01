import { createContext, use, useEffect, useState, type PropsWithChildren } from 'react';

import { AUTH_STORAGE_KEY, supabase } from '@/lib/supabase';
import { readStoredUser, type SignedInUser } from '@/utils/auth';

const AuthContext = createContext<SignedInUser | null>(null);

function getStoredUser() {
  return readStoredUser(globalThis.localStorage?.getItem(AUTH_STORAGE_KEY));
}

/**
 * Uses the sign-in saved on the device, not the one Supabase reports. With an
 * expired token and no signal, Supabase takes about 25 seconds and then reports
 * no user, although they are still signed in. It deletes the saved copy only
 * when they sign out or the server rejects them.
 */
export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState(getStoredUser);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange(() => setUser(getStoredUser()));
    return () => data.subscription.unsubscribe();
  }, []);

  return <AuthContext value={user}>{children}</AuthContext>;
}

/** The signed-in user, or null. */
export function useUser(): SignedInUser | null {
  return use(AuthContext);
}
