import { onStoredUserChange } from '../auth-context';

let mockReportEvent: (event: string, session: unknown) => void;

jest.mock('@/lib/supabase', () => ({
  AUTH_STORAGE_KEY: 'auth',
  supabase: {
    auth: {
      onAuthStateChange: (callback: typeof mockReportEvent) => {
        mockReportEvent = callback;
        return { data: { subscription: { unsubscribe: () => {} } } };
      },
    },
  },
}));

let saved: string | null;
const onChange = jest.fn();

beforeEach(() => {
  saved = JSON.stringify({ user: { id: 'user-a', email: 'a@example.com' } });
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (key: string) => (key === 'auth' ? saved : null) },
  });
  onChange.mockClear();
  onStoredUserChange(onChange);
});

// Supabase reports this about 25 seconds after opening offline with an expired token.
test('stays signed in when Supabase reports no user but the sign-in is still saved', () => {
  mockReportEvent('INITIAL_SESSION', null);

  expect(onChange).toHaveBeenLastCalledWith({ id: 'user-a', email: 'a@example.com' });
});

test('signs out once Supabase has removed the saved sign-in', () => {
  saved = null;
  mockReportEvent('SIGNED_OUT', null);

  expect(onChange).toHaveBeenLastCalledWith(null);
});
