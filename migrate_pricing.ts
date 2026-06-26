import { getDb } from './src/server/db';

async function runMigration() {
  try {
    const db = getDb();
    
    console.log('Adding pricing columns to services table...');
    
    try {
      await db.query('ALTER TABLE services ADD COLUMN price_type VARCHAR(50) DEFAULT "Contact Us"');
      console.log('Added price_type column.');
    } catch (e: any) {
      if (e.code !== 'ER_DUP_FIELDNAME') throw e;
      console.log('Column price_type already exists.');
    }
    
    try {
      await db.query('ALTER TABLE services ADD COLUMN price_amount VARCHAR(100)');
      console.log('Added price_amount column.');
    } catch (e: any) {
      if (e.code !== 'ER_DUP_FIELDNAME') throw e;
      console.log('Column price_amount already exists.');
    }
    
    try {
      await db.query('ALTER TABLE services ADD COLUMN price_currency VARCHAR(10) DEFAULT "INR"');
      console.log('Added price_currency column.');
    } catch (e: any) {
      if (e.code !== 'ER_DUP_FIELDNAME') throw e;
      console.log('Column price_currency already exists.');
    }

    console.log('Migration successful');
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

runMigration();
