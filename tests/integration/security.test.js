const { setupDb, resetDb, teardownDb, api, createUser, scenario } = require('../helpers');

beforeAll(setupDb);
beforeEach(resetDb);
afterAll(teardownDb);

describe('Security', function () {
  test('NoSQL injection in login is rejected (400/401), never authenticates', async function () {
    await createUser('member', 'Victim', 'victim@test.com');
    const res = await api().post('/api/auth/login').send({ email: { $gt: '' }, password: { $gt: '' } });
    expect([400, 401]).toContain(res.status);
    expect(res.body.token).toBeUndefined();
  });

  test('operators in query strings are rejected or sanitised', async function () {
    const { member } = await scenario();
    const res = await api().get('/api/issues?status[$ne]=open').set(member.auth);
    expect(res.status).toBe(400);
  });

  test('HTML in free text is stripped (stored XSS defence)', async function () {
    const s = await scenario();
    const res = await api().post(`/api/projects/${s.project._id}/issues`).set(s.member.auth)
      .send({ title: 'Hello <script>alert(1)</script>world', description: '<img src=x onerror=alert(1)>text' });
    expect(res.status).toBe(201);
    expect(res.body.data.title).not.toMatch(/[<>]/);
    expect(res.body.data.description).toBe('text');
  });

  test('normal text with < and > is saved unchanged', async function () {
    const s = await scenario();
    const res = await api().post(`/api/projects/${s.project._id}/issues`).set(s.member.auth)
      .send({ title: 'Total is wrong when 5 < 6', description: '5 < 6 and 7 > 2' });
    expect(res.status).toBe(201);
    expect(res.body.data.title).toBe('Total is wrong when 5 < 6');
    expect(res.body.data.description).toBe('5 < 6 and 7 > 2');
  });

  test('mass assignment: reporter/project/_id in the body are ignored', async function () {
    const s = await scenario();
    const res = await api().post(`/api/projects/${s.project._id}/issues`).set(s.member.auth)
      .send({ title: 'Mass assign', reporter: String(s.admin.user._id), _id: '64b7f0f0f0f0f0f0f0f0f0f0' });
    expect(res.status).toBe(201);
    expect(res.body.data.reporter.name).toBe('Member');
    expect(res.body.data._id).not.toBe('64b7f0f0f0f0f0f0f0f0f0f0');
  });

  test('password hashes are never returned and are bcrypt-hashed in the database', async function () {
    const res = await api().post('/api/auth/register').send({ name: 'Hash Test', email: 'hash@test.com', password: 'Secret123' });
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|\$2[aby]\$/);
    const { User } = require('../../src/models');
    const stored = await User.findOne({ email: 'hash@test.com' }).select('+passwordHash');
    expect(stored.passwordHash).toMatch(/^\$2[aby]\$/);
    expect(stored.passwordHash).not.toContain('Secret123');
  });

  test('security headers are set (helmet) and errors are JSON', async function () {
    const res = await api().get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
    const nf = await api().get('/api/does-not-exist');
    expect(nf.headers['content-type']).toMatch(/json/);
  });

  test('malformed JSON gives 400, not 500', async function () {
    const res = await api().post('/api/auth/login').set('Content-Type', 'application/json').send('{"email": ');
    expect(res.status).toBe(400);
  });

  test('a token for a deleted user stops working (401)', async function () {
    const u = await createUser('member', 'Ghost');
    const { User } = require('../../src/models');
    await User.deleteOne({ _id: u.user._id });
    expect((await api().get('/api/auth/me').set(u.auth)).status).toBe(401);
  });

  test('a tampered token is rejected (401)', async function () {
    const u = await createUser('member', 'Tamper');
    const bad = u.token.slice(0, -3) + 'abc';
    expect((await api().get('/api/auth/me').set('Authorization', `Bearer ${bad}`)).status).toBe(401);
  });
});
