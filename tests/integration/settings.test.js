const request = require('supertest');
const { setupDb, resetDb, teardownDb } = require('../helpers');
const config = require('../../src/config/env');
const createApp = require('../../src/app');

const original = { ...config };

beforeAll(setupDb);
beforeEach(resetDb);
afterEach(function () {
  Object.assign(config, original);
});
afterAll(teardownDb);

function login(app, ip) {
  return request(app).post('/api/auth/login').set('X-Forwarded-For', ip)
    .send({ email: 'nobody@test.com', password: 'WrongPass1' });
}

describe('Login limit', function () {
  test('too many attempts return 429, and each visitor behind the proxy has their own limit', async function () {
    Object.assign(config, { authRateLimit: 2, trustProxy: 1 });
    const app = createApp();
    expect((await login(app, '203.0.113.1')).status).toBe(401);
    expect((await login(app, '203.0.113.1')).status).toBe(401);
    const blocked = await login(app, '203.0.113.1');
    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual({ status: 'error', message: 'Too many attempts, try again later' });
    expect((await login(app, '203.0.113.2')).status).toBe(401);
  });
});

describe('CORS', function () {
  test('only the configured website may read the answers', async function () {
    Object.assign(config, { corsOrigin: ['https://tracker.example.com'] });
    const app = createApp();
    const allowed = await request(app).get('/api/health').set('Origin', 'https://tracker.example.com');
    expect(allowed.headers['access-control-allow-origin']).toBe('https://tracker.example.com');
    const other = await request(app).get('/api/health').set('Origin', 'https://other.example.com');
    expect(other.status).toBe(200);
    expect(other.headers['access-control-allow-origin']).toBeUndefined();
  });

  test('without configuration every website is allowed', async function () {
    Object.assign(config, { corsOrigin: '*' });
    const res = await request(createApp()).get('/api/health').set('Origin', 'https://other.example.com');
    expect(res.headers['access-control-allow-origin']).toBe('*');
  });
});
