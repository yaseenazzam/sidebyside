import { createContext, use, useReducer, type PropsWithChildren } from 'react';

import type { RunningSession, SessionParticipant, SessionVisibility } from '@/types/session';
import {
  createSession,
  finishParticipant,
  generateInviteCode,
  getParticipant,
  setVisibility,
  startParticipant,
} from '@/utils/session';

// Stands in for the signed-in user's ID until authentication exists.
const LOCAL_RUNNER_ID = 'local-runner';

// How long a finished run ignores being cleared, so that an extra tap while
// finishing cannot discard the result before it has been seen.
const RESULT_GUARD_MS = 1000;

type SessionAction =
  | { type: 'create'; session: RunningSession }
  | { type: 'setVisibility'; visibility: SessionVisibility }
  | { type: 'start'; nowMs: number }
  | { type: 'finish'; nowMs: number }
  | { type: 'clear'; nowMs: number };

export function sessionReducer(
  session: RunningSession | null,
  action: SessionAction
): RunningSession | null {
  if (action.type === 'create') {
    // Keep an existing session, so a double tap cannot replace it.
    return session ?? action.session;
  }

  if (session === null) {
    return null;
  }

  switch (action.type) {
    case 'setVisibility':
      return setVisibility(session, action.visibility);
    case 'start':
      return startParticipant(session, LOCAL_RUNNER_ID, action.nowMs);
    case 'finish':
      return finishParticipant(session, LOCAL_RUNNER_ID, action.nowMs);
    case 'clear': {
      const finishedAt = getParticipant(session, LOCAL_RUNNER_ID)?.finishedAt ?? null;
      // A negative value means the device clock moved back, so don't block then.
      const sinceFinishMs = finishedAt === null ? null : action.nowMs - finishedAt;
      const justFinished =
        sinceFinishMs !== null && sinceFinishMs >= 0 && sinceFinishMs < RESULT_GUARD_MS;

      return justFinished ? session : null;
    }
  }
}

interface SessionContextValue {
  /** The active session, held in memory only. Null when there isn't one. */
  session: RunningSession | null;
  /** This device's runner within the active session. */
  runner: SessionParticipant | null;
  createRun: () => void;
  changeVisibility: (visibility: SessionVisibility) => void;
  startRun: () => void;
  finishRun: () => void;
  /** Discards the session. Ignored for a moment after finishing a run. */
  clearRun: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: PropsWithChildren) {
  const [session, dispatch] = useReducer(sessionReducer, null);

  const value: SessionContextValue = {
    session,
    runner: session ? (getParticipant(session, LOCAL_RUNNER_ID) ?? null) : null,
    createRun: () => {
      const nowMs = Date.now();
      dispatch({
        type: 'create',
        session: createSession({
          id: `local-${nowMs}`,
          hostId: LOCAL_RUNNER_ID,
          inviteCode: generateInviteCode(),
          nowMs,
        }),
      });
    },
    changeVisibility: (visibility) => dispatch({ type: 'setVisibility', visibility }),
    startRun: () => dispatch({ type: 'start', nowMs: Date.now() }),
    finishRun: () => dispatch({ type: 'finish', nowMs: Date.now() }),
    clearRun: () => dispatch({ type: 'clear', nowMs: Date.now() }),
  };

  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession(): SessionContextValue {
  const value = use(SessionContext);

  if (value === null) {
    throw new Error('useSession must be used inside SessionProvider');
  }

  return value;
}
