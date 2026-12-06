begin;

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  title text not null check (length(btrim(title)) > 0),
  priority text not null default 'medium'
    check (priority in ('high', 'medium', 'low')),
  estimated_minutes integer not null check (estimated_minutes > 0),
  due_date date,
  status text not null default 'pending'
    check (status in ('pending', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  unique (user_id, id)
);

create table if not exists public.labels (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  name text not null check (length(btrim(name)) > 0),
  unique (user_id, id)
);

create table if not exists public.task_labels (
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  task_id uuid not null,
  label_id uuid not null,
  primary key (task_id, label_id),
  foreign key (user_id, task_id)
    references public.tasks (user_id, id) on delete cascade,
  foreign key (user_id, label_id)
    references public.labels (user_id, id) on delete cascade
);

create table if not exists public.calendar_blocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  task_id uuid,
  type text not null check (type in ('task', 'event')),
  title text not null check (length(btrim(title)) > 0),
  starts_at_local timestamp without time zone not null,
  ends_at_local timestamp without time zone not null,
  check (ends_at_local > starts_at_local),
  check (
    (type = 'task' and task_id is not null)
    or (type = 'event' and task_id is null)
  ),
  foreign key (user_id, task_id)
    references public.tasks (user_id, id) on delete cascade
);

create table if not exists public.timer_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  task_id uuid not null,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  local_start_date date not null,
  check (ended_at is null or ended_at >= started_at),
  foreign key (user_id, task_id)
    references public.tasks (user_id, id) on delete restrict
);

create index if not exists tasks_user_status_due_idx
  on public.tasks (user_id, status, due_date);
create unique index if not exists labels_user_name_idx
  on public.labels (user_id, lower(btrim(name)));
create index if not exists calendar_blocks_user_starts_at_idx
  on public.calendar_blocks (user_id, starts_at_local);
create index if not exists timer_sessions_user_task_idx
  on public.timer_sessions (user_id, task_id);
create index if not exists timer_sessions_user_local_date_idx
  on public.timer_sessions (user_id, local_start_date);
create unique index if not exists timer_sessions_one_active_per_user_idx
  on public.timer_sessions (user_id)
  where ended_at is null;

create or replace function public.set_task_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

drop trigger if exists tasks_set_updated_at on public.tasks;
create trigger tasks_set_updated_at
before update on public.tasks
for each row execute function public.set_task_updated_at();

alter table public.tasks enable row level security;
alter table public.labels enable row level security;
alter table public.task_labels enable row level security;
alter table public.calendar_blocks enable row level security;
alter table public.timer_sessions enable row level security;

revoke all on public.tasks, public.labels, public.task_labels,
  public.calendar_blocks, public.timer_sessions from anon, public;
grant select, insert, update, delete on public.tasks, public.labels,
  public.task_labels, public.calendar_blocks, public.timer_sessions
  to authenticated;

drop policy if exists tasks_select_own on public.tasks;
create policy tasks_select_own on public.tasks
  for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists tasks_insert_own on public.tasks;
create policy tasks_insert_own on public.tasks
  for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists tasks_update_own on public.tasks;
create policy tasks_update_own on public.tasks
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
drop policy if exists tasks_delete_own on public.tasks;
create policy tasks_delete_own on public.tasks
  for delete to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists labels_select_own on public.labels;
create policy labels_select_own on public.labels
  for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists labels_insert_own on public.labels;
create policy labels_insert_own on public.labels
  for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists labels_update_own on public.labels;
create policy labels_update_own on public.labels
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
drop policy if exists labels_delete_own on public.labels;
create policy labels_delete_own on public.labels
  for delete to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists task_labels_select_own on public.task_labels;
create policy task_labels_select_own on public.task_labels
  for select to authenticated
  using (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.tasks t
      where t.id = task_labels.task_id
        and t.user_id = task_labels.user_id
    )
    and exists (
      select 1 from public.labels l
      where l.id = task_labels.label_id
        and l.user_id = task_labels.user_id
    )
  );
drop policy if exists task_labels_insert_own on public.task_labels;
create policy task_labels_insert_own on public.task_labels
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.tasks t
      where t.id = task_labels.task_id
        and t.user_id = task_labels.user_id
    )
    and exists (
      select 1 from public.labels l
      where l.id = task_labels.label_id
        and l.user_id = task_labels.user_id
    )
  );
drop policy if exists task_labels_update_own on public.task_labels;
create policy task_labels_update_own on public.task_labels
  for update to authenticated
  using (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.tasks t
      where t.id = task_labels.task_id
        and t.user_id = task_labels.user_id
    )
    and exists (
      select 1 from public.labels l
      where l.id = task_labels.label_id
        and l.user_id = task_labels.user_id
    )
  )
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.tasks t
      where t.id = task_labels.task_id
        and t.user_id = task_labels.user_id
    )
    and exists (
      select 1 from public.labels l
      where l.id = task_labels.label_id
        and l.user_id = task_labels.user_id
    )
  );
drop policy if exists task_labels_delete_own on public.task_labels;
create policy task_labels_delete_own on public.task_labels
  for delete to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists calendar_blocks_select_own on public.calendar_blocks;
create policy calendar_blocks_select_own on public.calendar_blocks
  for select to authenticated
  using (
    user_id = (select auth.uid())
    and (
      task_id is null
      or exists (
        select 1 from public.tasks t
        where t.id = calendar_blocks.task_id
          and t.user_id = calendar_blocks.user_id
      )
    )
  );
