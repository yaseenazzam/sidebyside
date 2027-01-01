-- The parts of a Supabase project that the migrations rely on, for local tests.
create role anon nologin;
create role authenticated nologin;

create schema auth;
create table auth.users (id uuid primary key);

create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

grant usage on schema auth, public to anon, authenticated;

-- Supabase's broad default, which the migrations must not depend on or leave open.
alter default privileges in schema public grant all on tables to anon, authenticated;
