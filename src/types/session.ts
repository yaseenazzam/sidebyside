export interface RunningStats {
  distanceKm: number;
  paceSecondsPerKm: number | null;
}

export interface SessionParticipant {
  runnerId: string;
  sessionId: string;
  status: 'not_started' | 'running' | 'finished';

  joinedAt: number;
  startedAt: number | null; 
  finishedAt: number | null;

  stats: RunningStats;
}

/** Who may join: 'open' is any SideBySide user, 'closed' is invited people only. */
export type SessionVisibility = 'open' | 'closed';

export interface RunningSession {
  id: string;
  hostId: string;
  inviteCode: string;
  visibility: SessionVisibility;
  createdAt: number;
  participants: SessionParticipant[];
}
