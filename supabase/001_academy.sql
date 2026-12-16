-- AI security academy: learner accounts, server-graded tests and certificate verification.
-- Every table has RLS on and no policies, so clients cannot read or write them directly.
-- All access goes through the security-definer functions below, which check auth.uid().
-- The question bank (with answers) is loaded separately and is never sent to the browser
-- with its answer key.

create table if not exists public.academy_questions (
  id text primary key,
  domain int not null check (domain between 1 and 6),
  track text not null check (track in ('f','p')),
  q text not null,
  opts jsonb not null,          -- first option is the correct one
  why text not null
);

create table if not exists public.academy_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('quiz','exam')),
  track text not null check (track in ('f','p')),
  domain int,
  question_ids text[] not null,
  orders jsonb not null,        -- per question: the shuffled order of option indexes shown
  answers int[],
  score numeric,
  created_at timestamptz not null default now(),
  submitted_at timestamptz
);
create index if not exists academy_attempts_user on public.academy_attempts(user_id, kind, track, created_at desc);

create table if not exists public.academy_certificates (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  attempt_id uuid not null unique references public.academy_attempts(id),
  full_name text not null,
  track text not null check (track in ('f','p')),
  score int not null,
  issued_at timestamptz not null default now(),
  revoked boolean not null default false
);

alter table public.academy_questions enable row level security;
alter table public.academy_attempts enable row level security;
alter table public.academy_certificates enable row level security;
revoke all on public.academy_questions, public.academy_attempts, public.academy_certificates from anon, authenticated;

-- Settings in one place
create or replace function public.academy_cfg(p_track text)
returns jsonb language sql immutable set search_path = '' as $$
  select case p_track
    when 'f' then '{"quiz_n":5,"exam":[2,3,4,4,4,3],"pass":0.70,"minutes":45}'::jsonb
    else          '{"quiz_n":6,"exam":[4,7,8,7,8,6],"pass":0.75,"minutes":90}'::jsonb end
$$;

