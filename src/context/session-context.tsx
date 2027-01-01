import { createContext, use, useEffect, useReducer, type PropsWithChildren } from 'react';

import type { RunningSession, SessionParticipant, SessionVisibility } from '@/types/session';
import {
  createSession,
  finishParticipant,
  generateInviteCode,
  getParticipant,
  setVisibility,
  startParticipant,
} from '@/utils/session';

// How long a finished run ignores being cleared, so that an extra tap while
// finishing cannot discard the result before it has been seen.
const RESULT_GUARD_MS = 1000;

type SessionAction =
  | { type: 'create'; session: RunningSession }
  | { type: 'setVisibility'; visibility: SessionVisibility }
  | { type: 'start'; nowMs: number }
  | { type: 'finish'; nowMs: number }
  | { type: 'clear'; nowMs: number }
  | { type: 'userChanged'; userId: string | null };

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

  // Runs are local, so this device's runner is always the host. Using the host's
  // ID keeps an active run working even if the signed-in user changes.
  const runnerId = session.hostId;

  switch (action.type) {
    case 'setVisibility':
      return setVisibility(session, action.visibility);
    case 'start':
      return startParticipant(session, runnerId, action.nowMs);
    case 'finish':
      return finishParticipant(session, runnerId, action.nowMs);
    case 'clear': {
      const finishedAt = getParticipant(session, runnerId)?.finishedAt ?? null;
      // A negative value means the device clock moved back, so don't block then.
      const sinceFinishMs = finishedAt === null ? null : action.nowMs - finishedAt;
      const justFinished =
        sinceFinishMs !== null && sinceFinishMs >= 0 && sinceFinishMs < RESULT_GUARD_MS;

      return justFinished ? session : null;
    }
    case 'userChanged': {
      const isUnstarted = getParticipant(session, runnerId)?.status === 'not_started';

      // Someone else shouldn't inherit a run, but never discard one in progress.
      return isUnstarted && runnerId !== action.userId ? null : session;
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

type SessionProviderProps = PropsWithChildren<{
  /** The signed-in user, who hosts any new session. */
  userId: string | null;
}>;

export function SessionProvider({ userId, children }: SessionProviderProps) {
  const [session, dispatch] = useReducer(sessionReducer, null);

  useEffect(() => {
    dispatch({ type: 'userChanged', userId });
  }, [userId]);

  const value: SessionContextValue = {
    session,
    runner: session ? (getParticipant(session, session.hostId) ?? null) : null,
    createRun: () => {
      if (userId === null) {
        return;
      }
      const nowMs = Date.now();
      dispatch({
        type: 'create',
        session: createSession({
          id: `local-${nowMs}`,
          hostId: userId,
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
