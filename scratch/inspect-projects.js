const { Client } = require('pg');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const connectionString = 'postgresql://postgres.npjkrbveeaajchthgcpd:f2HLSvMTtL4Xn6fj@aws-1-ap-northeast-1.pooler.supabase.com:5432/postgres?sslmode=require';

async function main() {
  console.log("--- 1. Set Project to Public (Admin view) ---");
  const pgClient = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
  });
  
  let targetProjectId = null;
  const dummyToken = 'test-share-token-123';
  try {
    await pgClient.connect();
    
    // First, let's get the first project
    const res = await pgClient.query(`
      SELECT id, name FROM public.projects WHERE deleted_at IS NULL LIMIT 1
    `);
    
    if (res.rows.length === 0) {
      console.log("No projects found in DB to set public.");
      return;
    }
    
    targetProjectId = res.rows[0].id;
    console.log(`Setting project "${res.rows[0].name}" (${targetProjectId}) to public with token "${dummyToken}"...`);
    
    await pgClient.query(`
      UPDATE public.projects 
      SET is_public = true, share_token = $1
      WHERE id = $2
    `, [dummyToken, targetProjectId]);
    
    console.log("Project successfully updated to public!");
  } catch (err) {
    console.error("Admin DB Query/Update failed:", err.message);
    return;
  } finally {
    await pgClient.end();
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://npjkrbveeaajchthgcpd.supabase.co';
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseAnonKey) {
    console.log("No Supabase anon key found in environment variables.");
    return;
  }

  console.log("\n--- 2. Supabase Anonymous Client Query ---");
  console.log("Connecting to:", supabaseUrl);
  const supabase = createClient(supabaseUrl, supabaseAnonKey);

  console.log(`Testing query for token: ${dummyToken}...`);
  
  const { data, error } = await supabase
    .from("projects")
    .select(`
      id, name, description,
      clients(name, company),
      users!owner_id(name, avatar),
      project_versions(
        id, version_number, version_name, status,
        feedback(id, content, status)
      )
    `)
    .eq("share_token", dummyToken)
    .eq("is_public", true)
    .is("deleted_at", null)
    .single();

  if (error) {
    console.error(`Error querying project via Supabase-js:`, error.message, error.details || "");
  } else {
    console.log(`Successfully fetched project via Supabase-js!`);
    console.log(`Data:`, JSON.stringify(data, null, 2));
  }

  // Restore the project to is_public: false
  console.log("\n--- 3. Restoring project to private (Admin view) ---");
  const restoreClient = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
  });
  try {
    await restoreClient.connect();
    await restoreClient.query(`
      UPDATE public.projects 
      SET is_public = false, share_token = NULL
      WHERE id = $1
    `, [targetProjectId]);
    console.log("Project restored to private successfully.");
  } catch (err) {
    console.error("Restore failed:", err.message);
  } finally {
    await restoreClient.end();
  }
}

main();
