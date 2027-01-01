# Milestone 1 Plan — Authentication & Database

## Goal

Runners sign in with an emailed code, and the database that will hold shared runs exists with access rules that are tested. Creating, starting, and finishing a run still happens on the phone. Milestone 2 connects those screens to the database.

## Decisions

| Topic | Decision |
|---|---|
| Sign-in | A one-time code sent by email. No passwords. |
| Access | Sign-in is required to use the app. |
| No signal | A runner who has signed in before can always open the app and run offline. |
| Invite codes | Issued by the server and valid for 24 hours. |
| Completion | A shared run is complete when everyone who started has finished. It is worked out from start and finish times, not stored. |

The completion rule has a consequence: if one runner finishes before the other starts, the run is complete and the second runner cannot start in it.

## Before coding

These steps need the project owner:

1. Update local `main` and create a branch, for example `feature/auth-database`.
2. Create a Supabase project.
3. Set up an email provider and add its SMTP details in Supabase. New free projects cannot edit email templates on the built-in service, which also only reaches team members and sends 2 emails an hour.
4. In both the **Magic link or OTP** and **Confirm sign up** templates, replace the link with `{{ .Token }}`. New runners receive the second one, so changing only the first would break sign-up.
5. Approve the new packages: `@supabase/supabase-js`, `expo-sqlite`, and `@electric-sql/pglite` (development only).

## Steps

### 1. Database tables and access rules

**File:** `supabase/migrations/<timestamp>_sessions.sql`

| Table | Columns | Rules |
|---|---|---|
| `running_sessions` | `id`, `host_id`, `visibility`, `created_at` | `visibility` is `open` or `closed`, and defaults to `closed`. `host_id` becomes null if the host's account is deleted. |
| `session_invites` | `session_id`, `code`, `expires_at` | One code per session, unique, six characters from the existing invite alphabet, stored without the hyphen. Expires 24 hours after creation by default. |
| `session_participants` | `session_id`, `runner_id`, `slot`, `joined_at`, `started_at`, `finished_at` | `slot` is 1 or 2 and unique within a session. A runner appears once per session. A finish time requires a start time. |

- **Invite codes have their own table.** Access rules work on whole rows, so a code stored on the session would leak once open sessions can be listed.
- **The two-runner limit is the `slot` rule.** Two people joining at the same moment cannot both get in.
- **Finish time may be earlier than start time.** The phone's clock can move back during a run, and the app already shows that as 0. Rejecting it would lose the run.
- **Status is not stored.** It follows from the two times.
- **Deleting an account** removes that runner's participant rows. The partner keeps the session and their own times.

Access rules:

- Turn on row level security for all three tables.
- Revoke every permission from `public`, `anon`, and `authenticated`, then grant only `select` to `authenticated`. Supabase may grant more by default, and row level security does not cover `truncate`.
- Participants can read their sessions and everyone in them. Only the host can read the invite.
- Look up membership through a `security definer` function in a `private` schema with an empty `search_path`. A policy that reads its own table would recurse.
- The app cannot write to these tables. Milestone 2 adds server functions for that.

### 2. Database tests

**Files:** `supabase/tests/access.mjs`, `supabase/tests/auth-stub.sql`, `package.json`

- Add the script `"test:db": "node --test supabase/tests/access.mjs"`.
- The test applies the real migration to PGlite, which is Postgres running inside Node. Docker is not needed. The stub supplies the `auth.users` table, `auth.uid()`, and roles that Supabase normally provides, including its broad default grants.
- These tests stay outside Jest, which cannot load PGlite.

### 3. Supabase client

**Files:** `src/lib/supabase.ts`, `.env.example`, `app.json`

