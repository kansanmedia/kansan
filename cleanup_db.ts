import { getDb } from './src/server/db';

async function cleanupDuplicates() {
  try {
    const db = getDb();
    
    // Clean up homepage_sections by keeping only the lowest ID for each type/title
    console.log('Cleaning up homepage_sections...');
    await db.query(`
      DELETE t1 FROM homepage_sections t1
      INNER JOIN homepage_sections t2 
      WHERE t1.id > t2.id AND t1.type = t2.type;
    `);

    // Clean up navigation_items by keeping only the lowest ID for each url
    console.log('Cleaning up navigation_items...');
    await db.query(`
      DELETE t1 FROM navigation_items t1
      INNER JOIN navigation_items t2 
      WHERE t1.id > t2.id AND t1.url = t2.url;
    `);

    console.log('Cleanup successful');
    process.exit(0);
  } catch (error) {
    console.error('Cleanup failed:', error);
    process.exit(1);
  }
}

cleanupDuplicates();
