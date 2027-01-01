# SideBySide

**A real-time virtual running companionship app.**

## Overview

SideBySide is a mobile application designed to help runners feel connected while running in different locations.

Unlike traditional group runs, participants can maintain independent routes, paces, and start times while sharing live progress and encouragement.

The goal is to make running together possible without requiring runners to be physically together.

## MVP Features

The initial MVP will support running sessions between two participants. Closed (invite-only) sessions come first, followed by open sessions that other SideBySide users can find.

Planned capabilities include:

- **Shared Sessions:** Create and join open or closed running sessions.
- **Independent Running:** Participants can start and finish at different times.
- **Live Statistics:** Share running distance, pace, and session status.
- **Encouragement:** Send preset encouragement messages.
- **Location Privacy:** Share running progress without exposing precise GPS coordinates to other participants.
- **Connection Reliability:** Continue local running activity during temporary network interruptions.

## Tech Stack

### Mobile Development
- React Native
- Expo
- Expo Router
- TypeScript

### Testing & Development
- Jest
- jest-expo
- ESLint
- Git & GitHub

### Backend
- Supabase Auth
- PostgreSQL (Supabase)
- Real-time synchronization (planned)

## Development Status

**Current Stage: Authentication & Database**

### Implemented

- Initialized the React Native application using Expo and TypeScript.
- Developed a home screen with Create Run and Join Run buttons.
- Implemented stack-based navigation using Expo Router.
- Built a local Create Run flow: create a session, choose open or closed, share an invite code, start, and finish.
- Added sign-in with a one-time code sent by email. Runners who have signed in can still open the app and run without a signal.
- Designed the database tables and access rules for shared sessions. The app does not use them yet.
- Created a placeholder screen for joining.
- Added a live running preview that uses sample data.
- Designed TypeScript interfaces for `RunningSession`, `SessionParticipant`, and `RunningStats`.
- Implemented an elapsed-time calculation function supporting independent running start and finish times.
- Configured Jest for automated unit testing.
- Implemented unit tests covering session rules, participant states, and edge cases.
- Verified the application navigation on a physical iPhone.

### Planned

- Joining a session from another device, and listing open sessions.
- Saving the active session so it survives closing the app.
- Saving sessions to the database.
- Real-time participant status and statistics synchronization.
- On-device running activity and GPS tracking.
- Preset encouragement messages.
- Network reconnection and synchronization handling.
- Session access controls and location privacy protections.

**Note:** Sessions exist only on the device that created them. Invite codes cannot be used to join yet, open sessions are not listed anywhere, and live synchronization and GPS tracking are not yet functional.

## Getting Started

### Prerequisites

- Node.js
- npm
- Expo Go or a supported mobile simulator
- A Supabase project with custom SMTP, which is needed to email sign-in codes

### Installation

Clone the repository and install dependencies:

```bash
git clone https://github.com/yaseenazzam/sidebyside.git
cd sidebyside
npm install
```

Connect your Supabase project:

1. Copy `.env.example` to `.env.local` and add your project URL and publishable key. Never add a secret key.
2. Apply the files in `supabase/migrations/` to the project.
3. In Supabase, set up custom SMTP. In both the **Magic link or OTP** and **Confirm sign up** email templates, replace the link with `{{ .Token }}`.

Start the Expo development server:

```bash
npx expo start
```

Follow the terminal instructions to launch the application on a supported device or simulator.

## Testing

SideBySide uses Jest for automated unit testing, TypeScript for static type checking, and ESLint for code quality.

### Run Unit Tests

```bash
npm test -- --runInBand
```

### Run Database Tests

These apply the real migrations to Postgres running inside Node, so Docker is not needed.

```bash
npm run test:db
```

### Run TypeScript Checks

```bash
npx tsc --noEmit
```

### Run ESLint

```bash
npx expo lint
```

### Current Test Coverage

Unit tests cover:

- **Elapsed time:** running, not started, finished, missing start time, and negative durations.
- **Session rules:** closed by default, visibility locked after the host starts, and start and finish times recorded once.
- **Active session state:** repeated creation keeps the existing session, and clearing allows a new one.
- **Sign-in:** reading the saved sign-in, when the app is locked, and error messages.
- **Formatting:** invite codes and run times.

Database tests cover who can read each table, that the app cannot write to them, the two-runner limit, invite expiry, and account deletion.

Screens are not covered by automated tests yet.

## Architecture

SideBySide is being designed around a client-server architecture with independent participant state management.

The application separates:

- **Running Sessions:** Shared running experiences.
- **Session Participants:** Individual runner identity, lifecycle, and timestamps.
- **Running Statistics:** Distance and pace information.

Individual running activity is intended to operate independently of backend connectivity, allowing participants to continue running during temporary network interruptions.

For architecture decisions and design details, see [docs/architecture.md](docs/architecture.md).

## Roadmap

- **Milestone 0 — Project Setup:** Initialize the Expo application, configure GitHub, and document the architecture.
- **Milestone 1 — Authentication & Database:** Implement user authentication, design the PostgreSQL schema, and configure Supabase security policies.
- **Milestone 2 — Session Management:** Enable users to create, join, start, and finish closed running sessions independently, then add discovery of open sessions once accounts, blocking, and reporting are in place.
- **Milestone 3 — Real-Time Communication:** Synchronize participant status, running statistics, and preset encouragement messages.
- **Milestone 4 — GPS Tracking:** Implement on-device distance and pace calculations while protecting users' location privacy.
- **Milestone 5 — Testing & Reliability:** Handle disconnections, background tracking, and edge cases. Expand automated tests and validate the application on physical devices.
- **Milestone 6 — Portfolio Release:** Polish the UI, finalize documentation, and prepare a working demonstration.

## Development Documentation

The project includes technical documentation describing architectural decisions, development progress, and implementation details.

- [Architecture](docs/architecture.md)
- [Development Log](docs/development-log.md)

---

**Project Status:** Active Development

SideBySide is being developed as a software engineering portfolio project, with an emphasis on mobile development, real-time communication, reliable application logic, and maintainable software architecture.
