const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

const connectionString = 'postgresql://postgres.npjkrbveeaajchthgcpd:f2HLSvMTtL4Xn6fj@aws-1-ap-northeast-1.pooler.supabase.com:5432/postgres?sslmode=require';

async function main() {
  console.log("Connecting to Supabase PostgreSQL database to run migration 002...");
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
  });
  
  try {
    await client.connect();
    console.log("Connected successfully! Reading SQL from 002_share_and_sections.sql...");

    const sqlPath = path.join(__dirname, '../supabase/migrations/002_share_and_sections.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');

    console.log("Running migration SQL...");
    await client.query(sql);

    // Also let's run users select policy for public comments/timeline view
    await client.query(`
      DROP POLICY IF EXISTS "users_public_select" ON public.users;
      CREATE POLICY "users_public_select" ON public.users FOR SELECT USING (true);
    `);

    console.log("Migration 002 successfully run in Supabase!");

  } catch (err) {
    console.error("Migration 002 run failed:", err.message, err.stack);
  } finally {
    await client.end();
  }
}

main();
