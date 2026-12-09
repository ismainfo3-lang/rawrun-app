create table public.raw_moment_fires (
  post_id uuid not null references public.raw_moments (id) on delete cascade,
  author_id uuid not null references public.runner_directory (id) on delete cascade,
  primary key (post_id, author_id)
);
create index raw_moment_fires_author_idx on public.raw_moment_fires (author_id);

create table public.raw_moment_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.raw_moments (id) on delete cascade,
  author_id uuid not null references public.runner_directory (id) on delete cascade,
  client_nonce text not null check (client_nonce ~ '^[a-z0-9-]{8,80}$'),
  body text not null check (char_length(body) between 1 and 500 and body ~ '[^[:space:]]'),
  created_at timestamptz not null default now(),
  unique (author_id, client_nonce)
);
create index raw_moment_comments_page_idx
  on public.raw_moment_comments (post_id, created_at desc, id desc);

alter table public.raw_moment_fires enable row level security;
alter table public.raw_moment_comments enable row level security;

revoke all on public.raw_moment_fires, public.raw_moment_comments from public, anon, authenticated;
grant select (post_id, author_id), insert (post_id, author_id), delete
  on public.raw_moment_fires to authenticated;
grant select (id, post_id, author_id, body, created_at), insert (post_id, author_id, client_nonce, body),
  update (body), delete on public.raw_moment_comments to authenticated;

-- The parent SELECT uses raw_moments RLS with the caller's role.
create policy fires_read_visible on public.raw_moment_fires for select to authenticated
  using (exists (select 1 from public.raw_moments p where p.id = post_id));
create policy fires_insert_own on public.raw_moment_fires for insert to authenticated
  with check (
    author_id = (select auth.uid()) and exists (
      select 1 from public.raw_moments p
      where p.id = post_id and p.published_at > now() - interval '24 hours'
    )
  );
create policy fires_delete_own on public.raw_moment_fires for delete to authenticated
  using (author_id = (select auth.uid()));

create policy comments_read_visible on public.raw_moment_comments for select to authenticated
  using (exists (select 1 from public.raw_moments p where p.id = post_id));
create policy comments_insert_own on public.raw_moment_comments for insert to authenticated
  with check (
    author_id = (select auth.uid()) and exists (
      select 1 from public.raw_moments p
      where p.id = post_id and p.published_at > now() - interval '24 hours'
    )
  );
create policy comments_update_own on public.raw_moment_comments for update to authenticated
  using (
    author_id = (select auth.uid()) and exists (
      select 1 from public.raw_moments p
      where p.id = post_id and p.published_at > now() - interval '24 hours'
    )
  )
  with check (author_id = (select auth.uid()));
create policy comments_delete_own on public.raw_moment_comments for delete to authenticated
  using (author_id = (select auth.uid()));

create function public.raw_moment_engagement(post_ids uuid[])
returns table (post_id uuid, fire_count bigint, has_fire boolean, comment_count bigint)
language sql stable security invoker
set search_path = ''
as $$
  select p.id,
    (select count(*) from public.raw_moment_fires f where f.post_id = p.id),
    exists (select 1 from public.raw_moment_fires f
            where f.post_id = p.id and f.author_id = (select auth.uid())),
    (select count(*) from public.raw_moment_comments c where c.post_id = p.id)
  from public.raw_moments p
  where cardinality(post_ids) <= 130 and p.id = any(post_ids)
$$;

revoke all on function public.raw_moment_engagement(uuid[]) from public, anon, authenticated;
grant execute on function public.raw_moment_engagement(uuid[]) to authenticated;
