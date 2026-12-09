-- Minimal isolated copy of the pre-existing parent visibility contract.
create role anon;
create role authenticated;
create schema auth;
grant usage on schema auth to authenticated;
create function auth.uid() returns uuid language sql stable
as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create table public.runner_directory (id uuid primary key);
create table public.friendships (requester_id uuid, recipient_id uuid, status text);
create table public.raw_moments (id uuid primary key, author_id uuid not null, audience text not null, published_at timestamptz not null);
grant select on public.runner_directory, public.friendships, public.raw_moments to authenticated;
alter table public.runner_directory enable row level security;
alter table public.friendships enable row level security;
alter table public.raw_moments enable row level security;
create policy directory_read on public.runner_directory for select to authenticated using (true);
create policy friendships_read on public.friendships for select to authenticated
  using ((select auth.uid()) in (requester_id, recipient_id));
create policy moments_read_visible on public.raw_moments for select to authenticated using (
  author_id = (select auth.uid()) or (
    published_at > (now() - interval '24 hours')
    and exists (select 1 from public.runner_directory d where d.id = (select auth.uid()))
    and (audience = 'community' or exists (
      select 1 from public.friendships f where f.status = 'accepted' and (
        (f.requester_id = author_id and f.recipient_id = (select auth.uid()))
        or (f.recipient_id = author_id and f.requester_id = (select auth.uid()))
      )
    ))
  )
);

insert into public.runner_directory values
  ('00000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0000-000000000002'),
  ('00000000-0000-0000-0000-000000000003');
insert into public.friendships values
  ('00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000001','accepted'),
  ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000003','pending');
insert into public.raw_moments values
  ('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','friends', now()),
  ('10000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000001','community', now()),
  ('10000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000001','community', now()-interval '24 hours');

create function pg_temp.check_pass(value boolean, label text) returns void language plpgsql
as $$ begin if value is distinct from true then raise exception 'FAILED: %', label; end if; end $$;
create function pg_temp.expect_error(stmt text, code text) returns void language plpgsql as $$
begin
  execute stmt;
  raise exception 'Expected SQLSTATE %', code;
exception
  when others then if sqlstate <> code then raise; end if;
end $$;
