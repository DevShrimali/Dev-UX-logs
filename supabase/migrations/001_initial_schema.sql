-- DesignVault — Initial Schema (fixed for Supabase SQL editor)
-- Run this entire file in: Supabase Dashboard → SQL Editor → New query → Run

-- ─── Extensions ───────────────────────────────────────────────────────────────

create extension if not exists "uuid-ossp";
create extension if not exists "pg_trgm";

-- ─── Enums ────────────────────────────────────────────────────────────────────

create type user_role as enum ('ADMIN', 'DESIGNER', 'CLIENT');
create type project_status as enum ('DRAFT', 'IN_PROGRESS', 'REVIEW', 'APPROVED', 'DELIVERED', 'ARCHIVED');
create type project_priority as enum ('LOW', 'MEDIUM', 'HIGH', 'URGENT');
create type version_status as enum ('DRAFT', 'INTERNAL_REVIEW', 'CLIENT_REVIEW', 'APPROVED', 'RELEASED');
create type feedback_category as enum ('DESIGN', 'UX', 'CONTENT', 'DEVELOPMENT', 'BUSINESS');
create type feedback_status as enum ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'WONT_FIX');
create type activity_type as enum (
  'PROJECT_CREATED', 'PROJECT_UPDATED', 'PROJECT_ARCHIVED', 'PROJECT_DELETED',
  'VERSION_CREATED', 'VERSION_UPDATED', 'VERSION_APPROVED', 'VERSION_RELEASED',
  'FEEDBACK_ADDED', 'FEEDBACK_RESOLVED', 'FILE_UPLOADED', 'FILE_DELETED',
  'CLIENT_INVITED', 'MEMBER_ADDED', 'STATUS_CHANGED', 'COMMENT_ADDED'
);

-- ─── Tables ───────────────────────────────────────────────────────────────────

create table users (
  id          text primary key default gen_random_uuid()::text,
  email       text unique not null,
  name        text,
  avatar      text,
  role        user_role not null default 'DESIGNER',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz
);

create table clients (
  id          text primary key default gen_random_uuid()::text,
  name        text not null,
  email       text unique not null,
  company     text,
  avatar      text,
  phone       text,
  website     text,
  notes       text,
  user_id     text unique references users(id),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz
);

create table projects (
  id            text primary key default gen_random_uuid()::text,
  name          text not null,
  slug          text unique not null,
  description   text,
  brief         text,
  goals         text,
  requirements  text,
  status        project_status not null default 'DRAFT',
  priority      project_priority not null default 'MEDIUM',
  cover_image   text,
  tags          text[] not null default '{}',
  start_date    date,
  end_date      date,
  delivery_date date,
  owner_id      text not null references users(id),
  client_id     text references clients(id),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  deleted_at    timestamptz,
  archived_at   timestamptz
);

create index projects_owner_id_idx  on projects(owner_id);
create index projects_client_id_idx on projects(client_id);
create index projects_status_idx    on projects(status);
create index projects_name_trgm_idx on projects using gin(name gin_trgm_ops);

create table project_members (
  id          text primary key default gen_random_uuid()::text,
  project_id  text not null references projects(id) on delete cascade,
  user_id     text not null references users(id) on delete cascade,
  role        user_role not null default 'DESIGNER',
  joined_at   timestamptz not null default now(),
  unique(project_id, user_id)
);

create table project_versions (
  id              text primary key default gen_random_uuid()::text,
  project_id      text not null references projects(id) on delete cascade,
  version_number  text not null,
  version_name    text,
  status          version_status not null default 'DRAFT',
  cover_image     text,
  figma_url       text,
  live_url        text,
  changelog       text,
  designer_notes  text,
  release_date    date,
  approved_at     timestamptz,
  approved_by_id  text references users(id),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  deleted_at      timestamptz,
  unique(project_id, version_number)
);

create index project_versions_project_id_idx on project_versions(project_id);
create index project_versions_status_idx     on project_versions(status);

create table version_history (
  id              text primary key default gen_random_uuid()::text,
  version_id      text not null references project_versions(id) on delete cascade,
  snapshot        jsonb not null,
  changed_fields  text[] not null default '{}',
  changed_by_id   text not null references users(id),
  created_at      timestamptz not null default now()
);

create index version_history_version_id_idx on version_history(version_id);

