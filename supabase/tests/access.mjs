// Applies the real migrations to Postgres running inside Node (PGlite).
// Run with `npm run test:db`. Jest cannot load PGlite.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { after, before, beforeEach, afterEach, describe, test } from 'node:test';

import { PGlite } from '@electric-sql/pglite';

const HOST = 'aaaaaaaa-0000-4000-8000-000000000000';
const GUEST = 'bbbbbbbb-0000-4000-8000-000000000000';
const STRANGER = 'cccccccc-0000-4000-8000-000000000000';
const SESSION = '11111111-0000-4000-8000-000000000000';
const OTHER_SESSION = '22222222-0000-4000-8000-000000000000';

const TABLES = ['running_sessions', 'session_participants', 'session_invites'];
const PERMISSION_DENIED = { code: '42501' };
const UNIQUE_VIOLATION = { code: '23505' };
const CHECK_VIOLATION = { code: '23514' };

let db;

before(async () => {
  db = new PGlite();
  await db.exec(readFileSync(new URL('auth-stub.sql', import.meta.url), 'utf8'));

  const migrations = new URL('../migrations/', import.meta.url);
  for (const file of readdirSync(migrations).sort()) {
    await db.exec(readFileSync(new URL(file, migrations), 'utf8'));
  }
});

after(() => db.close());

// Every test starts from the same rows and is rolled back afterwards.
beforeEach(async () => {
  await db.exec(`
    begin;
    insert into auth.users values ('${HOST}'), ('${GUEST}'), ('${STRANGER}');
    insert into running_sessions (id, host_id) values ('${SESSION}', '${HOST}');
    insert into session_invites (session_id, code) values ('${SESSION}', 'K7M4QP');
    insert into session_participants (session_id, runner_id, slot)
      values ('${SESSION}', '${HOST}', 1), ('${SESSION}', '${GUEST}', 2);
  `);
});

afterEach(() => db.exec('rollback'));

/** Switches the rest of the test to a signed-in runner, or a visitor when null. */
async function signInAs(runnerId) {
  await db.exec(`
    set local role ${runnerId ? 'authenticated' : 'anon'};
    set local request.jwt.claim.sub = '${runnerId ?? ''}';
  `);
}

async function countRows(table) {
  return (await db.query(`select * from ${table}`)).rows.length;
}

describe('reading', () => {
  for (const [name, runnerId, expected] of [
    ['host sees the session, both runners, and the invite', HOST, [1, 2, 1]],
    ['guest sees the session and both runners, but not the invite', GUEST, [1, 2, 0]],
    ['stranger sees nothing', STRANGER, [0, 0, 0]],
  ]) {
    test(name, async () => {
      await signInAs(runnerId);
      const counts = [];
      for (const table of TABLES) {
        counts.push(await countRows(table));
      }
      assert.deepEqual(counts, expected);
    });
  }

  test('host of another session sees only their own', async () => {
    await db.exec(`
      insert into running_sessions (id, host_id) values ('${OTHER_SESSION}', '${STRANGER}');
      insert into session_invites (session_id, code) values ('${OTHER_SESSION}', 'ABCDEF');
      insert into session_participants (session_id, runner_id, slot)
        values ('${OTHER_SESSION}', '${STRANGER}', 1);
    `);
    await signInAs(STRANGER);

    assert.equal(await countRows('running_sessions'), 1);
    assert.equal(await countRows('session_participants'), 1);
    assert.deepEqual((await db.query('select code from session_invites')).rows, [
      { code: 'ABCDEF' },
    ]);
  });

  for (const table of TABLES) {
    test(`signed-out visitor is denied ${table}`, async () => {
      await signInAs(null);
      await assert.rejects(countRows(table), PERMISSION_DENIED);
    });
  }
});

describe('writing is denied', () => {
  const people = { host: HOST, guest: GUEST, stranger: STRANGER, visitor: null };
  const writes = [
    `insert into running_sessions (host_id) values ('${HOST}')`,
    `insert into session_participants (session_id, runner_id, slot)
       values ('${SESSION}', '${STRANGER}', 2)`,
    `insert into session_invites (session_id, code) values ('${SESSION}', 'ABCDEF')`,
    `update running_sessions set visibility = 'open'`,
    `update session_participants set started_at = now()`,
    `update session_invites set expires_at = now() + interval '1 year'`,
    ...TABLES.map((table) => `delete from ${table}`),
    ...TABLES.map((table) => `truncate ${table} cascade`),
  ];

  for (const [name, runnerId] of Object.entries(people)) {
    for (const sql of writes) {
      test(`${name}: ${sql.replace(/\s+/g, ' ').slice(0, 50)}`, async () => {
        await signInAs(runnerId);
        await assert.rejects(db.exec(sql), PERMISSION_DENIED);
      });
    }
  }
});

describe('session rules', () => {
  const addRunner = (runnerId, slot) =>
    db.query(
      'insert into session_participants (session_id, runner_id, slot) values ($1, $2, $3)',
      [SESSION, runnerId, slot]
    );

  test('sessions are closed by default', async () => {
    const { rows } = await db.query('select visibility from running_sessions');
    assert.deepEqual(rows, [{ visibility: 'closed' }]);
  });

  test('a taken slot is rejected', () =>
    assert.rejects(addRunner(STRANGER, 2), UNIQUE_VIOLATION));

  test('a third slot is rejected', () => assert.rejects(addRunner(STRANGER, 3), CHECK_VIOLATION));

  test('the same runner cannot join twice', async () => {
    await db.query('delete from session_participants where runner_id = $1', [GUEST]);
    await assert.rejects(addRunner(HOST, 2), UNIQUE_VIOLATION);
  });

  test('finishing without starting is rejected', () =>
    assert.rejects(
      db.exec('update session_participants set finished_at = now()'),
      CHECK_VIOLATION
    ));

  test('a finish time earlier than the start is kept', async () => {
    await db.exec(`update session_participants
      set started_at = now(), finished_at = now() - interval '1 hour'`);
  });

  test('invites expire after 24 hours', async () => {
    const { rows } = await db.query(
      `select expires_at = now() + interval '24 hours' as matches from session_invites`
    );
    assert.deepEqual(rows, [{ matches: true }]);
  });

  test('codes stored with the display hyphen are rejected', async () => {
    await assert.rejects(
      db.exec(`update session_invites set code = 'K7M-4QP'`),
      CHECK_VIOLATION
    );
  });
});

test('deleting the host keeps the session and the guest with their times', async () => {
  await db.query(
    `update session_participants set started_at = '2027-01-01T08:00:00Z',
       finished_at = '2027-01-01T08:30:00Z' where runner_id = $1`,
    [GUEST]
  );
  await db.query('delete from auth.users where id = $1', [HOST]);
  await signInAs(GUEST);

  assert.deepEqual((await db.query('select host_id from running_sessions')).rows, [
    { host_id: null },
  ]);
  assert.deepEqual(
    (await db.query('select runner_id, started_at, finished_at from session_participants')).rows,
    [
      {
        runner_id: GUEST,
        started_at: new Date('2027-01-01T08:00:00Z'),
        finished_at: new Date('2027-01-01T08:30:00Z'),
      },
    ]
  );
});