drop policy if exists calendar_blocks_insert_own on public.calendar_blocks;
create policy calendar_blocks_insert_own on public.calendar_blocks
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (
      task_id is null
      or exists (
        select 1 from public.tasks t
        where t.id = calendar_blocks.task_id
          and t.user_id = calendar_blocks.user_id
      )
    )
  );
drop policy if exists calendar_blocks_update_own on public.calendar_blocks;
create policy calendar_blocks_update_own on public.calendar_blocks
  for update to authenticated
  using (
    user_id = (select auth.uid())
    and (
      task_id is null
      or exists (
        select 1 from public.tasks t
        where t.id = calendar_blocks.task_id
          and t.user_id = calendar_blocks.user_id
      )
    )
  )
  with check (
    user_id = (select auth.uid())
    and (
      task_id is null
      or exists (
        select 1 from public.tasks t
        where t.id = calendar_blocks.task_id
          and t.user_id = calendar_blocks.user_id
      )
    )
  );
drop policy if exists calendar_blocks_delete_own on public.calendar_blocks;
create policy calendar_blocks_delete_own on public.calendar_blocks
  for delete to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists timer_sessions_select_own on public.timer_sessions;
create policy timer_sessions_select_own on public.timer_sessions
  for select to authenticated
  using (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.tasks t
      where t.id = timer_sessions.task_id
        and t.user_id = timer_sessions.user_id
    )
  );
drop policy if exists timer_sessions_insert_own on public.timer_sessions;
create policy timer_sessions_insert_own on public.timer_sessions
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.tasks t
      where t.id = timer_sessions.task_id
        and t.user_id = timer_sessions.user_id
    )
  );
drop policy if exists timer_sessions_update_own on public.timer_sessions;
create policy timer_sessions_update_own on public.timer_sessions
  for update to authenticated
  using (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.tasks t
      where t.id = timer_sessions.task_id
        and t.user_id = timer_sessions.user_id
    )
  )
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.tasks t
      where t.id = timer_sessions.task_id
        and t.user_id = timer_sessions.user_id
    )
  );
drop policy if exists timer_sessions_delete_own on public.timer_sessions;
create policy timer_sessions_delete_own on public.timer_sessions
  for delete to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.start_timer_session(
  p_task_id uuid,
  p_local_start_date date
)
returns public.timer_sessions
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_now timestamptz := pg_catalog.clock_timestamp();
  v_session public.timer_sessions;
begin
  if v_user_id is null then
    raise exception 'Se requiere una sesión autenticada.'
      using errcode = '42501';
  end if;

  if p_local_start_date is null then
    raise exception 'La fecha local de inicio es obligatoria.'
      using errcode = '22004';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_user_id::text, 0)
  );

  if not exists (
    select 1
    from public.tasks t
    where t.id = p_task_id
      and t.user_id = v_user_id
      and t.status = 'pending'
      and t.archived_at is null
  ) then
    raise exception 'La tarea no existe o no está disponible para esta cuenta.'
      using errcode = '42501';
  end if;

  update public.timer_sessions
  set ended_at = v_now
  where user_id = v_user_id
    and ended_at is null;

  insert into public.timer_sessions (
    user_id,
    task_id,
    started_at,
    local_start_date
  )
  values (
    v_user_id,
    p_task_id,
    v_now,
    p_local_start_date
  )
  returning * into v_session;

  return v_session;
end;
$$;

revoke all on function public.start_timer_session(uuid, date) from public, anon;
grant execute on function public.start_timer_session(uuid, date) to authenticated;

create or replace function public.pause_timer_session(
  p_session_id uuid
)
returns public.timer_sessions
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_now timestamptz;
  v_session public.timer_sessions;
begin
  if v_user_id is null then
    raise exception 'Se requiere una sesión autenticada.'
      using errcode = '42501';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_user_id::text, 0)
  );
  v_now := pg_catalog.clock_timestamp();

  select *
  into v_session
  from public.timer_sessions
  where id = p_session_id
    and user_id = v_user_id
    and ended_at is null
  for update;

  if not found then
    raise exception 'La sesión no está activa o no existe para esta cuenta.'
      using errcode = '42501';
  end if;

  update public.timer_sessions
  set ended_at = v_now
  where id = v_session.id
    and user_id = v_user_id
    and ended_at is null
  returning * into v_session;

  return v_session;
end;
$$;

revoke all on function public.pause_timer_session(uuid) from public, anon;
grant execute on function public.pause_timer_session(uuid) to authenticated;

create or replace function public.complete_task(
  p_task_id uuid
)
returns public.tasks
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_now timestamptz;
  v_task public.tasks;
begin
  if v_user_id is null then
    raise exception 'Se requiere una sesión autenticada.'
      using errcode = '42501';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_user_id::text, 0)
  );
  v_now := pg_catalog.clock_timestamp();

  select *
  into v_task
  from public.tasks
  where id = p_task_id
    and user_id = v_user_id
    and archived_at is null
  for update;

  if not found or v_task.status <> 'pending' then
    raise exception 'La tarea no existe o ya no está pendiente.'
      using errcode = '42501';
  end if;

  update public.timer_sessions
  set ended_at = v_now
  where user_id = v_user_id
    and task_id = p_task_id
    and ended_at is null;

  update public.tasks
  set status = 'completed'
  where id = p_task_id
    and user_id = v_user_id
    and archived_at is null
  returning * into v_task;

  return v_task;
end;
$$;

revoke all on function public.complete_task(uuid) from public, anon;
grant execute on function public.complete_task(uuid) to authenticated;

commit;
