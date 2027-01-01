import type {
  RunningSession,
  SessionParticipant,
  SessionVisibility,
} from '../types/session';

export const MAX_PARTICIPANTS = 2;

// Leaves out characters that are easy to confuse: 0/O and 1/I/L.
const INVITE_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function calculateElapsedTime(
  participant: SessionParticipant,
  nowMs: number
): number {
  // Return 0 if the runner hasn't started.
  if (participant.status === 'not_started' || participant.startedAt === null) {
    return 0;
  }

  let endTime: number;

  // Determine which timestamp to use.
  if (participant.status === 'finished') {
    if (participant.finishedAt === null) {
      return 0;
    }

    endTime = participant.finishedAt;
  } else {
    endTime = nowMs;
  }

  // Convert milliseconds to seconds.
  const elapsedSeconds = (endTime - participant.startedAt) / 1000;

  // Prevent negative elapsed times.
  return Math.max(0, elapsedSeconds);
}

/**
 * Returns a display code such as "K7M-4QP".
 * This is a local placeholder and not a secret: once a backend exists, it must
 * issue the codes and enforce who can join.
 */
export function generateInviteCode(random: () => number = Math.random): string {
  const characters = Array.from(
    { length: 6 },
    () => INVITE_CODE_ALPHABET[Math.floor(random() * INVITE_CODE_ALPHABET.length)]
  ).join('');

  return `${characters.slice(0, 3)}-${characters.slice(3)}`;
}

/** Creates a session with the host as its first participant. Closed by default. */
export function createSession({
  id,
  hostId,
  inviteCode,
  nowMs,
}: {
  id: string;
  hostId: string;
  inviteCode: string;
  nowMs: number;
}): RunningSession {
  return {
    id,
    hostId,
    inviteCode,
    visibility: 'closed',
    createdAt: nowMs,
    participants: [
      {
        runnerId: hostId,
        sessionId: id,
        status: 'not_started',
        joinedAt: nowMs,
        startedAt: null,
        finishedAt: null,
        stats: { distanceKm: 0, paceSecondsPerKm: null },
      },
    ],
  };
}

export function getParticipant(
  session: RunningSession,
  runnerId: string
): SessionParticipant | undefined {
  return session.participants.find((participant) => participant.runnerId === runnerId);
}

/** Visibility can only change until the host starts running. */
export function setVisibility(
  session: RunningSession,
  visibility: SessionVisibility
): RunningSession {
  if (getParticipant(session, session.hostId)?.status !== 'not_started') {
    return session;
  }

  return { ...session, visibility };
}

/** Starts one runner. Does nothing if they are unknown or have already started. */
export function startParticipant(
  session: RunningSession,
  runnerId: string,
  nowMs: number
): RunningSession {
  if (getParticipant(session, runnerId)?.status !== 'not_started') {
    return session;
  }

  return updateParticipant(session, runnerId, { status: 'running', startedAt: nowMs });
}

/** Finishes one runner. Does nothing unless they are currently running. */
export function finishParticipant(
  session: RunningSession,
  runnerId: string,
  nowMs: number
): RunningSession {
  if (getParticipant(session, runnerId)?.status !== 'running') {
    return session;
  }

  return updateParticipant(session, runnerId, { status: 'finished', finishedAt: nowMs });
}

function updateParticipant(
  session: RunningSession,
  runnerId: string,
  changes: Partial<SessionParticipant>
): RunningSession {
  return {
    ...session,
    participants: session.participants.map((participant) =>
      participant.runnerId === runnerId ? { ...participant, ...changes } : participant
    ),
  };
}

/** Formats seconds as m:ss, or h:mm:ss from one hour. Null means no value yet. */
export function formatClock(seconds: number | null): string {
  if (seconds === null) {
    return '—';
  }

  const whole = Math.floor(seconds);
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const paddedSeconds = String(whole % 60).padStart(2, '0');

  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${paddedSeconds}`
    : `${minutes}:${paddedSeconds}`;
}
