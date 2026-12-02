-- Editor support (plan 005): audit triggers, last-admin guard, editor claim, and atomic question
-- replacement. Everything that writes runs with row level security applied, except the audit
-- trigger, which must always be able to write audit_log.

-- 1. Audit trail. The editor app cannot insert into audit_log, so the trigger is the only path.
create or replace function public.audit_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  row_ref jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  target text;
begin
  target := case tg_table_name
    when 'editors' then row_ref ->> 'email'
    when 'question_sets' then row_ref ->> 'slug'
    else row_ref ->> 'set_id'
  end;
  insert into public.audit_log (actor_user_id, action, target, detail)
  values (
    auth.uid(),
    tg_table_name || '.' || lower(tg_op),
    coalesce(target, 'unknown'),
    jsonb_build_object('table', tg_table_name)
  );
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

create trigger editors_audit after insert or update or delete on public.editors
  for each row execute function public.audit_change();
create trigger question_sets_audit after insert or update or delete on public.question_sets
  for each row execute function public.audit_change();
create trigger questions_audit after insert or update or delete on public.questions
  for each row execute function public.audit_change();

-- 2. The last active admin cannot be demoted, deactivated, or deleted.
create or replace function public.guard_last_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (tg_op = 'UPDATE' and old.role = 'admin' and old.is_active
      and (new.role <> 'admin' or not new.is_active))
     or (tg_op = 'DELETE' and old.role = 'admin' and old.is_active) then
    if (select count(*) from public.editors e
        where e.role = 'admin' and e.is_active and e.id <> old.id) = 0 then
      raise exception 'cannot remove the last active admin' using errcode = 'P0001';
    end if;
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

create trigger editors_last_admin before update or delete on public.editors
  for each row execute function public.guard_last_admin();

-- 3. A signed-in user claims their editor row by matching the verified Google email.
-- Returns the role, or null when the email is not an active editor.
create or replace function public.claim_editor()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  user_email text := lower(coalesce(auth.email(), ''));
  claimed_role text;
begin
  if auth.uid() is null or user_email = '' then
    return null;
  end if;
  update public.editors
    set auth_user_id = auth.uid()
    where email = user_email and is_active and auth_user_id is null
    returning role into claimed_role;
  if claimed_role is null then
    select e.role into claimed_role
    from public.editors e
    where e.auth_user_id = auth.uid() and e.is_active;
  end if;
  return claimed_role;
end;
$$;

-- 4. The signed-in editor's role, or null. Used by the editor app to decide what to show.
create or replace function public.current_editor_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select e.role from public.editors e
  where e.auth_user_id = auth.uid() and e.is_active;
$$;

-- 5. Replace a set's questions in one transaction. Runs as the caller, so the questions write
-- policy applies: a failure leaves the old questions in place.
create or replace function public.replace_questions(p_set_id uuid, p_questions jsonb)
returns int
language plpgsql
security invoker
set search_path = ''
as $$
declare
  inserted int;
begin
  delete from public.questions where set_id = p_set_id;
  insert into public.questions (
    set_id, external_id, position, type, text, options, correct_answer,
    numeric_tolerance, time_limit_seconds, base_points
  )
  select
    p_set_id,
    q ->> 'external_id',
    (q ->> 'position')::int,
    q ->> 'type',
    q ->> 'text',
    case when q ? 'options' then q -> 'options' else null end,
    q ->> 'correct_answer',
    coalesce((q ->> 'numeric_tolerance')::numeric, 0),
    nullif(q ->> 'time_limit_seconds', '')::int,
    nullif(q ->> 'base_points', '')::int
  from jsonb_array_elements(p_questions) as q;
  get diagnostics inserted = row_count;
  return inserted;
end;
$$;

-- Only signed-in users may call these. Anonymous callers have no access.
revoke execute on function public.claim_editor() from public, anon;
revoke execute on function public.current_editor_role() from public, anon;
revoke execute on function public.replace_questions(uuid, jsonb) from public, anon;
grant execute on function public.claim_editor() to authenticated;
grant execute on function public.current_editor_role() to authenticated;
grant execute on function public.replace_questions(uuid, jsonb) to authenticated;
