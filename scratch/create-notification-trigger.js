const { Client } = require('pg');

const connectionString = 'postgresql://postgres.npjkrbveeaajchthgcpd:f2HLSvMTtL4Xn6fj@aws-1-ap-northeast-1.pooler.supabase.com:5432/postgres?sslmode=require';

async function main() {
  console.log("Connecting to Supabase PostgreSQL database to create notifications trigger...");
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
  });
  
  try {
    await client.connect();
    console.log("Connected successfully! Creating SQL trigger...");

    await client.query(`
      CREATE OR REPLACE FUNCTION public.create_activity_notifications()
      RETURNS TRIGGER
      LANGUAGE plpgsql
      SECURITY DEFINER
      AS $$
      DECLARE
        v_project_name text;
        v_user_name text;
        v_version_number text;
        v_title text;
        v_body text;
        v_link text;
        v_member_id text;
      BEGIN
        -- Get project name
        IF NEW.project_id IS NOT NULL THEN
          SELECT name INTO v_project_name FROM public.projects WHERE id = NEW.project_id;
        END IF;

        -- Get user name
        SELECT name INTO v_user_name FROM public.users WHERE id = NEW.user_id;
        IF v_user_name IS NULL THEN
          v_user_name := 'Someone';
        END IF;

        -- Build title and body based on activity type
        IF NEW.type = 'PROJECT_CREATED' THEN
          v_title := 'New Project: ' || v_project_name;
          v_body := v_user_name || ' created project "' || v_project_name || '"';
          v_link := '/projects/' || NEW.project_id;
        ELSIF NEW.type = 'VERSION_CREATED' THEN
          SELECT version_number INTO v_version_number FROM public.project_versions WHERE id = NEW.version_id;
          v_title := 'New Version in ' || v_project_name;
          v_body := v_user_name || ' added version v' || coalesce(v_version_number, '1.0') || ' to "' || v_project_name || '"';
          v_link := '/projects/' || NEW.project_id || '/versions/' || NEW.version_id;
        ELSIF NEW.type = 'VERSION_APPROVED' THEN
          SELECT version_number INTO v_version_number FROM public.project_versions WHERE id = NEW.version_id;
          v_title := 'Version Approved: ' || v_project_name;
          v_body := v_user_name || ' approved version v' || coalesce(v_version_number, '1.0') || ' of "' || v_project_name || '"';
          v_link := '/projects/' || NEW.project_id || '/versions/' || NEW.version_id;
        ELSIF NEW.type = 'FEEDBACK_ADDED' THEN
          v_title := 'New Feedback in ' || v_project_name;
          v_body := v_user_name || ' left feedback on project "' || v_project_name || '"';
          v_link := '/projects/' || NEW.project_id || '/versions/' || NEW.version_id;
        ELSIF NEW.type = 'COMMENT_ADDED' THEN
          v_title := 'New Comment in ' || v_project_name;
          v_body := v_user_name || ' added a comment on feedback in "' || v_project_name || '"';
          v_link := '/projects/' || NEW.project_id || '/versions/' || NEW.version_id;
        ELSE
          -- Generic notification
          v_title := 'Activity on ' || coalesce(v_project_name, 'DesignVault');
          v_body := v_user_name || ' performed action ' || NEW.type;
          v_link := '/dashboard';
        END IF;

        -- Loop through project members + project owner to create notifications
        IF NEW.project_id IS NOT NULL THEN
          FOR v_member_id IN
            SELECT DISTINCT u_id FROM (
              SELECT owner_id AS u_id FROM public.projects WHERE id = NEW.project_id
              UNION
              SELECT user_id AS u_id FROM public.project_members WHERE project_id = NEW.project_id
            ) t
            WHERE u_id != NEW.user_id
          LOOP
            INSERT INTO public.notifications (user_id, title, body, link, read)
            VALUES (v_member_id, v_title, v_body, v_link, false);
          END LOOP;
        END IF;

        RETURN NEW;
      END;
      $$;
    `);

    await client.query(`
      DROP TRIGGER IF EXISTS on_activity_logged ON public.activities;
      CREATE TRIGGER on_activity_logged
        AFTER INSERT ON public.activities
        FOR EACH ROW
        EXECUTE FUNCTION public.create_activity_notifications();
    `);

    console.log("SQL function and trigger successfully created in Supabase!");

  } catch (err) {
    console.error("Trigger setup failed:", err.message, err.stack);
  } finally {
    await client.end();
  }
}

main();
