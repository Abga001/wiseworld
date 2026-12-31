const path = require('path');
const fs = require('fs');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const config = require('./config');
const { loadUser } = require('./middleware/auth');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const authRoutes = require('./routes/auth');
const opportunityRoutes = require('./routes/opportunities');
const calendarRoutes = require('./routes/calendar');
const adminRoutes = require('./routes/admin');

function createApp() {
  const app = express();

  app.set('trust proxy', 1); // Azure / most hosts sit behind a proxy
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigins, credentials: true }));
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use(loadUser);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, app: config.appName, inviteOnly: config.inviteOnly });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/opportunities', opportunityRoutes);
  app.use('/api/calendar', calendarRoutes);
  app.use('/api/admin', adminRoutes);

  app.use('/api', notFound);

  // Live site: the same server also serves the built website (client/dist),
  // so one Azure app runs everything. In development Vite serves the website instead.
  const webDir = config.webDir;
  if (webDir && fs.existsSync(path.join(webDir, 'index.html'))) {
    // Built files have a content hash in their names, so they can be cached for a year.
    app.use('/assets', express.static(path.join(webDir, 'assets'), { immutable: true, maxAge: '1y' }));
    // The games (Daily Shift, Paper Plane) are complete pages of their own, served as they are.
    // They are built from inline script, styles and data: pictures and fonts, which the site's
    // normal security policy blocks, so these two addresses get a policy that allows them.
    const gamePolicy = helmet.contentSecurityPolicy({
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        'script-src': ["'self'", "'unsafe-inline'"],
        'style-src': ["'self'", "'unsafe-inline'"],
        'img-src': ["'self'", 'data:', 'blob:'],
        'font-src': ["'self'", 'data:'],
        'media-src': ["'self'", 'data:', 'blob:'],
        'connect-src': ["'self'"],
      },
    });
    const GAMES = { '/play': 'play/index.html', '/play/paper-plane': 'play/paper-plane/index.html' };
    for (const [route, file] of Object.entries(GAMES)) {
      const full = path.join(webDir, file);
      if (!fs.existsSync(full)) continue;
      app.get([route, `${route}/`, `${route}/index.html`], gamePolicy, (_req, res) => {
        res.set('Cache-Control', 'no-cache');
        res.sendFile(full);
      });
    }

    // The service worker and app manifest must always be checked for updates,
    // or installed copies of the app could stay on an old version.
    app.use(
      express.static(webDir, {
        index: false,
        maxAge: '1h',
        setHeaders(res, filePath) {
          const name = path.basename(filePath);
          if (name === 'sw.js' || name === 'manifest.webmanifest') res.set('Cache-Control', 'no-cache');
        },
      })
    );
    // Every other page address (/, /calendar, /o/some-role…) gets the app, which shows the right page.
    app.get(/^(?!\/api\/).*/, (_req, res) => {
      res.set('Cache-Control', 'no-cache');
      res.sendFile(path.join(webDir, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