- Install with `npx expo install @supabase/supabase-js expo-sqlite`.
- Follow the [Expo Supabase guide](https://docs.expo.dev/guides/using-supabase/): saved sign-in through `expo-sqlite/localStorage/install`, and token refresh only while the app is in the foreground.
- Set a fixed `storageKey`, which step 4 reads.
- Pass `globalThis.localStorage` as the storage. A bare `localStorage` would crash the starter's web server rendering, where it does not exist.
- If either environment variable is missing, throw an error that points to `.env.example`.
- Set `android.allowBackup` to `false`, so sign-in tokens are not copied into phone backups.
- Only the project URL and publishable key go in the app. Never add a secret key.

### 4. Signed-in state

**Files:** `src/utils/auth.ts`, `src/context/auth-context.tsx`

- `readStoredUser(raw)` returns the user's ID and email from the saved sign-in, or null if it is missing or unreadable.
- `AuthProvider` reads it at launch and again after every Supabase auth event. It ignores the user that the event itself reports.
- The screen never waits for `getSession()`.

This matters offline. With an expired token and no signal, Supabase takes about 25 seconds and then reports no user, although the sign-in is still saved. Supabase deletes the saved copy only when the server rejects it or the runner signs out.

### 5. Connect the current run to the account

**Files:** `src/context/session-context.tsx`, `src/context/__tests__/session-context.test.ts`

- `SessionProvider` receives `userId` as a prop, so its tests do not need Supabase.
- Replace `LOCAL_RUNNER_ID`. New sessions use the signed-in user as `hostId`, and run actions apply to `session.hostId`. A run therefore keeps its owner even if the account changes while it is active.
- `createRun` does nothing when nobody is signed in.
- When the user changes, discard a run that has not started and belongs to someone else. Keep running and finished ones.

### 6. Sign-in and account screens

**Files:** `src/app/sign-in.tsx`, `src/app/account.tsx`, `src/app/index.tsx`, `src/app/_layout.tsx`, `src/utils/auth.ts`

Sign-in:

- Enter an email, then the code. Trim spaces from both. Do not assume a code length.
- Disable each button while its request is in progress.
- Allow another code after 60 seconds, and allow going back to change the email.
- Show a clear message for a wrong or expired code, no connection, and too many requests. After too many requests, still show the code field, because an earlier code may have arrived.

Account, opened from Home:

- Shows the email and a Sign out button.
- Sign out is unavailable while a run is in progress. Otherwise it clears the current run and signs out this phone only.
- Leave the app's screens at once and show "Signing out…" until it finishes, so no run can start in between. Offline with an expired token this takes about 25 seconds. Supabase then returns a network error although sign-out worked, so check the saved sign-in instead of the error.

Navigation:

- `canUseApp(userId, runner)` is true when someone is signed in, or when a run is running or finished. Being signed out by the server never interrupts a run. Sign-in appears after the runner presses Done.
- Wrap the existing screens in `Stack.Protected` with that rule, and `sign-in` with its opposite.
- List `live` and `explore` inside the protected group. Expo Router leaves unlisted screens open to deep links. Turn off its built-in `_sitemap` page in `app.json` for the same reason.

### 7. Documentation

**Files:** `README.md`, `docs/architecture.md`, `docs/development-log.md`

Add Supabase and `.env` setup, the new test command, the data model, and the decisions above.

## Tests

### Database (`npm run test:db`)

| Case | Expected |
|---|---|
| Host reads | Session, both participants, and invite |
| Guest reads | Session and both participants, but no invite |
| Signed-in stranger reads | Nothing |
| Signed-out visitor reads | Permission denied |
| Any of them inserts, updates, deletes, or truncates | Permission denied |
| Third runner, or the same slot taken twice | Rejected |
| Finish without a start | Rejected |
| Finish time earlier than start time | Accepted |
| Host's account deleted | Guest still sees the session and their own times |
| New invite | Expires after 24 hours |

### App (`npm test`)

| Case | Expected |
|---|---|
| Saved sign-in is valid, expired, missing, or unreadable | User, user, null, null |
| Signed out with no run, or a run not started | App locked |
| Signed out with a run running or finished | App available |
| User changes with a run not started | Run discarded |
| User changes with a run running or finished | Run kept, and it can still be finished |
| Same user signs in again | Run kept |
| Each sign-in error, including an unknown one | Its own message, or a general one |

The existing session tests must still pass with a user ID in place of `local-runner`.

### On an iPhone and an Android device

1. Sign up with a new email, sign out, and sign back in. This covers both email templates.
2. Close the app, wait over an hour, turn on airplane mode, and reopen it. Home appears at once and a run can be completed.
3. Start a run, delete the test user in Supabase, and wait for the token to expire. The run continues, and sign-in appears after Done.
4. Open `sidebyside://live` while signed out. Sign-in appears.
5. Request the tables from the hosted project with only the publishable key. Access is denied. This confirms that the real project matches the local tests.

Finish with `npx tsc --noEmit`, `npx expo lint`, and `npx expo-doctor`.

## Not included

- **Milestone 2:** saving runs online, joining, and issuing invite codes. The server functions must limit code guesses, give the same answer for wrong and expired codes, refuse sessions whose host is gone, and lock the session while checking completion so that one runner cannot start as the other finishes.
- **Milestone 3:** distance and pace columns, and live updates.
- **Before an app store release:** account deletion inside the app.
- **Display names:** the partner is still shown as "Partner".
- **Existing limits:** closing the app fully still loses the current run, and changing the phone's clock still affects run time.
