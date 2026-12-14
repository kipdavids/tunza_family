const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const { initDb } = require('./db');
const { resolveSession, tokenFromRequest } = require('./lib/session');
const { rateLimit } = require('./lib/rateLimit');

const videosRouter = require('./routes/videos');
const poolsRouter = require('./routes/pools');
const authRouter = require('./routes/auth');
const profilesRouter = require('./routes/profiles');
const tokensRouter = require('./routes/tokens');
const metadataRouter = require('./routes/metadata');
const plansRouter = require('./routes/plans');
const mpesaRouter = require('./routes/mpesa');
const shareRouter = require('./routes/share');
const billingRouter = require('./routes/billing');
const adminRouter = require('./routes/admin');
const accountRouter = require('./routes/account');
const categoriesRouter = require('./routes/categories');
const safetyRouter = require('./routes/safety');
const watchRouter = require('./routes/watch');

const app = express();
app.disable('x-powered-by');
const PORT = process.env.PORT || 4100;

// Behind Vercel / cPanel proxies, so req.ip and req.protocol are meaningful.
app.set('trust proxy', 1);

// Baseline security headers (Vercel also sets these in vercel.json).
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://www.youtube.com https://www.youtube-nocookie.com https://s.ytimg.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data: https://fonts.gstatic.com https://cdnjs.cloudflare.com",
      "media-src 'self' https:",
      "frame-src https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com https://www.facebook.com https://web.facebook.com https://www.tiktok.com",
      "connect-src 'self' https:",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'"
    ].join('; ')
  );
  if (req.secure || String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

// Brake on credential and payment endpoints (per IP, 40 requests / 15 min).
const credentialLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 40 });


// CORS allowlist. Never '*': same-origin requests have no Origin, the extension
// uses chrome-extension://, and production origins can be listed explicitly.
const configuredOrigins = String(process.env.CORS_ORIGINS || '')
  .split(',')
  .map((value) => value.trim())
  .filter(Boolean);

function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (configuredOrigins.includes(origin)) return true;
  if (configuredOrigins.length > 0) return false;
  // Development default: localhost and browser-extension origins only.
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)
    || /^(chrome|moz|safari-web)-extension:\/\//i.test(origin);
}

// Enable CORS for frontend development & browser extension
app.use(cors({
  origin(origin, callback) {
    callback(null, isAllowedOrigin(origin));
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-admin-key']
}));

app.use((req, res, next) => {
  if (req.body !== undefined) return next();
  express.json()(req, res, (err) => {
    if (err) return next();
    next();
  });
});
app.use((req, res, next) => {
  if (req.body !== undefined && typeof req.body === 'object') return next();
  express.urlencoded({ extended: true })(req, res, (err) => {
    if (err) return next();
    next();
  });
});

// Brake on credential and payment endpoints, after CORS/body parsing so
// throttled responses keep their normal headers.
app.use((req, res, next) => {
  const p = String(req.path || '');
  const sensitive = /^\/(?:tunza\/)?api\/(?:auth\/(?:login|register|reset-password|complete-password-reset)|profiles\/(?:kid-login|verify-pin|verify-parent-pin)|mpesa\/stkpush)\/?$/.test(p);
  if (sensitive) return credentialLimiter(req, res, next);
  next();
});

// Resolve the device session (parent or kid) before any route runs. A valid
// session is authoritative: its account/profile override client-supplied
// headers, so a browser cannot reach another household by editing a header.
app.use(async (req, res, next) => {
  try {
    // Never treat browser supplied account/profile identifiers as credentials.
    delete req.headers['x-account-id'];
    delete req.headers['x-profile-id'];
    delete req.headers['x-user-id'];
    const token = tokenFromRequest(req);
    if (token) {
      const session = await resolveSession(token);
      if (session) {
        req.session = session;
        req.headers['x-account-id'] = session.account_id;
        if (session.profile_id) req.headers['x-profile-id'] = session.profile_id;
      }
    }
  } catch (_) {
    // A session lookup failure must never take down public routes.
  }
  next();
});

// Healthcheck endpoints
const healthHandler = (req, res) => {
  res.json({
    status: 'ok',
    service: 'Tunza Family Video Platform',
    timestamp: new Date().toISOString()
  });
};
app.get('/api/health', healthHandler);
app.get('/tunza/api/health', healthHandler);

// Mount API routes at both root (/api) and subpath (/tunza/api) for seamless deployment
const mountRoutes = (prefix) => {
  app.use(`${prefix}/videos`, videosRouter);
  app.use(`${prefix}/pools`, poolsRouter);
  app.use(`${prefix}/profiles`, profilesRouter);
  app.use(`${prefix}/categories`, categoriesRouter);
  app.use(`${prefix}/auth/tokens`, tokensRouter);
  app.use(`${prefix}/auth/token`, tokensRouter);
  app.use(`${prefix}/auth`, authRouter);
  app.use(`${prefix}/metadata`, metadataRouter);
  app.use(`${prefix}/plans`, plansRouter);
  app.use(`${prefix}/mpesa`, mpesaRouter);
  app.use(`${prefix}/share`, shareRouter);
  app.use(`${prefix}/billing`, billingRouter);
  app.use(`${prefix}/admin`, adminRouter);
  app.use(`${prefix}/account`, accountRouter);
  app.use(`${prefix}/safety`, safetyRouter);
  app.use(`${prefix}/watch`, watchRouter);
};

mountRoutes('/api');
mountRoutes('/tunza/api');

// Serve static frontend assets from server/public
const publicDir = path.join(__dirname, 'public');
if (fs.existsSync(publicDir)) {
  app.use(express.static(publicDir));
  app.use('/tunza', express.static(publicDir));
}

// Catch-all route to serve the Vue 3 SPA frontend for all non-API paths
app.use((req, res, next) => {
  if (req.method !== 'GET') {
    return next();
  }
  if (req.path.startsWith('/api') || req.path.startsWith('/tunza/api')) {
    return next();
  }

  const indexPath = path.join(__dirname, 'public', 'index.html');
  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.status(200).send(`
      <!DOCTYPE html>
      <html>
        <head><title>Tunza API Server</title></head>
        <body style="font-family: system-ui; max-width: 600px; margin: 50px auto; padding: 20px; line-height: 1.6;">
          <h2>🚀 Tunza Server is Running</h2>
          <p>The backend API is active on port ${PORT}.</p>
          <p>To view the full app, please run <code>npm run build</code> to compile the frontend, or launch <code>npm run dev</code> for local development.</p>
          <p>Health check: <a href="/api/health">/api/health</a></p>
        </body>
      </html>
    `);
  }
});

// API 404 handler
app.use(['/api', '/tunza/api'], (req, res) => {
  res.status(404).json({ error: `Tunza API route ${req.method} ${req.url} not found.` });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('SERVER ERROR:', err.message, err.stack);
  res.status(500).json({ error: err.message || 'Internal Server Error' });
});

// Initialize DB and start listening
let dbReady;
async function ensureDb() {
  if (!dbReady) dbReady = initDb();
  return dbReady;
}

if (require.main === module) {
  ensureDb().then(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`=======================================================`);
      console.log(`🎬 TUNZA — Family Video Curation Platform`);
      console.log(`📡 Backend running on port ${PORT}`);
      console.log(`🌐 Local Root:   http://localhost:${PORT}`);
      console.log(`🌐 Subpath URL:  http://localhost:${PORT}/tunza`);
      console.log(`🔌 Healthcheck:  http://localhost:${PORT}/api/health`);
      console.log(`=======================================================`);
    });
  }).catch(err => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });
}

module.exports = app;
module.exports.ensureDb = ensureDb;
