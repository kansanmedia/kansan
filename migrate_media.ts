import { v2 as cloudinary } from 'cloudinary';
import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import https from 'https';
import dotenv from 'dotenv';
dotenv.config();

// Ensure Cloudinary is configured
if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
  console.error("ERROR: Please add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to your .env file.");
  process.exit(1);
}

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME.trim(),
  api_key: process.env.CLOUDINARY_API_KEY.trim(),
  api_secret: process.env.CLOUDINARY_API_SECRET.trim(),
});

const UPLOADS_DIR = path.join(process.cwd(), 'public');

// Helper to download external files to temp location
async function downloadExternalImage(url: string, tempPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(tempPath);
    https.get(url, (response) => {
      response.pipe(file);
      file.on('finish', () => {
        file.close();
        resolve();
      });
    }).on('error', (err) => {
      fs.unlink(tempPath, () => {});
      reject(err);
    });
  });
}

// Helper to process and upload a URL
async function processImageUrl(url: string): Promise<string | null> {
  if (!url) return null;
  
  // If it's already a cloudinary URL, skip
  if (url.includes('res.cloudinary.com')) return null;

  try {
    let filePath = '';
    let isTemp = false;

    if (url.startsWith('/uploads/')) {
      // Local file
      filePath = path.join(UPLOADS_DIR, url);
      if (!fs.existsSync(filePath)) {
        console.warn(`Warning: Local file not found: ${filePath}`);
        return null;
      }
    } else if (url.startsWith('http')) {
      // External file (like freeimage.host)
      const filename = path.basename(new URL(url).pathname) || 'temp_upload.jpg';
      filePath = path.join(process.cwd(), 'temp_' + filename);
      isTemp = true;
      console.log(`Downloading external image: ${url}...`);
      await downloadExternalImage(url, filePath);
    } else {
      return null;
    }

    console.log(`Uploading to Cloudinary: ${url}...`);
    const result = await cloudinary.uploader.upload(filePath, {
      folder: 'kansan_group',
      use_filename: true,
      unique_filename: true
    });

    if (isTemp && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    return result.secure_url;
  } catch (error) {
    console.error(`Error processing ${url}:`, error);
    return null;
  }
}

async function migrate() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
  });

  console.log("Connected to MySQL database.");

  const tablesToUpdate = [
    { table: 'services', column: 'image', idColumn: 'id' },
    { table: 'blogs', column: 'image', idColumn: 'id' },
    { table: 'portfolios', column: 'image', idColumn: 'id' },
    { table: 'clients', column: 'logo', idColumn: 'id' },
    { table: 'subsidiaries', column: 'logo', idColumn: 'id' },
    { table: 'homepage_collection_items', column: 'image', idColumn: 'id' }
  ];

  let totalUpdated = 0;

  for (const { table, column, idColumn } of tablesToUpdate) {
    console.log(`Checking table: ${table}...`);
    try {
      const [rows] = await connection.query(`SELECT ${idColumn}, ${column} FROM ${table} WHERE ${column} IS NOT NULL AND ${column} != ''`);
      
      for (const row of (rows as any[])) {
        const oldUrl = row[column];
        const newUrl = await processImageUrl(oldUrl);
        
        if (newUrl) {
          await connection.execute(`UPDATE ${table} SET ${column} = ? WHERE ${idColumn} = ?`, [newUrl, row[idColumn]]);
          console.log(`Updated ${table} ID ${row[idColumn]}: ${oldUrl} -> ${newUrl}`);
          totalUpdated++;
        }
      }
    } catch (e: any) {
      console.log(`Skipped table ${table} (might not exist or missing column): ${e.message}`);
    }
  }

  // Handle settings specifically since they are key-value
  console.log('Checking table: settings...');
  try {
    const [settingsRows] = await connection.query(`SELECT \`key\`, value FROM settings WHERE \`key\` IN ('hero_image')`);
    for (const row of (settingsRows as any[])) {
      const newUrl = await processImageUrl(row.value);
      if (newUrl) {
        await connection.execute(`UPDATE settings SET value = ? WHERE \`key\` = ?`, [newUrl, row.key]);
        console.log(`Updated setting ${row.key}: ${row.value} -> ${newUrl}`);
        totalUpdated++;
      }
    }
  } catch (e: any) {
    console.log(`Skipped settings table: ${e.message}`);
  }

  console.log(`\nMigration completed! Total database records updated: ${totalUpdated}`);
  
  await connection.end();
}

migrate().catch(console.error);
