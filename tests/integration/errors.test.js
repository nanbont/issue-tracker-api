const path = require('path');
const YAML = require('yamljs');
const { setupDb, resetDb, teardownDb, api, createUser, scenario } = require('../helpers');

beforeAll(setupDb);
beforeEach(resetDb);
afterAll(teardownDb);

describe('Bad requests never cause a server error', function () {
  test('a null character in the search text is rejected (400)', async function () {
    const user = await createUser();
    const res = await api().get('/api/issues?q=%00').set(user.auth);
    expect(res.status).toBe(400);
    expect(res.body.details[0].field).toBe('q');
  });

  test('a null character in a title is rejected (400)', async function () {
    const s = await scenario();
    const res = await api().post(`/api/projects/${s.project._id}/issues`).set(s.member.auth).send({ title: 'Bad\0title' });
    expect(res.status).toBe(400);
  });

  test('a broken percent code in the URL is rejected (400)', async function () {
    const user = await createUser();
    const res = await api().get('/api/issues/%zz').set(user.auth);
    expect(res.status).toBe(400);
    expect(res.body.status).toBe('error');
  });

  test('an unknown charset or content encoding is rejected (415)', async function () {
    const charset = await api().post('/api/auth/login').set('Content-Type', 'application/json; charset=wrong').send('{}');
    expect(charset.status).toBe(415);
    const encoding = await api().post('/api/auth/login')
      .set('Content-Type', 'application/json').set('Content-Encoding', 'wrong').send('{}');
    expect(encoding.status).toBe(415);
  });
});

describe('Unknown and protected addresses', function () {
  test('an unknown address returns 404 with and without a token', async function () {
    const user = await createUser();
    expect((await api().get('/api/unknown')).status).toBe(404);
    expect((await api().get('/api/unknown').set(user.auth)).status).toBe(404);
  });

  test('every documented endpoint except register and login needs a token (401)', async function () {
    const { paths } = YAML.load(path.join(__dirname, '..', '..', 'src', 'docs', 'openapi.yaml'));
    const open = [];
    let checked = 0;
    for (const [url, operations] of Object.entries(paths)) {
      const address = `/api${url.replace(/\{\w+\}/g, '64b7f0f0f0f0f0f0f0f0f0f0')}`;
      for (const method of ['get', 'post', 'put', 'patch', 'delete']) {
        if (!operations[method]) continue;
        const res = await api()[method](address);
        checked += 1;
        if (res.status !== 401) open.push(`${method} ${url}`);
      }
    }
    expect(checked).toBe(32);
    expect(open).toEqual(['post /auth/register', 'post /auth/login']);
  });
});
