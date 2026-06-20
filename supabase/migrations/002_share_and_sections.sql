-- Migration 002: Public share link + feedback sections
-- Run in Supabase Dashboard → SQL Editor

-- Add public share fields to projects
alter table projects
  add column if not exists is_public boolean not null default false,
  add column if not exists share_token text unique;

-- Add section label to feedback (e.g. "Home Screen", "Login Page", "Header")
alter table feedback
  add column if not exists section text;

-- Index for fast token lookup
create index if not exists projects_share_token_idx on projects(share_token) where share_token is not null;
create index if not exists feedback_section_idx on feedback(section);

-- RLS: allow anonymous select on projects via share token
create policy "public_share_select" on projects for select
  using (is_public = true and share_token is not null and deleted_at is null);

-- RLS: allow anonymous select on versions of public projects
create policy "public_versions_select" on project_versions for select
  using (
    deleted_at is null and
    exists (
      select 1 from projects p
      where p.id = project_id and p.is_public = true and p.share_token is not null
    )
  );

-- RLS: allow anonymous select on feedback of public project versions
create policy "public_feedback_select" on feedback for select
  using (
    deleted_at is null and
    exists (
      select 1 from project_versions pv
      join projects p on p.id = pv.project_id
      where pv.id = version_id and p.is_public = true and p.share_token is not null
    )
  );

-- RLS: allow anonymous select on activities of public projects
create policy "public_activities_select" on activities for select
  using (
    project_id is not null and
    exists (
      select 1 from projects p
      where p.id = project_id and p.is_public = true and p.share_token is not null
    )
  );
