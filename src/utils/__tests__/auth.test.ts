import { AuthRetryableFetchError } from '@supabase/supabase-js';

import type { SessionParticipant } from '../../types/session';
import { canUseApp, getSignInErrorMessage, isRateLimited, readStoredUser } from '../auth';

describe('readStoredUser', () => {
  const user = { id: 'user-a', email: 'a@example.com' };

  test('reads the user whether or not the token has expired', () => {
    expect(readStoredUser(JSON.stringify({ expires_at: 9_999_999_999, user }))).toEqual(user);
    expect(readStoredUser(JSON.stringify({ expires_at: 1, user }))).toEqual(user);
  });

  test('allows a user without an email', () => {
    expect(readStoredUser('{"user":{"id":"user-a"}}')).toEqual({ id: 'user-a', email: null });
  });

  test.each([null, undefined, '', 'not json', 'null', '{}', '{"user":{}}', '{"user":{"id":1}}'])(
    'returns null for %p',
    (raw) => {
      expect(readStoredUser(raw)).toBeNull();
    }
  );
});

describe('canUseApp', () => {
  const runner = (status: SessionParticipant['status']): SessionParticipant => ({
    runnerId: 'user-a',
    sessionId: 'session',
    status,
    joinedAt: 0,
    startedAt: null,
    finishedAt: null,
    stats: { distanceKm: 0, paceSecondsPerKm: null },
  });

  test('is allowed when signed in', () => {
    expect(canUseApp('user-a', null)).toBe(true);
    expect(canUseApp('user-a', runner('not_started'))).toBe(true);
  });

  test('is locked when signed out without an active run', () => {
    expect(canUseApp(null, null)).toBe(false);
    expect(canUseApp(null, runner('not_started'))).toBe(false);
  });

  test('stays allowed when signed out during a run or before its result is closed', () => {
    expect(canUseApp(null, runner('running'))).toBe(true);
    expect(canUseApp(null, runner('finished'))).toBe(true);
  });
});

describe('getSignInErrorMessage', () => {
  test.each([
    [{ code: 'otp_expired' }, /wrong or has expired/],
    [new AuthRetryableFetchError('Network request failed', 0), /internet connection/],
    // Supabase uses the same error type when its server fails, such as with bad email settings.
    [new AuthRetryableFetchError('Error sending email', 500), /Something went wrong/],
    [new AuthRetryableFetchError('Unavailable', 503), /Something went wrong/],
    [{ code: 'over_email_send_rate_limit' }, /Too many attempts/],
    [{ code: 'over_request_rate_limit' }, /Too many attempts/],
    [{ code: 'email_address_invalid' }, /email address/],
    [{ code: 'validation_failed' }, /email address/],
    [{ code: 'unexpected_failure' }, /Something went wrong/],
    [new Error('unknown'), /Something went wrong/],
    [null, /Something went wrong/],
  ])('explains %p', (error, expected) => {
    expect(getSignInErrorMessage(error)).toMatch(expected);
  });

  test('only rate limits count as rate limits', () => {
    expect(isRateLimited({ code: 'over_email_send_rate_limit' })).toBe(true);
    expect(isRateLimited({ code: 'otp_expired' })).toBe(false);
    expect(isRateLimited(null)).toBe(false);
  });
});
