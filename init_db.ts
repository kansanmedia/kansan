import { getDb } from './src/server/db';
import fs from 'fs';
import path from 'path';

async function initDb() {
  try {
    const db = getDb();
    const sql = fs.readFileSync(path.join(process.cwd(), 'database.sql'), 'utf8');
    
    console.log('Running database.sql...');
    // Split queries safely
    const queries = sql.split(';').filter(q => q.trim().length > 0);
    
    for (const query of queries) {
      if (query.trim().length > 0) {
        await db.query(query);
      }
    }
    
    console.log('Database initialization successful');
    process.exit(0);
  } catch (error) {
    console.error('Database initialization failed:', error);
    process.exit(1);
  }
}

initDb();
