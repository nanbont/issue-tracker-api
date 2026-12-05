const { setupDb, resetDb, teardownDb, api, createUser, PASSWORD } = require('../helpers');

beforeAll(setupDb);
beforeEach(resetDb);
afterAll(teardownDb);

describe('Authentication', function () {
  const valid = { name: 'New User', email: 'new@test.com', password: 'Secret123' };

  test('registers a new user (201) and always assigns the member role', async function () {
    const res = await api().post('/api/auth/register').send({ ...valid, role: 'admin' });
    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user.email).toBe('new@test.com');
    expect(res.body.user.role).toBe('member'); // privilege escalation attempt ignored
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  test('rejects invalid registration input with 400 and field details', async function () {
    const res = await api().post('/api/auth/register').send({ name: 'A', email: 'not-an-email', password: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.status).toBe('error');
    const fields = [];
    for (const detail of res.body.details) {
      fields.push(detail.field);
    }
    expect(fields).toEqual(expect.arrayContaining(['name', 'email', 'password']));
  });

  test('rejects a duplicate e-mail with 409', async function () {
    await api().post('/api/auth/register').send(valid);
    const res = await api().post('/api/auth/register').send(valid);
    expect(res.status).toBe(409);
  });

  test('logs in with correct credentials (200) and returns a JWT', async function () {
    await createUser('member', 'Login User', 'login@test.com');
    const res = await api().post('/api/auth/login').send({ email: 'login@test.com', password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.token.split('.')).toHaveLength(3);
  });

  test('rejects wrong password and unknown e-mail with the same 401 message', async function () {
    await createUser('member', 'Login User', 'login@test.com');
    const wrong = await api().post('/api/auth/login').send({ email: 'login@test.com', password: 'WrongPass1' });
    const unknown = await api().post('/api/auth/login').send({ email: 'nobody@test.com', password: 'WrongPass1' });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.message).toBe(unknown.body.message);
  });

  test('GET /auth/me needs a token (401) and returns the user with a valid one', async function () {
    const { auth } = await createUser('member', 'Me');
    const noToken = await api().get('/api/auth/me');
    expect(noToken.status).toBe(401);
    const badToken = await api().get('/api/auth/me').set('Authorization', 'Bearer garbage');
    expect(badToken.status).toBe(401);
    const res = await api().get('/api/auth/me').set(auth);
    expect(res.status).toBe(200);
    expect(res.body.user.name).toBe('Me');
  });

  test('logout revokes the token', async function () {
    const { auth } = await createUser('member', 'Bye');
    const logout = await api().post('/api/auth/logout').set(auth);
    expect(logout.status).toBe(200);
    const res = await api().get('/api/auth/me').set(auth);
    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/revoked/i);
  });
});