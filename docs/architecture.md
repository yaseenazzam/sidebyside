# SideBySide — Software Architecture

## 1. Overview

SideBySide is a mobile application that allows two runners in different locations to participate in a shared running session.

Unlike traditional group-running applications, SideBySide does not require participants to follow the same route, maintain the same pace, or start and finish simultaneously.

The application aims to create a sense of companionship through synchronized running statistics, session status updates, and preset encouragement messages.

This document describes the application's architecture, core data models, and important engineering decisions. It will evolve as the project develops.

## 2. Technology Stack

| Component | Technology | Status |
|---|---|---|
| Mobile application | React Native | Implemented |
| Development framework | Expo | Implemented |
| Programming language | TypeScript | Implemented |
| Navigation | Expo Router | Implemented |
| Authentication | Supabase Auth | Implemented |
| Database | PostgreSQL (Supabase) | Tables and access rules designed |
| Real-time communication | Supabase Realtime | Planned |
| Version control | Git and GitHub | Implemented |

The app uses Supabase for sign-in only. Sessions are not saved to the database yet.

## 3. High-Level Architecture

SideBySide will use a client-server architecture.

### Mobile Application

The React Native application will be responsible for:

- Rendering the user interface.
- Creating and joining running sessions.
- Managing local running activity.
- Collecting running statistics.
- Displaying the partner's synchronized statistics.
- Sending and receiving preset encouragement messages.

### Backend (Planned)

The backend will be responsible for:

- Creating and managing shared sessions.
- Identifying session participants.
- Validating and processing session updates.
- Synchronizing participant status and statistics.
- Managing session completion.
- Enforcing access control.

### Database (Planned)

The database will persist relevant information about running sessions and participants.

The tables and access rules are in `supabase/migrations/` and described in section 5.

## 4. Application Navigation

The application currently uses Expo Router with stack-based navigation.

### Current Screens

| Screen | Route | Purpose |
|---|---|---|
| Home | `/` | Entry point with Create Run and Join Run buttons |
| Create Run | `/create` | Set up a session: open or closed, invite, start |
| Run | `/run` | Run timer, finish, and final time |
| Join Run | `/join` | Placeholder for joining an existing session |
| Sign In | `/sign-in` | Enter an email, then the code sent to it |
| Account | `/account` | Signed-in email and sign out |
| Live Preview | `/live` | Running screen with sample data, not connected to a session |

### Relevant Files

- `src/app/_layout.tsx` — Root navigation configuration.
- `src/app/index.tsx` — Home screen.
- `src/app/create.tsx` — Create Run screen.
- `src/app/run.tsx` — Run screen.
- `src/context/session-context.tsx` — Active session shared between screens.
- `src/utils/session.ts` — Session rules as pure functions.
- `src/app/join.tsx` — Join Run screen.
- `src/app/sign-in.tsx` and `src/app/account.tsx` — Sign-in and account screens.
- `src/context/auth-context.tsx` — The signed-in user.
- `src/utils/auth.ts` — Sign-in rules as pure functions.
- `src/lib/supabase.ts` — Supabase client.

Session creation works locally on one device. Joining has not yet been implemented.

## 5. Core Data Model

The core domain consists of three models, defined in `src/types/session.ts`.

### RunningSession

Represents a shared running session involving up to two participants.

Responsibilities include:

- Identifying the session.
- Recording when the session was created.
- Tracking session membership.
- Identifying the host and holding the invite code.
- Recording whether the session is open or closed.

### SessionParticipant

Represents an individual runner's participation in a shared session.

Responsibilities include:

- Identifying the runner.
- Recording when the runner joined.
- Tracking individual running status.
- Recording individual start and finish times.
- Associating the runner with their running statistics.

**Key design principle:** Session membership and individual running activity are separate concepts.

A runner may join a session without immediately starting their run. Similarly, one runner may finish while the other continues running.

### RunningStats

Represents statistics associated with an individual runner's activity.

Fields:

- `distanceKm`: distance traveled.
- `paceSecondsPerKm`: pace, or `null` when unknown.

Elapsed time is not stored. `calculateElapsedTime()` derives it from the participant's start and finish times. Distance and pace are not yet measured.

### Database Tables

| Table | Holds |
|---|---|
| `running_sessions` | Host, visibility, and creation time |
| `session_invites` | Invite code and when it expires |
| `session_participants` | Each runner's place, and their join, start, and finish times |

Participants can read their own sessions and everyone in them. Only the host can read the invite. The app cannot write to these tables: server functions will do that in Milestone 2.

Participant status is not stored, because it follows from the start and finish times. Distance and pace columns will be added in Milestone 3.

## 6. Session Lifecycle

### Implemented

Each participant moves through `not_started` → `running` → `finished`. Repeated or out-of-order transitions are ignored. The host chooses open or closed while `not_started`. The app holds one active session with only the local runner.

The shared session has no status of its own. It will count as complete once everyone who started has finished (Decision 009).

### Target Behavior

The application must support the following behavior:

1. Runner A creates a session.
2. Runner A may begin running.
3. Runner B joins the existing session.
4. Runner B begins running independently.
5. Both runners receive relevant session and activity updates.
6. Either runner may finish before the other.
7. The shared session eventually completes.

An important architectural requirement is that a shared session's lifecycle must not force both runners to start or finish simultaneously.

