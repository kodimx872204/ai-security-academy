-- Translations of questions. Options keep the same order as the English row (first is correct).
create table if not exists public.academy_question_i18n (
  id text not null references public.academy_questions(id) on delete cascade,
  lang text not null check (lang ~ '^[a-z]{2}$'),
  q text not null,
  opts jsonb not null,
  why text not null,
  primary key (id, lang)
);
alter table public.academy_question_i18n enable row level security;
revoke all on public.academy_question_i18n from anon, authenticated;

alter table public.academy_attempts add column if not exists lang text not null default 'en';

-- Replace academy_start with a version that takes the learner's language.
drop function if exists public.academy_start(text, text, int);
create or replace function public.academy_start(p_kind text, p_track text, p_domain int default null, p_lang text default 'en')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  cfg jsonb := public.academy_cfg(p_track);
  lng text := case when p_lang ~ '^[a-z]{2}$' then p_lang else 'en' end;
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
    select q.id, coalesce(i.q, q.q) as q, coalesce(i.opts, q.opts) as opts into r
      from public.academy_questions q left join public.academy_question_i18n i on i.id = q.id and i.lang = lng
      where q.id = qid;
    perm := array(select i from generate_series(0, jsonb_array_length(r.opts) - 1) i order by random());
    orders := orders || jsonb_build_object(qid, to_jsonb(perm));
    out := out || jsonb_build_array(jsonb_build_object('id', qid, 'q', r.q,
      'opts', (select jsonb_agg(r.opts->p order by o) from unnest(perm) with ordinality u(p, o))));
  end loop;
  insert into public.academy_attempts(user_id, kind, track, domain, question_ids, orders, lang)
    values (uid, p_kind, p_track, case when p_kind = 'quiz' then p_domain end, qids, orders, lng)
    returning id into aid;
  return jsonb_build_object('attempt', aid, 'questions', out,
    'minutes', case when p_kind = 'exam' then (cfg->>'minutes')::int else null end,
    'pass', case when p_kind = 'exam' then (cfg->>'pass')::numeric else 0.8 end);
end $$;

-- Explanations come back in the language the attempt was taken in.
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
    select q.domain, coalesce(t.why, q.why) as why into r
      from public.academy_questions q left join public.academy_question_i18n t on t.id = q.id and t.lang = a.lang
      where q.id = qid;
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
    'detail', case when a.kind = 'quiz' then detail else null end);
end $$;

revoke all on function public.academy_start(text, text, int, text) from public, anon, authenticated;
grant execute on function public.academy_start(text, text, int, text) to authenticated;
