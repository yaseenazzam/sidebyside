import { createSession } from '../../utils/session';
import { sessionReducer } from '../session-context';

const first = createSession({
  id: 'first',
  hostId: 'user-a',
  inviteCode: 'AAA-AAA',
  nowMs: 1_000,
});
const second = { ...first, id: 'second' };

describe('sessionReducer', () => {
  test('creates a session when there is none', () => {
    expect(sessionReducer(null, { type: 'create', session: first })).toBe(first);
  });

  test('keeps the existing session when create is repeated', () => {
    expect(sessionReducer(first, { type: 'create', session: second })).toBe(first);
  });

  test('clears the session so a new one can be created', () => {
    const cleared = sessionReducer(first, { type: 'clear', nowMs: 2_000 });

    expect(cleared).toBeNull();
    expect(sessionReducer(cleared, { type: 'create', session: second })).toBe(second);
  });

  test('starts and finishes the local runner', () => {
    const running = sessionReducer(first, { type: 'start', nowMs: 2_000 });
    const finished = sessionReducer(running, { type: 'finish', nowMs: 3_000 });

    expect(finished?.participants[0]).toMatchObject({
      status: 'finished',
      startedAt: 2_000,
      finishedAt: 3_000,
    });
  });

  test('discards a run that has not started when the user changes', () => {
    expect(sessionReducer(first, { type: 'userChanged', userId: 'user-b' })).toBeNull();
    expect(sessionReducer(first, { type: 'userChanged', userId: null })).toBeNull();
  });

  test('keeps the run when the same user signs in again', () => {
    expect(sessionReducer(first, { type: 'userChanged', userId: 'user-a' })).toBe(first);
  });

  test.each([null, 'user-b'])('keeps an active run when the user becomes %p', (userId) => {
    const running = sessionReducer(first, { type: 'start', nowMs: 2_000 });
    const afterChange = sessionReducer(running, { type: 'userChanged', userId });
    const finished = sessionReducer(afterChange, { type: 'finish', nowMs: 3_000 });

    expect(afterChange).toBe(running);
    expect(finished?.participants[0]).toMatchObject({ status: 'finished', finishedAt: 3_000 });
    expect(sessionReducer(finished, { type: 'userChanged', userId })).toBe(finished);
  });

  test('ignores run actions when there is no session', () => {
    expect(sessionReducer(null, { type: 'start', nowMs: 2_000 })).toBeNull();
    expect(sessionReducer(null, { type: 'finish', nowMs: 2_000 })).toBeNull();
    expect(sessionReducer(null, { type: 'clear', nowMs: 2_000 })).toBeNull();
    expect(sessionReducer(null, { type: 'setVisibility', visibility: 'open' })).toBeNull();
    expect(sessionReducer(null, { type: 'userChanged', userId: 'user-a' })).toBeNull();
  });

  test('changes visibility only before the run starts', () => {
    const open = sessionReducer(first, { type: 'setVisibility', visibility: 'open' });
    const running = sessionReducer(open, { type: 'start', nowMs: 2_000 });

    expect(open?.visibility).toBe('open');
    expect(sessionReducer(running, { type: 'setVisibility', visibility: 'closed' })).toBe(running);
  });

  test('keeps the first start time when start is repeated', () => {
    const running = sessionReducer(first, { type: 'start', nowMs: 2_000 });

    expect(sessionReducer(running, { type: 'start', nowMs: 5_000 })).toBe(running);
  });

  // Regression: a double tap on finish used to press Done and lose the result.
  test('ignores clear for one second after finishing', () => {
    const running = sessionReducer(first, { type: 'start', nowMs: 2_000 });
    const finished = sessionReducer(running, { type: 'finish', nowMs: 10_000 });

    expect(sessionReducer(finished, { type: 'clear', nowMs: 10_150 })).toBe(finished);
    expect(sessionReducer(finished, { type: 'clear', nowMs: 10_999 })).toBe(finished);
    expect(sessionReducer(finished, { type: 'clear', nowMs: 11_000 })).toBeNull();
  });

  test('can still clear a finished run if the device clock moved back', () => {
    const running = sessionReducer(first, { type: 'start', nowMs: 2_000 });
    const finished = sessionReducer(running, { type: 'finish', nowMs: 10_000 });

    expect(sessionReducer(finished, { type: 'clear', nowMs: 4_000 })).toBeNull();
  });
});