## 7. Real-Time Synchronization (Planned)

The application will require real-time communication between participants.

The intended flow is:

1. The mobile application collects or updates local running statistics.
2. Relevant updates are sent to the backend.
3. The backend validates and processes the updates.
4. The partner's application receives synchronized information.
5. The user interface displays the updated data.

Future design decisions will include update frequency, reconnect behavior, and handling temporary network failures.

## 8. Privacy and Security

Location privacy is a central requirement.

The initial application should allow runners to share progress without exposing their exact running locations to their partners.

Design principles include:

- Do not expose precise GPS coordinates to session partners.
- Share only the information required for the companionship experience.
- Validate access to shared sessions.
- Avoid exposing private session data to unauthorized users.
- Test shared sessions with consenting participants before introducing public matching.

Sign-in uses emailed codes, and database access rules limit each session to its participants. Android backups are turned off so that sign-in tokens stay on the phone.

## 9. Architecture Decisions

### Decision 001 — React Native and TypeScript

**Decision:** Use React Native with TypeScript for mobile development.

**Rationale:**
- Supports cross-platform mobile development.
- Encourages explicit data types and interfaces.
- Provides experience with modern mobile application architecture.

### Decision 002 — Expo Router

**Decision:** Use Expo Router for navigation.

**Rationale:**
- Provides file-based routing.
- Integrates with the existing Expo project.
- Supports typed navigation paths.

### Decision 003 — Independent Participant State

**Decision:** Model individual participant activity separately from the shared session.

**Rationale:**
- Participants can start at different times.
- Participants can finish independently.
- Each runner maintains their own statistics.
- Shared session state does not need to represent every runner's activity.

**Status:** Implemented in `SessionParticipant`.

### Decision 004 — Local Running Activity Tracking

**Decision:** Running activity will be tracked locally on the runner's device, independently of backend connectivity.

**Rationale:**
- Runners should be able to continue their activity without an internet connection.
- Elapsed running time should continue increasing during temporary network interruptions.
- The backend is responsible for synchronizing statistics between participants, not controlling the local running timer.

**Future considerations:**
- Synchronization after reconnection.
- Indicating stale statistics to the partner.
- Handling application suspension or termination.
- Supporting paused runs in a future version.

### Decision 005 — Open and Closed Sessions

**Decision:** The host chooses who can join before starting. A closed session accepts only people with the host's invite. An open session can be found and joined by any SideBySide user. Sessions are closed by default, and the choice locks once the host starts.

**Delivery order:** Joining closed sessions comes first. Open session discovery follows once its safety requirements are met.

**Rationale:**
- A closed default means nobody is made discoverable by accident.
- Locking the choice keeps access rules stable during a run.

**Current limits:**
- The choice is stored locally and is not enforced. Enforcement needs a backend.
- Invite codes are local placeholders, not secrets. The backend must issue and validate them.
- Before open sessions go live, they need accounts, blocking and reporting, and listings that never reveal location.

### Decision 006 — Active Session in React Context

**Decision:** Keep the one active session in a React Context, with its rules in pure functions.

**Rationale:**
- No extra dependency is needed for a single session.
- Screens only use `useSession()`, so a backend can be added behind it.

**Trade-off:** The session is held in memory and is lost if the app is fully closed.

### Decision 007 — Emailed Codes and Required Sign-In

**Decision:** Runners sign in with a one-time code sent by email, and must sign in to use the app.

**Rationale:**
- There are no passwords to store or reset.
- Every run belongs to an account from the start.

**Trade-off:** Email delivery depends on an outside provider.

### Decision 008 — Trust the Saved Sign-In

**Decision:** The app treats the sign-in saved on the phone as the truth, not the user that Supabase reports. A run in progress, or a result not yet closed, stays on screen even if the runner is signed out.

**Rationale:**
- With an expired token and no signal, Supabase takes about 25 seconds and then reports no user. Runners would be locked out.
- Supabase deletes the saved sign-in only when the runner signs out or the server rejects it.

**Trade-off:** Signing out offline with an expired token also takes about 25 seconds.

### Decision 009 — Invites and Completion

**Decision:** Invite codes are issued by the server and last 24 hours. A shared session is complete when everyone who started has finished.

**Trade-off:** If one runner finishes before the other starts, the session is complete and the second runner cannot start in it.

**Status:** The expiry is in the database. Milestone 2 will issue codes and enforce completion.

## 10. Current Implementation Status

### Completed

- Initial Expo and TypeScript project setup.
- Git and GitHub repository configuration.
- Home screen with Create Run and Join Run buttons.
- Stack navigation between screens.
- Running session data model and participant state.
- Local session creation, open or closed choice, invite sharing, start, and finish.
- Live running preview with sample data.
- Sign-in with emailed codes.
- Database tables, access rules, and their tests.
- Automated testing of core session logic.
- Initial navigation testing on a physical iPhone.

### Planned

- Session joining and open session discovery.
- Saving sessions to the database.
- Real-time participant synchronization.
- Running statistics collection.
- Preset encouragement messages.
- Error handling and reconnect behavior.

## 11. Open Design Questions

The following questions will be addressed during development:

- How should disconnected participants be handled?
- Which running statistics should be synchronized?
- How frequently should statistics be updated?

---

*This document will be updated as architectural decisions are implemented, tested, and reviewed.*