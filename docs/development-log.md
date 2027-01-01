## November 17, 2026 — Initial Setup

- Initialized Expo SDK 58 with React Native and TypeScript.
- Configured GitHub repository and project documentation.
- Set up ESLint and resolved initial static analysis errors.
- Verified TypeScript and ESLint checks pass.
- Successfully launched the application on a physical iPhone.

Next: Replace Expo starter UI with the SideBySide home screen.

## November 21, 2026 — Session Data Models and Unit Testing

### Completed
- Designed `SessionParticipant` and `RunningStats` TypeScript interfaces.
- Implemented `calculateElapsedTime()` to calculate individual running duration.
- Configured Jest with Expo.
- Implemented five unit tests covering running states and edge cases.
- Verified TypeScript, ESLint, and Jest checks.

### Technical Decisions
- Participant lifecycle state is separate from running statistics.
- Elapsed running time is calculated rather than stored redundantly.
- Running duration is designed to continue independently of backend connectivity.
- Time calculations use millisecond timestamps and return seconds.

### What I Learned
- TypeScript interfaces, union types, and nullable values.
- Interface composition.
- Pure functions and separation of business logic from UI.
- Automated unit testing using Jest.
- Testing edge cases and interpreting development-tool warnings.

### Next Steps
- Design the shared `RunningSession` model.
- Define session lifecycle rules and transitions.
- Begin implementing session creation logic.

## December 31, 2026 — Local Create Run Flow

### Completed
- Added the `RunningSession` model and its rules for visibility, starting, and finishing.
- Built the setup and run screens, and shared the active session between screens.
- Added unit tests for session rules, active session state, invite codes, and time formatting.

### Technical Decisions
- Sessions are closed by default, and the open or closed choice locks when the host starts.
- Session rules are pure functions. IDs, times, and randomness are passed in so tests are repeatable.
- The active session lives in React Context, so it is lost if the app is fully closed.
- Finishing a run needs a one-second hold, and the result can't be dismissed for a second afterwards. Before this, a double tap on Finish also pressed Done and lost the result.
- The hold is timed in the app because the built-in long press cancels after 10 points of finger movement.
- The product is a mobile app. A website is not needed.

### Known Limitation
- Elapsed time uses the device clock, so changing the clock during a run gives a wrong time.

### Next Steps
- Add authentication and session tables.
- Make the Join screen work for closed sessions.
- Add open session discovery once its safety requirements are met.

## January 1, 2027 — Authentication and Database

### Completed
- Added sign-in with emailed codes, an account screen, and sign out.
- Connected the active run to the signed-in user.
- Designed the session, invite, and participant tables with their access rules.
- Added tests that apply the real migration to Postgres running inside Node.

### Technical Decisions
- The app trusts the sign-in saved on the phone, because Supabase reports no user when the token has expired and there is no signal.
- Being signed out never interrupts a run.
- Invite codes have their own table, since access rules apply to whole rows.
- The app can read the tables but not write to them.

### Next Steps
- Test sign-in and offline use on real devices.
- Add server functions for creating, joining, starting, and finishing sessions.
- Make the Join screen work for closed sessions.
