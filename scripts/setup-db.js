// scripts/setup-db.js
// Run: npm run setup-db
// Initializes all tables in your Neon database.

import 'dotenv/config';
import { neon } from '@neondatabase/serverless';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

async function setup() {
  const connStr = process.env.DATABASE_URL;
  if (!connStr) {
    console.error('❌  DATABASE_URL not set. Copy .env.example → .env and fill it in.');
    process.exit(1);
  }

  console.log('🔌  Connecting to Neon...');
  const sql = neon(connStr);

  // Read schema
  const schemaPath = join(__dirname, '../api/_db/schema.sql');
  const schema = readFileSync(schemaPath, 'utf8');

  // Split into individual statements and run each
  const statements = schema
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0 && !s.startsWith('--'));

  console.log(`📋  Running ${statements.length} SQL statements...`);

  for (let i = 0; i < statements.length; i++) {
    const stmt = statements[i];
    try {
      await sql.query(stmt);
      const preview = stmt.substring(0, 60).replace(/\n/g, ' ');
      console.log(`  ✓  ${preview}...`);
    } catch (err) {
      console.warn(`  ⚠   Statement ${i + 1} warning: ${err.message}`);
    }
  }

  console.log('');
  console.log('✅  Database setup complete!');
  console.log('');
  console.log('Next steps:');
  console.log('  1. Add DATABASE_URL and JWT_SECRET to your Vercel project environment variables');
  console.log('  2. Run `npm run dev` + `npm run api` to start local development');
  console.log('  3. Push to GitHub and deploy via Vercel dashboard');
}

setup().catch(err => {
  console.error('❌  Setup failed:', err.message);
  process.exit(1);
});
