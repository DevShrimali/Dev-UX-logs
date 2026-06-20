const { Client } = require('pg');

const connectionString = 'postgresql://postgres.npjkrbveeaajchthgcpd:f2HLSvMTtL4Xn6fj@aws-1-ap-northeast-1.pooler.supabase.com:5432/postgres?sslmode=require';

async function main() {
  console.log("Connecting to the Supabase PostgreSQL database...");
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
  });
  
  try {
    await client.connect();
    console.log("Connected successfully! Syncing auth users to public users table...");
    
    // Perform synchronization
    const result = await client.query(`
      INSERT INTO public.users (id, email, name, role)
      SELECT id::text, email, coalesce(raw_user_meta_data->>'name', raw_user_meta_data->>'full_name', 'User'), 'DESIGNER'::user_role
      FROM auth.users
      ON CONFLICT (id) DO NOTHING
      RETURNING id, email, name, role
    `);
    
    console.log(`Synced ${result.rowCount} user(s):`);
    result.rows.forEach(row => console.log(` - ${row.email} (${row.name}) as ${row.role}`));
    
    // Let's also print all current users in public.users
    const users = await client.query('SELECT id, email, name, role FROM public.users');
    console.log("\nAll users currently in public.users:");
    users.rows.forEach(row => console.log(` - [${row.id}] ${row.email} (${row.name}) Role: ${row.role}`));
    
  } catch (err) {
    console.error("Sync failed:", err.message, err.stack);
  } finally {
    await client.end();
  }
}

main();
