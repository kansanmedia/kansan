import express from 'express';
import cors from 'cors';
import path from 'path';
import dotenv from 'dotenv';
import apiRoutes from './src/server/api';
import { withDb } from './src/server/db';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = process.env.PORT || 3000;

  app.use(cors());
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // Serve ads.txt dynamically from site_settings
  app.get('/ads.txt', async (req, res) => {
    try {
      await withDb(req, res, async (db) => {
        const [rows]: any = await db.execute('SELECT value FROM site_settings WHERE `key` = "adsense_ads_txt"');
        if (rows.length > 0 && rows[0].value) {
          res.type('text/plain').send(rows[0].value);
        } else {
          res.status(404).send('No ads.txt configured');
        }
      });
    } catch (e) {
      res.status(500).send('Error');
    }
  });

  // Serve static files from public directory
  app.use(express.static(path.join(process.cwd(), 'public')));

  // API Routes
  console.log('Loading API routes...');
  app.use('/api', apiRoutes);
  console.log('API routes loaded');

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
