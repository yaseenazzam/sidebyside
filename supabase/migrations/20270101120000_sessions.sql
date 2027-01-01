-- Shared running sessions, their invites, and the runners in them.
-- The app can only read these tables. Writes will go through server functions.

create table public.running_sessions (
  id uuid primary key default gen_random_uuid(),
  -- Null once the host's account is deleted, so the partner keeps their run.
  host_id uuid references auth.users (id) on delete set null,
  visibility text not null default 'closed' check (visibility in ('open', 'closed')),
  created_at timestamptz not null default now()
);

create index running_sessions_host_id_idx on public.running_sessions (host_id);

-- Separate from the session because access rules apply to whole rows: anyone
-- who can see a session would otherwise see its code.
create table public.session_invites (
  session_id uuid primary key references public.running_sessions (id) on delete cascade,
  -- Stored without the display hyphen. Same alphabet as src/utils/session.ts.
  code text not null unique check (code ~ '^[A-HJKMNP-Z2-9]{6}$'),
  expires_at timestamptz not null default now() + interval '24 hours'
);

create table public.session_participants (
  session_id uuid not null references public.running_sessions (id) on delete cascade,
  runner_id uuid not null references auth.users (id) on delete cascade,
  -- Limits a session to two runners, even when two people join at once.
  slot smallint not null check (slot in (1, 2)),
  joined_at timestamptz not null default now(),
  started_at timestamptz,
  -- May be earlier than started_at if the phone's clock moved back mid-run.
  finished_at timestamptz,
  primary key (session_id, runner_id),
  unique (session_id, slot),
  check (finished_at is null or started_at is not null)
);

create index session_participants_runner_id_idx on public.session_participants (runner_id);

alter table public.running_sessions enable row level security;
alter table public.session_invites enable row level security;
alter table public.session_participants enable row level security;

-- Supabase may grant more than this by default, and row level security does not
-- cover truncate.
revoke all on public.running_sessions, public.session_invites, public.session_participants
  from public, anon, authenticated;
grant select on public.running_sessions, public.session_invites, public.session_participants
  to authenticated;

create schema if not exists private;

-- Runs as its owner so that the policies below don't call themselves.
create function private.my_session_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select session_id
  from public.session_participants
  where runner_id = (select auth.uid())
$$;

revoke execute on function private.my_session_ids() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.my_session_ids() to authenticated;

create policy "Participants read their sessions"
  on public.running_sessions for select to authenticated
  using (id in (select private.my_session_ids()));

create policy "Participants read everyone in their sessions"
  on public.session_participants for select to authenticated
  using (session_id in (select private.my_session_ids()));

create policy "Hosts read their invite"
  on public.session_invites for select to authenticated
  using (
    exists (
      select 1
      from public.running_sessions
      where running_sessions.id = session_invites.session_id
        and running_sessions.host_id = (select auth.uid())
    )
  );
