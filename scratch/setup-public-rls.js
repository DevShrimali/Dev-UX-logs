const { Client } = require('pg');

const connectionString = 'postgresql://postgres.npjkrbveeaajchthgcpd:f2HLSvMTtL4Xn6fj@aws-1-ap-northeast-1.pooler.supabase.com:5432/postgres?sslmode=require';

async function main() {
  console.log("Connecting to Supabase PostgreSQL database to create public RLS policies...");
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
  });
  
  try {
    await client.connect();
    console.log("Connected successfully! Creating SQL policies...");

    // projects public select
    await client.query(`
      DROP POLICY IF EXISTS "projects_public_select" ON public.projects;
      CREATE POLICY "projects_public_select" ON public.projects 
        FOR SELECT 
        USING (deleted_at IS NULL AND is_public = true AND share_token IS NOT NULL);
    `);

    // versions public select
    await client.query(`
      DROP POLICY IF EXISTS "versions_public_select" ON public.project_versions;
      CREATE POLICY "versions_public_select" ON public.project_versions 
        FOR SELECT 
        USING (
          deleted_at IS NULL 
          AND EXISTS (
            SELECT 1 FROM public.projects 
            WHERE id = project_versions.project_id 
            AND is_public = true 
            AND share_token IS NOT NULL
          )
        );
    `);

    // feedback public select
    await client.query(`
      DROP POLICY IF EXISTS "feedback_public_select" ON public.feedback;
      CREATE POLICY "feedback_public_select" ON public.feedback 
        FOR SELECT 
        USING (
          deleted_at IS NULL 
          AND EXISTS (
            SELECT 1 FROM public.project_versions v
            JOIN public.projects p ON p.id = v.project_id
            WHERE v.id = feedback.version_id 
            AND p.is_public = true 
            AND p.share_token IS NOT NULL
          )
        );
    `);

    // activities public select
    await client.query(`
      DROP POLICY IF EXISTS "activities_public_select" ON public.activities;
      CREATE POLICY "activities_public_select" ON public.activities 
        FOR SELECT 
        USING (
          EXISTS (
            SELECT 1 FROM public.projects 
            WHERE id = activities.project_id 
            AND is_public = true 
            AND share_token IS NOT NULL
          )
        );
    `);

    // users public select (for names and avatars in comments/timeline)
    await client.query(`
      DROP POLICY IF EXISTS "users_public_select" ON public.users;
      CREATE POLICY "users_public_select" ON public.users
        FOR SELECT
        USING (true);
    `);

    // clients public select (for client names in shared projects)
    await client.query(`
      DROP POLICY IF EXISTS "clients_public_select" ON public.clients;
      CREATE POLICY "clients_public_select" ON public.clients
        FOR SELECT
        USING (true);
    `);

    console.log("SQL public RLS policies successfully created in Supabase!");

  } catch (err) {
    console.error("Policies setup failed:", err.message, err.stack);
  } finally {
    await client.end();
  }
}

main();
