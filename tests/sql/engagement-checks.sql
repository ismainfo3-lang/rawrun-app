set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
insert into public.raw_moment_fires values ('10000000-0000-0000-0000-000000000001', auth.uid());
select pg_temp.expect_error($q$insert into public.raw_moment_fires values ('10000000-0000-0000-0000-000000000001', auth.uid())$q$, '23505');
select pg_temp.expect_error($q$insert into public.raw_moment_fires values ('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001')$q$, '42501');
insert into public.raw_moment_comments (post_id, author_id, body, client_nonce)
  values ('10000000-0000-0000-0000-000000000001', auth.uid(), 'Buen recorrido', 'friend-comment');
select pg_temp.expect_error($q$insert into public.raw_moment_comments (post_id, author_id, body, client_nonce) values ('10000000-0000-0000-0000-000000000001', auth.uid(), 'Buen recorrido', 'friend-comment')$q$, '23505');
select pg_temp.expect_error($q$insert into public.raw_moment_comments (post_id, author_id, body, client_nonce) values ('10000000-0000-0000-0000-000000000001', auth.uid(), repeat('x',501), 'invalid-length')$q$, '23514');
select pg_temp.expect_error($q$insert into public.raw_moment_comments (post_id, author_id, body, client_nonce) values ('10000000-0000-0000-0000-000000000001', auth.uid(), chr(9)||chr(10), 'invalid-blank')$q$, '23514');
select pg_temp.expect_error($q$update public.raw_moment_comments set author_id = auth.uid()$q$, '42501');
select pg_temp.expect_error($q$select client_nonce from public.raw_moment_comments$q$, '42501');
update public.raw_moment_comments set body='Buena ruta';
select pg_temp.check_pass((select body='Buena ruta' from public.raw_moment_comments), 'friend edits own comment');
select pg_temp.check_pass((select fire_count=1 and has_fire and comment_count=1
  from public.raw_moment_engagement(array['10000000-0000-0000-0000-000000000001'::uuid])), 'real totals and own fire');
delete from public.raw_moment_fires where post_id='10000000-0000-0000-0000-000000000001' and author_id=auth.uid();
select pg_temp.check_pass((select fire_count=0 and not has_fire from public.raw_moment_engagement(array['10000000-0000-0000-0000-000000000001'::uuid])), 'friend removes fire');
insert into public.raw_moment_fires values ('10000000-0000-0000-0000-000000000001', auth.uid());

select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
select pg_temp.check_pass((select fire_count=1 and not has_fire and comment_count=1
  from public.raw_moment_engagement(array['10000000-0000-0000-0000-000000000001'::uuid])), 'owner sees aggregate and no false own fire');
update public.raw_moment_comments set body='Otra persona';
delete from public.raw_moment_fires;
delete from public.raw_moment_comments;
select pg_temp.check_pass((select body='Buena ruta' from public.raw_moment_comments), 'post owner cannot edit or delete another account comment');
select pg_temp.check_pass((select count(*)=1 from public.raw_moment_fires), 'cannot delete other account fire');
select pg_temp.expect_error($q$insert into public.raw_moment_fires values ('10000000-0000-0000-0000-000000000003', auth.uid())$q$, '42501');
select pg_temp.expect_error($q$insert into public.raw_moment_comments (post_id, author_id, body, client_nonce) values ('10000000-0000-0000-0000-000000000003', auth.uid(), 'Antiguo', 'expired-post')$q$, '42501');

select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',false);
select pg_temp.check_pass((select count(*)=0 from public.raw_moment_comments), 'pending or unrelated account cannot read friend comments');
select pg_temp.check_pass((select count(*)=0 from public.raw_moment_engagement(array['10000000-0000-0000-0000-000000000001'::uuid,'10000000-0000-0000-0000-000000000003'::uuid])), 'friend-only and archived summaries hidden');
select pg_temp.expect_error($q$insert into public.raw_moment_fires values ('10000000-0000-0000-0000-000000000001', auth.uid())$q$, '42501');
insert into public.raw_moment_comments (post_id, author_id, body, client_nonce)
  values ('10000000-0000-0000-0000-000000000002', auth.uid(), 'Comunidad', 'community-comment');
delete from public.raw_moment_comments where post_id='10000000-0000-0000-0000-000000000002';
select pg_temp.check_pass((select comment_count=0 from public.raw_moment_engagement(array['10000000-0000-0000-0000-000000000002'::uuid])), 'own community comment can be removed');

select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000004',false);
select pg_temp.check_pass((select count(*)=0 from public.raw_moment_engagement(array['10000000-0000-0000-0000-000000000002'::uuid])), 'signed-in account outside the directory cannot read community engagement');

reset role;
update public.raw_moments set published_at=now()-interval '24 hours' where id='10000000-0000-0000-0000-000000000001';
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
select pg_temp.check_pass((select count(*)=0 from public.raw_moment_comments), 'expiry hides existing comments from friend');
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
select pg_temp.check_pass((select comment_count=1 and fire_count=1
  from public.raw_moment_engagement(array['10000000-0000-0000-0000-000000000001'::uuid])), 'archive keeps interaction history for the post owner');

reset role;
set role anon;
select pg_temp.expect_error($q$select * from public.raw_moment_comments$q$, '42501');
select pg_temp.expect_error($q$select * from public.raw_moment_fires$q$, '42501');
select pg_temp.expect_error($q$select * from public.raw_moment_engagement(array['10000000-0000-0000-0000-000000000002'::uuid])$q$, '42501');
reset role;

delete from public.raw_moments where id='10000000-0000-0000-0000-000000000001';
select pg_temp.check_pass((select count(*)=0 from public.raw_moment_comments), 'parent removal cascades comments');
select pg_temp.check_pass((select count(*)=0 from public.raw_moment_fires), 'parent removal cascades fires');