create table feedback (
  id              text primary key default gen_random_uuid()::text,
  version_id      text not null references project_versions(id) on delete cascade,
  author_id       text not null references users(id),
  content         text not null,
  category        feedback_category not null default 'DESIGN',
  status          feedback_status not null default 'OPEN',
  x_pos           float,
  y_pos           float,
  resolved_at     timestamptz,
  resolved_by_id  text references users(id),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  deleted_at      timestamptz
);

create index feedback_version_id_idx on feedback(version_id);
create index feedback_status_idx     on feedback(status);

create table comments (
  id          text primary key default gen_random_uuid()::text,
  feedback_id text not null references feedback(id) on delete cascade,
  author_id   text not null references users(id),
  content     text not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz
);

create table attachments (
  id              text primary key default gen_random_uuid()::text,
  project_id      text references projects(id) on delete cascade,
  version_id      text references project_versions(id) on delete cascade,
  name            text not null,
  file_name       text not null,
  file_type       text not null,
  file_size       int not null,
  storage_key     text not null,
  public_url      text,
  uploaded_by_id  text not null references users(id),
  created_at      timestamptz not null default now(),
  deleted_at      timestamptz
);

create table activities (
  id          text primary key default gen_random_uuid()::text,
  project_id  text references projects(id) on delete cascade,
  version_id  text references project_versions(id) on delete set null,
  user_id     text not null references users(id),
  type        activity_type not null,
  metadata    jsonb,
  created_at  timestamptz not null default now()
);

create index activities_project_id_idx on activities(project_id);
create index activities_created_at_idx on activities(created_at desc);

create table notifications (
  id          text primary key default gen_random_uuid()::text,
  user_id     text not null references users(id) on delete cascade,
  title       text not null,
  body        text,
  link        text,
  read        boolean not null default false,
  created_at  timestamptz not null default now()
);

create index notifications_user_id_idx on notifications(user_id);
create index notifications_read_idx    on notifications(read) where read = false;

-- ─── updated_at trigger ───────────────────────────────────────────────────────

create or replace function public.update_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger users_updated_at            before update on users            for each row execute function public.update_updated_at();
create trigger clients_updated_at          before update on clients          for each row execute function public.update_updated_at();
create trigger projects_updated_at         before update on projects         for each row execute function public.update_updated_at();
create trigger project_versions_updated_at before update on project_versions for each row execute function public.update_updated_at();
create trigger feedback_updated_at         before update on feedback         for each row execute function public.update_updated_at();
create trigger comments_updated_at         before update on comments         for each row execute function public.update_updated_at();

