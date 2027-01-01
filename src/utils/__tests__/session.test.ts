
import type { SessionParticipant } from '../../types/session';
import {
  calculateElapsedTime,
  createSession,
  finishParticipant,
  formatClock,
  generateInviteCode,
  setVisibility,
  startParticipant,
} from '../session';

// Base participant used across multiple tests
const runningParticipant: SessionParticipant = {
  runnerId: 'runnerA',
  sessionId: 'sessionA',
  status: 'running',
  joinedAt: 0,
  startedAt: 60_000,
  finishedAt: null,
  stats: {
    distanceKm: 2.5,
    paceSecondsPerKm: 330,
  },
};

describe('calculateElapsedTime', () => {
  // Test 1: Runner is actively running
  test('returns 600 seconds after 10 minutes of running', () => {
    // Arrange
    const nowMs = 660_000;

    // Act
    const result = calculateElapsedTime(runningParticipant, nowMs);

    // Assert
    expect(result).toBe(600);
  });

  // Test 2: Runner has not started
  test('returns 0 when runner has not started', () => {
    const notStartedParticipant: SessionParticipant = {
      ...runningParticipant,
      status: 'not_started',
      startedAt: null,
    };

    const result = calculateElapsedTime(notStartedParticipant, 660_000);

    expect(result).toBe(0);
  });

  // Test 3: Runner has finished
  test('returns 1500 seconds when runner has finished', () => {
    const finishedParticipant: SessionParticipant = {
      ...runningParticipant,
      status: 'finished',
      finishedAt: 1_560_000,
    };

    const result = calculateElapsedTime(finishedParticipant, 2_000_000);

    expect(result).toBe(1500);
  });

  // Test 4: Missing start timestamp
  test('returns 0 when the start timestamp is missing', () => {
    const participant: SessionParticipant = {
      ...runningParticipant,
      startedAt: null,
    };

    const result = calculateElapsedTime(participant, 660_000);

    expect(result).toBe(0);
  });

  test('returns 0 when a finished runner has no finish timestamp', () => {
    const participant: SessionParticipant = {
      ...runningParticipant,
      status: 'finished',
      finishedAt: null,
    };

    expect(calculateElapsedTime(participant, 660_000)).toBe(0);
  });

  // Test 5: Negative elapsed duration
  test('returns 0 when current time is before start time', () => {
    const nowMs = 0;

    const result = calculateElapsedTime(runningParticipant, nowMs);

    expect(result).toBe(0);
  });
});

const newSession = createSession({
  id: 'sessionA',
  hostId: 'host',
  inviteCode: 'K7M-4QP',
  nowMs: 1_000,
});

describe('createSession', () => {
  test('creates a closed session with only the host, who has not started', () => {
    expect(newSession).toEqual({
      id: 'sessionA',
      hostId: 'host',
      inviteCode: 'K7M-4QP',
      visibility: 'closed',
      createdAt: 1_000,
      participants: [
        {
          runnerId: 'host',
          sessionId: 'sessionA',
          status: 'not_started',
          joinedAt: 1_000,
          startedAt: null,
          finishedAt: null,
          stats: { distanceKm: 0, paceSecondsPerKm: null },
        },
      ],
    });
  });
});

describe('setVisibility', () => {
  test('switches between open and closed before the host starts', () => {
    const open = setVisibility(newSession, 'open');

    expect(open.visibility).toBe('open');
    expect(setVisibility(open, 'closed').visibility).toBe('closed');
    expect(newSession.visibility).toBe('closed');
  });

  test('is locked once the host is running or finished', () => {
    const running = startParticipant(newSession, 'host', 5_000);
    const finished = finishParticipant(running, 'host', 9_000);

    expect(setVisibility(running, 'open')).toBe(running);
    expect(setVisibility(finished, 'open')).toBe(finished);
  });
});

describe('startParticipant and finishParticipant', () => {
  test('records the start time once', () => {
    const running = startParticipant(newSession, 'host', 5_000);

    expect(running.participants[0]).toMatchObject({ status: 'running', startedAt: 5_000 });
    expect(startParticipant(running, 'host', 8_000)).toBe(running);
  });

  test('finishing freezes the elapsed time', () => {
    const running = startParticipant(newSession, 'host', 5_000);
    const finished = finishParticipant(running, 'host', 65_000);

    expect(calculateElapsedTime(finished.participants[0], 999_000)).toBe(60);
    expect(finishParticipant(finished, 'host', 90_000)).toBe(finished);
    expect(startParticipant(finished, 'host', 90_000)).toBe(finished);
  });

  test('ignores finishing before starting', () => {
    expect(finishParticipant(newSession, 'host', 5_000)).toBe(newSession);
  });

  test('ignores a runner who is not in the session', () => {
    expect(startParticipant(newSession, 'stranger', 5_000)).toBe(newSession);
  });

  test('starting one runner leaves the other unchanged', () => {
    const guest = { ...newSession.participants[0], runnerId: 'guest' };
    const pair = { ...newSession, participants: [...newSession.participants, guest] };

    const result = startParticipant(pair, 'host', 5_000);

    expect(result.participants[0].status).toBe('running');
    expect(result.participants[1]).toBe(guest);
  });
});

describe('generateInviteCode', () => {
  test('picks characters using the random source', () => {
    expect(generateInviteCode(() => 0)).toBe('AAA-AAA');
    expect(generateInviteCode(() => 0.999999)).toBe('999-999');
  });

  test('uses two groups of three characters without lookalikes', () => {
    // Sweep the random range, including both ends, to reach every character.
    for (let step = 0; step < 1_000; step++) {
      expect(generateInviteCode(() => step / 1_000)).toMatch(
        /^[A-HJKMNP-Z2-9]{3}-[A-HJKMNP-Z2-9]{3}$/
      );
    }
  });
});

describe('formatClock', () => {
  test.each([
    [null, '—'],
    [0, '0:00'],
    [65.9, '1:05'],
    [3_599, '59:59'],
    [3_600, '1:00:00'],
    [3_725, '1:02:05'],
  ])('formats %p as %s', (seconds, expected) => {
    expect(formatClock(seconds)).toBe(expected);
  });
});