-- Start a quiz or final test: returns questions with shuffled options and no answers.
create or replace function public.academy_start(p_kind text, p_track text, p_domain int default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  cfg jsonb := public.academy_cfg(p_track);
  qids text[] := '{}';
  d int; qid text; perm int[]; orders jsonb := '{}'; out jsonb := '[]'; r record; aid uuid;
begin
  if uid is null then raise exception 'Please sign in first.'; end if;
  if p_track not in ('f','p') or p_kind not in ('quiz','exam') then raise exception 'Invalid request.'; end if;
  if (select count(*) from public.academy_attempts where user_id = uid and created_at > now() - interval '1 hour') >= 40 then
    raise exception 'Too many attempts in the last hour. Please try again later.';
  end if;
  if p_kind = 'quiz' then
    if p_domain is null or p_domain not between 1 and 6 then raise exception 'Invalid domain.'; end if;
    qids := array(select id from public.academy_questions where track = p_track and domain = p_domain
                  order by random() limit (cfg->>'quiz_n')::int);
  else
    if (select count(distinct domain) from public.academy_attempts
        where user_id = uid and kind = 'quiz' and track = p_track and score >= 0.8) < 6 then
      raise exception 'Pass all six domain quizzes in this track first.';
    end if;
    if (select count(*) from public.academy_attempts where user_id = uid and kind = 'exam' and track = p_track
        and created_at > now() - interval '24 hours') >= 3 then
      raise exception 'You can take this final test 3 times a day. Please come back tomorrow.';
    end if;
    for d in 1..6 loop
      qids := qids || array(select id from public.academy_questions where track = p_track and domain = d
                            order by random() limit (cfg->'exam'->>(d-1))::int);
    end loop;
    qids := array(select x from unnest(qids) x order by random());
  end if;
  foreach qid in array qids loop
    select * into r from public.academy_questions where id = qid;
    perm := array(select i from generate_series(0, jsonb_array_length(r.opts) - 1) i order by random());
    orders := orders || jsonb_build_object(qid, to_jsonb(perm));
    out := out || jsonb_build_array(jsonb_build_object('id', qid, 'q', r.q,
      'opts', (select jsonb_agg(r.opts->p order by o) from unnest(perm) with ordinality u(p, o))));
  end loop;
  insert into public.academy_attempts(user_id, kind, track, domain, question_ids, orders)
    values (uid, p_kind, p_track, case when p_kind = 'quiz' then p_domain end, qids, orders)
    returning id into aid;
  return jsonb_build_object('attempt', aid, 'questions', out,
    'minutes', case when p_kind = 'exam' then (cfg->>'minutes')::int else null end,
    'pass', case when p_kind = 'exam' then (cfg->>'pass')::numeric else 0.8 end);
end $$;

-- Submit answers once; graded on the server.
create or replace function public.academy_submit(p_attempt uuid, p_answers int[])
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid(); a record; cfg jsonb; i int; qid text; correct int; ok int := 0;
  per jsonb := '{}'; detail jsonb := '[]'; r record; dk text; sc numeric; late boolean; passmark numeric;
begin
  if uid is null then raise exception 'Please sign in first.'; end if;
  select * into a from public.academy_attempts where id = p_attempt and user_id = uid for update;
  if not found then raise exception 'Attempt not found.'; end if;
  if a.submitted_at is not null then raise exception 'This attempt was already submitted.'; end if;
  if coalesce(array_length(p_answers, 1), 0) <> array_length(a.question_ids, 1) then raise exception 'Answer every question.'; end if;
  cfg := public.academy_cfg(a.track);
  late := a.kind = 'exam' and now() > a.created_at + make_interval(mins => (cfg->>'minutes')::int + 5);
  for i in 1..array_length(a.question_ids, 1) loop
    qid := a.question_ids[i];
    select domain, why into r from public.academy_questions where id = qid;
    correct := array_position(array(select jsonb_array_elements_text(a.orders->qid)::int), 0) - 1;
    dk := r.domain::text;
    per := jsonb_set(per, array[dk], jsonb_build_array(
      coalesce((per->dk->>0)::int, 0) + (case when p_answers[i] = correct then 1 else 0 end),
      coalesce((per->dk->>1)::int, 0) + 1));
    if p_answers[i] = correct then ok := ok + 1; end if;
    detail := detail || jsonb_build_array(jsonb_build_object('correct', correct, 'why', r.why));
  end loop;
  sc := case when late then 0 else round(ok::numeric / array_length(a.question_ids, 1), 4) end;
  update public.academy_attempts set answers = p_answers, score = sc, submitted_at = now() where id = a.id;
  passmark := case when a.kind = 'exam' then (cfg->>'pass')::numeric else 0.8 end;
  return jsonb_build_object('score', sc, 'correct', ok, 'total', array_length(a.question_ids, 1),
    'passed', sc >= passmark, 'late', late, 'byDomain', per,
    'detail', case when a.kind = 'quiz' then detail else null end);  -- final test answers stay secret
end $$;

-- Issue a certificate for a passed final test (once per attempt).
create or replace function public.academy_issue_certificate(p_attempt uuid, p_name text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); a record; nm text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')); cid text; c record;
begin
  if uid is null then raise exception 'Please sign in first.'; end if;
  if length(nm) < 2 or length(nm) > 80 then raise exception 'Enter your full name (2 to 80 characters).'; end if;
  select * into a from public.academy_attempts where id = p_attempt and user_id = uid and kind = 'exam';
  if not found or a.submitted_at is null then raise exception 'Final test not found.'; end if;
  if a.score < (public.academy_cfg(a.track)->>'pass')::numeric then raise exception 'This test was not passed.'; end if;
  select * into c from public.academy_certificates where attempt_id = a.id;
  if found then return to_jsonb(c) - 'user_id' - 'attempt_id'; end if;
  cid := 'AISA-' || upper(a.track) || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 4)) || '-'
         || upper(substr(md5(gen_random_uuid()::text), 1, 4)) || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 4));
  insert into public.academy_certificates(id, user_id, attempt_id, full_name, track, score)
    values (cid, uid, a.id, nm, a.track, round(a.score * 100)) returning * into c;
  return to_jsonb(c) - 'user_id' - 'attempt_id';
end $$;

-- The signed-in learner's progress and certificates.
create or replace function public.academy_status()
returns jsonb language sql security definer set search_path = '' as $$
  select jsonb_build_object(
    'quiz', coalesce((select jsonb_object_agg(k, best) from (
        select domain::text || track as k, max(score) as best from public.academy_attempts
        where user_id = auth.uid() and kind = 'quiz' and score is not null group by domain, track) s), '{}'),
    'certs', coalesce((select jsonb_agg(to_jsonb(c) - 'user_id' - 'attempt_id' order by issued_at)
        from public.academy_certificates c where user_id = auth.uid()), '[]'))
$$;

-- Public certificate check: anyone can verify an ID. Returns only what the certificate shows.
create or replace function public.academy_verify(p_id text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select to_jsonb(x) from (select id, full_name, track, score, issued_at, revoked
    from public.academy_certificates where id = upper(btrim(p_id))) x
$$;

revoke all on function public.academy_start(text, text, int), public.academy_submit(uuid, int[]),
  public.academy_issue_certificate(uuid, text), public.academy_status(), public.academy_verify(text),
  public.academy_cfg(text) from public, anon, authenticated;
grant execute on function public.academy_start(text, text, int), public.academy_submit(uuid, int[]),
  public.academy_issue_certificate(uuid, text), public.academy_status() to authenticated;
grant execute on function public.academy_verify(text) to anon, authenticated;
grant execute on function public.academy_cfg(text) to authenticated;