-- ─── Auth → users sync trigger ────────────────────────────────────────────────

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.users (id, email, name, avatar)
  values (
    new.id::text,
    new.email,
    coalesce(new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'full_name'),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do update set
    email  = excluded.email,
    name   = coalesce(excluded.name, users.name),
    avatar = coalesce(excluded.avatar, users.avatar);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ─── Storage buckets ──────────────────────────────────────────────────────────

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('project-assets', 'project-assets', true, 52428800,
   array['image/png','image/jpg','image/jpeg','image/svg+xml','application/pdf','application/zip']),
  ('version-covers', 'version-covers', true, 10485760,
   array['image/png','image/jpg','image/jpeg','image/webp'])
on conflict (id) do nothing;

-- ─── RLS enable ───────────────────────────────────────────────────────────────

alter table users            enable row level security;
alter table clients          enable row level security;
alter table projects         enable row level security;
alter table project_members  enable row level security;
alter table project_versions enable row level security;
alter table version_history  enable row level security;
alter table feedback         enable row level security;
alter table comments         enable row level security;
alter table attachments      enable row level security;
alter table activities       enable row level security;
alter table notifications    enable row level security;

-- ─── Helper functions (public schema — auth schema not writable via SQL editor) ─

-- Returns the current user's role from the users table
create or replace function public.get_user_role()
returns user_role language sql stable security definer
set search_path = public as $$
  select role from public.users where id = auth.uid()::text
$$;

-- Returns true if the current user is a member of the given project
create or replace function public.is_project_member(pid text)
returns boolean language sql stable security definer
set search_path = public as $$
  select exists(
    select 1 from project_members
    where project_id = pid and user_id = auth.uid()::text
  )
$$;

-- Returns true if the current user owns the given project
create or replace function public.is_project_owner(pid text)
returns boolean language sql stable security definer
set search_path = public as $$
  select exists(
    select 1 from projects
    where id = pid and owner_id = auth.uid()::text and deleted_at is null
  )
$$;

-- ─── RLS policies ─────────────────────────────────────────────────────────────

-- users: single consolidated select policy (avoids duplicate-policy warning)
create policy "users_select" on users for select
  using (
    id = auth.uid()::text
    or public.get_user_role() = 'ADMIN'
  );
create policy "users_update" on users for update
  using (id = auth.uid()::text);

-- clients
create policy "clients_all" on clients for all
  using (public.get_user_role() in ('ADMIN', 'DESIGNER'))
  with check (public.get_user_role() in ('ADMIN', 'DESIGNER'));

-- projects
create policy "projects_select" on projects for select
  using (
    deleted_at is null and (
      owner_id = auth.uid()::text
      or public.is_project_member(id)
      or public.get_user_role() = 'ADMIN'
    )
  );
create policy "projects_insert" on projects for insert
  with check (public.get_user_role() in ('ADMIN', 'DESIGNER'));
create policy "projects_update" on projects for update
  using (owner_id = auth.uid()::text or public.get_user_role() = 'ADMIN');
create policy "projects_delete" on projects for delete
  using (owner_id = auth.uid()::text or public.get_user_role() = 'ADMIN');

-- project_members
create policy "project_members_select" on project_members for select
  using (public.is_project_member(project_id) or public.get_user_role() = 'ADMIN');
create policy "project_members_all" on project_members for all
  using (public.is_project_owner(project_id) or public.get_user_role() = 'ADMIN')
  with check (public.is_project_owner(project_id) or public.get_user_role() = 'ADMIN');

-- project_versions
create policy "versions_select" on project_versions for select
  using (
    deleted_at is null and (
      public.is_project_member(project_id)
      or public.is_project_owner(project_id)
      or public.get_user_role() = 'ADMIN'
    )
  );
create policy "versions_insert" on project_versions for insert
  with check (
    public.is_project_owner(project_id)
    or public.get_user_role() in ('ADMIN', 'DESIGNER')
  );
create policy "versions_update" on project_versions for update
  using (
    public.is_project_owner(project_id)
    or public.get_user_role() in ('ADMIN', 'DESIGNER')
  );
create policy "versions_delete" on project_versions for delete
  using (public.is_project_owner(project_id) or public.get_user_role() = 'ADMIN');

-- version_history
create policy "version_history_select" on version_history for select
  using (true);
create policy "version_history_insert" on version_history for insert
  with check (changed_by_id = auth.uid()::text);

-- feedback
create policy "feedback_select" on feedback for select
  using (deleted_at is null);
create policy "feedback_insert" on feedback for insert
  with check (author_id = auth.uid()::text);
create policy "feedback_update" on feedback for update
  using (author_id = auth.uid()::text or public.get_user_role() in ('ADMIN', 'DESIGNER'));
create policy "feedback_delete" on feedback for delete
  using (author_id = auth.uid()::text or public.get_user_role() = 'ADMIN');

-- comments
create policy "comments_select" on comments for select using (deleted_at is null);
create policy "comments_insert" on comments for insert with check (author_id = auth.uid()::text);
create policy "comments_update" on comments for update using (author_id = auth.uid()::text);
create policy "comments_delete" on comments for delete using (author_id = auth.uid()::text);

-- attachments
create policy "attachments_select" on attachments for select using (deleted_at is null);
create policy "attachments_insert" on attachments for insert with check (uploaded_by_id = auth.uid()::text);
create policy "attachments_delete" on attachments for delete
  using (uploaded_by_id = auth.uid()::text or public.get_user_role() = 'ADMIN');

-- activities: visible only to members of the relevant project (or globally if project_id is null)
create policy "activities_select" on activities for select
  using (
    project_id is null
    or public.is_project_member(project_id)
    or public.is_project_owner(project_id)
    or public.get_user_role() = 'ADMIN'
  );
create policy "activities_insert" on activities for insert
  with check (user_id = auth.uid()::text);

-- notifications: private per user
create policy "notifications_select" on notifications for select using (user_id = auth.uid()::text);
create policy "notifications_update" on notifications for update using (user_id = auth.uid()::text);

-- ─── Storage policies ─────────────────────────────────────────────────────────

create policy "storage_upload" on storage.objects for insert
  with check (
    bucket_id in ('project-assets', 'version-covers')
    and auth.role() = 'authenticated'
  );

create policy "storage_read" on storage.objects for select
  using (bucket_id in ('project-assets', 'version-covers'));

-- Delete: only the uploader (their uid is stored as the first path segment)
create policy "storage_delete" on storage.objects for delete
  using (
    bucket_id in ('project-assets', 'version-covers')
    and auth.uid()::text = split_part(name, '/', 1)
  );
