import express from 'express';
import cors from 'cors';
import path from 'path';
import dotenv from 'dotenv';
import apiRoutes from './src/server/api';
import { getDb, withDb } from './src/server/db';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = process.env.PORT || 3000;
  app.set('trust proxy', true);

  app.use(cors());
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // Canonical host redirect, legacy index redirect, and admin noindex headers
  app.use((req, res, next) => {
    const rawHost = (req.headers['x-forwarded-host'] || req.headers.host || '').toString();
    const host = rawHost.split(',')[0].split(':')[0].trim().toLowerCase();

    if ((req.method === 'GET' || req.method === 'HEAD') && !req.path.startsWith('/api/')) {
      if (host === 'www.kansan.in') {
        const cleanPath =
          req.path === '/index.html' || req.path === '/index.php' ? '/' : req.originalUrl;
        return res.redirect(301, `https://kansan.in${cleanPath}`);
      }
      if (req.path === '/index.html' || req.path === '/index.php') {
        return res.redirect(301, '/');
      }
    }

    if (req.path === '/admin' || req.path.startsWith('/admin/') || req.path.startsWith('/api/admin/')) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    }
    next();
  });

  // Serve robots.txt
  app.get('/robots.txt', (req, res) => {
    res.type('text/plain').send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /admin/*',
        'Disallow: /api/admin/*',
        '',
        'Sitemap: https://kansan.in/sitemap.xml',
      ].join('\n')
    );
  });

  // Serve dynamic sitemap.xml
  app.get('/sitemap.xml', async (req, res) => {
    const baseUrl = 'https://kansan.in';
    const staticPaths = [
      '/',
      '/about',
      '/services',
      '/portfolio',
      '/clients',
      '/subsidiaries',
      '/blog',
      '/career',
      '/contact',
    ];

    const escapeXml = (str: string) =>
      str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    const urls: Array<{ loc: string; lastmod?: string; priority: string }> = staticPaths.map((p) => ({
      loc: `${baseUrl}${p === '/' ? '' : p}`,
      priority: p === '/' ? '1.0' : '0.8',
    }));

    try {
      const db = getDb();
      const [blogRows]: any = await db.execute('SELECT slug, created_at FROM blogs ORDER BY created_at DESC');
      if (Array.isArray(blogRows)) {
        for (const b of blogRows) {
          if (!b.slug) continue;
          urls.push({
            loc: `${baseUrl}/blog/${encodeURIComponent(String(b.slug))}`,
            lastmod: b.created_at ? new Date(b.created_at).toISOString().split('T')[0] : undefined,
            priority: '0.7',
          });
        }
      }

      const [pageRows]: any = await db.execute('SELECT slug, updated_at FROM pages');
      if (Array.isArray(pageRows)) {
        for (const p of pageRows) {
          if (!p.slug) continue;
          urls.push({
            loc: `${baseUrl}/${encodeURIComponent(String(p.slug))}`,
            lastmod: p.updated_at ? new Date(p.updated_at).toISOString().split('T')[0] : undefined,
            priority: '0.6',
          });
        }
      }
    } catch {
      // Fallback to static URLs if DB is temporarily unreachable
    }

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls.map(
        (u) =>
          `  <url>\n    <loc>${escapeXml(u.loc)}</loc>${u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ''}\n    <priority>${u.priority}</priority>\n  </url>`
      ),
      '</urlset>',
    ].join('\n');

    res.type('application/xml').send(xml);
  });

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

  // Fallback: serve uploaded media persisted in MySQL (survives redeploys)
  app.get('/uploads/:filename', async (req, res) => {
    const filename = path.basename(req.params.filename || '');
    if (!filename) return res.status(404).send('Not found');

    try {
      const db = getDb();
      const [rows]: any = await db.execute(
        'SELECT mime_type, data FROM media_files WHERE filename = ? LIMIT 1',
        [filename]
      );
      if (Array.isArray(rows) && rows.length > 0 && rows[0].data) {
        res.setHeader('Content-Type', rows[0].mime_type || 'application/octet-stream');
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        return res.send(rows[0].data);
      }
    } catch {
      // Table may not exist yet or DB temporarily unavailable
    }

    return res.status(404).send('File not found');
  });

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
