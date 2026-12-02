-- Content tables and editor access (design/05_data_model.md, design/12_content_pipeline.md).
-- Row Level Security is on for every table. Players never query these tables directly: the
-- backend reads them with the service role. Editors read and write through the editor app.

-- Editors allowed to use the admin area. Google sign-in alone grants no access.
create table public.editors (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  role text not null check (role in ('admin', 'editor')),
  auth_user_id uuid references auth.users(id) on delete set null,
  is_active boolean not null default true,
  added_at timestamptz not null default now()
);

-- Question sets. `slug` is the stable name the host picks in the dashboard.
create table public.question_sets (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{1,40}$'),
  title text not null check (char_length(title) between 1 and 80),
  is_active boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  set_id uuid not null references public.question_sets(id) on delete cascade,
  -- Stable question name inside the set, for example "q01". Matches the JSON sample.
  external_id text not null check (external_id ~ '^[a-z0-9-]{1,40}$'),
  position int not null check (position >= 1),
  type text not null check (type in ('true_false', 'multiple_choice', 'numeric')),
  text text not null check (char_length(text) between 1 and 280),
  options jsonb,
  correct_answer text not null,
  numeric_tolerance numeric not null default 0 check (numeric_tolerance >= 0),
  time_limit_seconds int check (time_limit_seconds between 5 and 120),
  base_points int check (base_points between 0 and 10000),
  unique (set_id, external_id),
  unique (set_id, position),
  check (type <> 'multiple_choice' or (options is not null and jsonb_array_length(options) between 2 and 4)),
  check (type <> 'true_false' or correct_answer in ('True', 'False'))
);

-- True when the signed-in user is an active editor. Fixed search path, as Supabase advises
-- for security definer functions.
create or replace function public.is_editor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.editors e
    where e.auth_user_id = auth.uid() and e.is_active
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.editors e
    where e.auth_user_id = auth.uid() and e.is_active and e.role = 'admin'
  );
$$;

alter table public.editors enable row level security;
alter table public.question_sets enable row level security;
alter table public.questions enable row level security;

revoke all on public.editors, public.question_sets, public.questions from anon;

-- Editors: read the list; only admins change it.
create policy editors_read on public.editors
  for select to authenticated
  using (public.is_editor());

create policy editors_admin_write on public.editors
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Question sets: editors see all sets; an editor changes only sets they created; admins change any.
create policy question_sets_read on public.question_sets
  for select to authenticated
  using (public.is_editor());

create policy question_sets_write on public.question_sets
  for all to authenticated
  using (public.is_admin() or (public.is_editor() and created_by = auth.uid()))
  with check (public.is_admin() or (public.is_editor() and created_by = auth.uid()));

-- Questions follow their set.
create policy questions_read on public.questions
  for select to authenticated
  using (public.is_editor());

create policy questions_write on public.questions
  for all to authenticated
  using (
    exists (
      select 1 from public.question_sets s
      where s.id = set_id and (public.is_admin() or (public.is_editor() and s.created_by = auth.uid()))
    )
  )
  with check (
    exists (
      select 1 from public.question_sets s
      where s.id = set_id and (public.is_admin() or (public.is_editor() and s.created_by = auth.uid()))
    )
  );
