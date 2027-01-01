import type { SessionParticipant } from '@/types/session';

export interface SignedInUser {
  id: string;
  email: string | null;
}

/** Reads the user from the sign-in that Supabase saves on the device. */
export function readStoredUser(raw: string | null | undefined): SignedInUser | null {
  if (!raw) {
    return null;
  }

  try {
    const user = JSON.parse(raw)?.user;
    return typeof user?.id === 'string' ? { id: user.id, email: user.email ?? null } : null;
  } catch {
    return null;
  }
}

/** Signing in is required, but losing the sign-in never interrupts a run or hides its result. */
export function canUseApp(userId: string | null, runner: SessionParticipant | null): boolean {
  return userId !== null || (runner !== null && runner.status !== 'not_started');
}

type AuthFailure = { code?: unknown; name?: unknown; status?: unknown } | null | undefined;

export function isRateLimited(error: unknown): boolean {
  const code = (error as AuthFailure)?.code;
  return code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit';
}

export function getSignInErrorMessage(error: unknown): string {
  if (isRateLimited(error)) {
    return 'Too many attempts. If you already have a code, enter the latest one. Otherwise, try again in a few minutes.';
  }

  const failure = error as AuthFailure;

  // Server failures have the same name, but with an HTTP status.
  if (failure?.name === 'AuthRetryableFetchError' && failure.status === 0) {
    return "Couldn't connect. Check your internet connection and try again.";
  }

  switch (failure?.code) {
    // Supabase uses this one code for both wrong and expired codes.
    case 'otp_expired':
      return 'That code is wrong or has expired. Check it, or send a new one.';
    case 'email_address_invalid':
    case 'validation_failed':
      return "That email address doesn't look right. Check it and try again.";
    default:
      return 'Something went wrong. Please try again.';
  }
}
