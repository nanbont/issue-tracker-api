const { setupDb, resetDb, teardownDb, api, scenario } = require('../helpers');

beforeAll(setupDb);
beforeEach(resetDb);
afterAll(teardownDb);

function valuesOf(items, field) {
  const values = [];
  for (const item of items) {
    values.push(item[field]);
  }
  return values;
}

async function withIssue() {
  const s = await scenario();
  const issue = (await api().post(`/api/projects/${s.project._id}/issues`).set(s.member.auth).send({ title: 'Commented issue' })).body.data;
  return { s, issue };
}

describe('Comments', function () {
  test('a member comments on an issue (201) and comments are listed in order', async function () {
    const { s, issue } = await withIssue();
    const c1 = await api().post(`/api/issues/${issue._id}/comments`).set(s.member2.auth).send({ body: 'First!' });
    expect(c1.status).toBe(201);
    expect(c1.body.data.author.name).toBe('Member Two');
    await api().post(`/api/issues/${issue._id}/comments`).set(s.manager.auth).send({ body: 'Second' });
    const list = await api().get(`/api/issues/${issue._id}/comments`).set(s.member.auth);
    expect(list.status).toBe(200);
    expect(valuesOf(list.body.data, 'body')).toEqual(['First!', 'Second']);
  });

  test('rejects empty comments (400) and comments by outsiders (404)', async function () {
    const { s, issue } = await withIssue();
    expect((await api().post(`/api/issues/${issue._id}/comments`).set(s.member.auth).send({ body: '   ' })).status).toBe(400);
    expect((await api().post(`/api/issues/${issue._id}/comments`).set(s.outsider.auth).send({ body: 'hi' })).status).toBe(404);
  });

  test('ownership: only the author edits a comment (200 vs 403)', async function () {
    const { s, issue } = await withIssue();
    const c = (await api().post(`/api/issues/${issue._id}/comments`).set(s.member.auth).send({ body: 'Mine' })).body.data;
    const ok = await api().patch(`/api/comments/${c._id}`).set(s.member.auth).send({ body: 'Edited' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.body).toBe('Edited');
    expect((await api().patch(`/api/comments/${c._id}`).set(s.manager.auth).send({ body: 'Censored' })).status).toBe(403);
  });

  test('delete: author, project manager may delete; other members may not', async function () {
    const { s, issue } = await withIssue();
    const c = (await api().post(`/api/issues/${issue._id}/comments`).set(s.member.auth).send({ body: 'Removable' })).body.data;
    expect((await api().delete(`/api/comments/${c._id}`).set(s.member2.auth)).status).toBe(403);
    expect((await api().delete(`/api/comments/${c._id}`).set(s.manager.auth)).status).toBe(204);
    expect((await api().delete(`/api/comments/${c._id}`).set(s.manager.auth)).status).toBe(404);
  });
});
