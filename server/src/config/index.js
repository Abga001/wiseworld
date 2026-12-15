require('dotenv').config({ quiet: true });

const env = process.env.NODE_ENV || 'development';
const isTest = env === 'test';

function required(name, fallbackForDev) {
  const value = process.env[name];
  if (value) return value;
  if (env !== 'production' && fallbackForDev !== undefined) return fallbackForDev;
  throw new Error(`Missing required environment variable: ${name}`);
}

const config = {
  env,
  isTest,
  isProd: env === 'production',

  // Change the product name here and in client/src/config.js.
  appName: process.env.APP_NAME || 'WiseWorld',

  port: Number(process.env.PORT) || 4000,
  // The built website to serve alongside the API (blank = don't serve it, e.g. in development).
  webDir: process.env.WEB_DIR !== undefined
    ? process.env.WEB_DIR
    : env === 'production'
      ? require('path').join(__dirname, '../../../client/dist')
      : '',
  mongoUrl: required('MONGO_URL', 'mongodb://127.0.0.1:27017/wiseworld'),
  // Public web address, used in email links. Production: https://wiseworld.uk
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  // Sites allowed to call the API from a browser (comma-separated).
  corsOrigins: (process.env.CORS_ORIGINS || process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),

  jwtSecret: required('JWT_SECRET', 'dev-only-secret-change-me'),
  sessionDays: Number(process.env.SESSION_DAYS) || 14,
  cookieName: 'ww_session',

  verifyTokenHours: 24,
  resetTokenMinutes: 60,

  // Accounts are switched off on the live site for now. Set SIGNUP_OPEN=true to turn
  // sign-up back on. Local development and tests keep it on so the auth code stays tested.
  signupOpen: process.env.SIGNUP_OPEN ? process.env.SIGNUP_OPEN === 'true' : env !== 'production',

  // Closed beta: when INVITE_ONLY=true, sign-up needs one of INVITE_CODES.
  inviteOnly: process.env.INVITE_ONLY === 'true',
  inviteCodes: (process.env.INVITE_CODES || '')
    .split(',')
    .map((c) => c.trim().toUpperCase())
    .filter(Boolean),

  imports: {
    // Run imports inside the API every N hours (0 = off; use `npm run import` instead).
    everyHours: Number(process.env.IMPORT_EVERY_HOURS) || 0,
    nhsKeywords: (process.env.NHS_KEYWORDS || '')
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean),
    nhsMaxPages: Number(process.env.NHS_MAX_PAGES) || 5,
    adzuna: {
      appId: process.env.ADZUNA_APP_ID || '',
      appKey: process.env.ADZUNA_APP_KEY || '',
      categories: (process.env.ADZUNA_CATEGORIES || 'it-jobs,engineering-jobs,scientific-qa-jobs,healthcare-nursing-jobs')
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean),
      maxPages: Number(process.env.ADZUNA_MAX_PAGES) || 3,
      maxDaysOld: Number(process.env.ADZUNA_MAX_DAYS_OLD) || 30,
    },
    reed: {
      apiKey: process.env.REED_API_KEY || '',
      maxPages: Number(process.env.REED_MAX_PAGES) || 2,
      // true = leave out adverts from recruitment agencies
      directEmployersOnly: process.env.REED_DIRECT_EMPLOYERS_ONLY === 'true',
    },
  },

  email: {
    from: process.env.EMAIL_FROM || 'WiseWorld <no-reply@wiseworld.uk>',
    smtpUrl: process.env.SMTP_URL || '', // empty = print emails to the console
  },
};

module.exports = config;
