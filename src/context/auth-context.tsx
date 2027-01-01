import { createContext, use, useEffect, useState, type PropsWithChildren } from 'react';

import { AUTH_STORAGE_KEY, supabase } from '@/lib/supabase';
import { readStoredUser, type SignedInUser } from '@/utils/auth';

interface AuthContextValue {
  /** The signed-in user, or null. Also null while signing out. */
  user: SignedInUser | null;
  isSigningOut: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function getStoredUser() {
  return readStoredUser(globalThis.localStorage?.getItem(AUTH_STORAGE_KEY));
}

/**
 * Calls back with the user after every sign-in change.
 *
 * Uses the sign-in saved on the device, not the one Supabase reports. With an
 * expired token and no signal, Supabase takes about 25 seconds and then reports
 * no user, although they are still signed in. It deletes the saved copy only
 * when they sign out or the server rejects them.
 */
export function onStoredUserChange(callback: (user: SignedInUser | null) => void) {
  const { data } = supabase.auth.onAuthStateChange(() => callback(getStoredUser()));
  return () => data.subscription.unsubscribe();
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState(getStoredUser);
  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => onStoredUserChange(setUser), []);

  async function signOut() {
    setIsSigningOut(true);
    try {
      // The result is ignored: offline it is an error even though signing out worked.
      await supabase.auth.signOut({ scope: 'local' });
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    // Signing out can take 25 seconds offline, so leave the app's screens at once.
    <AuthContext value={{ user: isSigningOut ? null : user, isSigningOut, signOut }}>
      {children}
    </AuthContext>
  );
}

export function useAuth(): AuthContextValue {
  const value = use(AuthContext);

  if (value === null) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return value;
}
