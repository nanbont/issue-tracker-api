require('dotenv').config({ quiet: true });

const EXAMPLE_SECRET = 'change-me-to-a-long-random-string';
const MIN_SECRET_LENGTH = 32;

function checkSecret(secret, nodeEnv) {
  if (!secret) {
    throw new Error('Missing required environment variable JWT_SECRET. Copy .env.example to .env first.');
  }
  const isWeak = secret === EXAMPLE_SECRET || secret.length < MIN_SECRET_LENGTH;
  if (nodeEnv === 'production' && isWeak) {
    throw new Error(`JWT_SECRET must be a random value with at least ${MIN_SECRET_LENGTH} characters in production.`);
  }
}

function parseOrigins(text) {
  const origins = (text || '').split(',').map((origin) => origin.trim().replace(/\/$/, '')).filter(Boolean);
  return origins.length > 0 ? origins : '*';
}

function load() {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const isTest = nodeEnv === 'test';
  checkSecret(process.env.JWT_SECRET, nodeEnv);

  return {
    nodeEnv,
    port: parseInt(process.env.PORT, 10) || 3000,
    mongoUri: isTest
      ? process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/issue_tracker_test'
      : process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/issue_tracker',
    jwtSecret: process.env.JWT_SECRET,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '2h',
    bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS, 10) || 12,
    corsOrigin: parseOrigins(process.env.CORS_ORIGIN),
    trustProxy: parseInt(process.env.TRUST_PROXY, 10) || 0,
    authRateLimit: isTest ? 10000 : 30,
  };
}

module.exports = load();
