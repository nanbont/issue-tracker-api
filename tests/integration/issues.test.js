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

function make(s, who, body) {
  return api().post(`/api/projects/${s.project._id}/issues`).set(who.auth).send(body);
}

describe('Issues - CRUD and business rules', function () {
  test('a member reports an issue (201) and becomes its reporter', async function () {
    const s = await scenario();
    const res = await make(s, s.member, { title: 'Login fails', description: 'Cannot log in' });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ title: 'Login fails', status: 'open', priority: 'medium' });
    expect(res.body.data.reporter.name).toBe('Member');
  });

  test('rejects invalid input (400): short title, bad priority, unknown label id format', async function () {
    const s = await scenario();
    const res = await make(s, s.member, { title: 'ab', priority: 'urgent', labels: ['xyz'] });
    expect(res.status).toBe(400);
    expect(valuesOf(res.body.details, 'field')).toEqual(expect.arrayContaining(['title', 'priority']));
  });

  test('outsiders cannot report issues in the project (404)', async function () {
    const s = await scenario();
    expect((await make(s, s.outsider, { title: 'Sneaky issue' })).status).toBe(404);
  });

  test('anonymous users get 401', async function () {
    const s = await scenario();
    expect((await api().get(`/api/projects/${s.project._id}/issues`)).status).toBe(401);
  });

  test('a member cannot set priority/status/assignee on creation (403)', async function () {
    const s = await scenario();
    const res = await make(s, s.member, { title: 'I want critical', priority: 'critical' });
    expect(res.status).toBe(403);
  });

  test('retrieves one issue and the issue list of a project', async function () {
    const s = await scenario();
    const issue = (await make(s, s.member, { title: 'Issue number one' })).body.data;
    const one = await api().get(`/api/issues/${issue._id}`).set(s.member2.auth);
    expect(one.status).toBe(200);
    expect(one.body.data.project.key).toBe('PORTAL');
    const list = await api().get(`/api/projects/${s.project._id}/issues`).set(s.member.auth);
    expect(list.body.data).toHaveLength(1);
    expect(list.body.meta).toMatchObject({ page: 1, total: 1 });
    expect((await api().get(`/api/issues/${issue._id}`).set(s.outsider.auth)).status).toBe(404);
  });

  test('manager assigns an issue, changes priority and status (200)', async function () {
    const s = await scenario();
    const issue = (await make(s, s.member, { title: 'Issue to triage' })).body.data;
    const res = await api().patch(`/api/issues/${issue._id}`).set(s.manager.auth)
      .send({ assignee: String(s.member2.user._id), priority: 'high', status: 'in_progress' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ priority: 'high', status: 'in_progress' });
    expect(res.body.data.assignee.name).toBe('Member Two');
  });

  test('assignee must belong to the project (400)', async function () {
    const s = await scenario();
    const issue = (await make(s, s.member, { title: 'Issue to assign' })).body.data;
    const res = await api().patch(`/api/issues/${issue._id}`).set(s.manager.auth).send({ assignee: String(s.outsider.user._id) });
    expect(res.status).toBe(400);
  });

  test('ownership: the reporter edits own text (200) but cannot change status (403)', async function () {
    const s = await scenario();
    const issue = (await make(s, s.member, { title: 'Original title' })).body.data;
    const ok = await api().put(`/api/issues/${issue._id}`).set(s.member.auth).send({ title: 'Better title' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.title).toBe('Better title');
    const no = await api().patch(`/api/issues/${issue._id}`).set(s.member.auth).send({ status: 'closed' });
    expect(no.status).toBe(403);
  });

  test('PUT replaces the whole issue: fields left out go back to their defaults', async function () {
    const s = await scenario();
    const label = (await api().post(`/api/projects/${s.project._id}/labels`).set(s.manager.auth).send({ name: 'bug' })).body.data;
    const issue = (await make(s, s.manager, {
      title: 'Old title', description: 'Old text', labels: [label._id],
      status: 'in_progress', priority: 'high', assignee: String(s.member2.user._id),
    })).body.data;
    const res = await api().put(`/api/issues/${issue._id}`).set(s.manager.auth).send({ title: 'New title' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      title: 'New title', description: '', labels: [], status: 'open', priority: 'medium', assignee: null,
    });
    expect(res.body.data.reporter.name).toBe('Manager');
  });

  test('PUT without a title is rejected (400), PATCH without a title is allowed (200)', async function () {
    const s = await scenario();
    const issue = (await make(s, s.member, { title: 'Keep this title', description: 'Old text' })).body.data;
    const put = await api().put(`/api/issues/${issue._id}`).set(s.member.auth).send({ description: 'New text' });
    expect(put.status).toBe(400);
    expect(valuesOf(put.body.details, 'field')).toContain('title');
    const patch = await api().patch(`/api/issues/${issue._id}`).set(s.member.auth).send({ description: 'New text' });
    expect(patch.status).toBe(200);
    expect(patch.body.data).toMatchObject({ title: 'Keep this title', description: 'New text' });
  });

  test('PUT by the reporter keeps status, priority and assignee, and cannot set them (403)', async function () {
    const s = await scenario();
    const issue = (await make(s, s.member, { title: 'Reported by member', description: 'Old text' })).body.data;
    await api().patch(`/api/issues/${issue._id}`).set(s.manager.auth)
      .send({ status: 'in_progress', priority: 'high', assignee: String(s.member2.user._id) });
    const res = await api().put(`/api/issues/${issue._id}`).set(s.member.auth).send({ title: 'Better title' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ title: 'Better title', description: '', status: 'in_progress', priority: 'high' });
    expect(res.body.data.assignee.name).toBe('Member Two');
    const no = await api().put(`/api/issues/${issue._id}`).set(s.member.auth).send({ title: 'Better title', status: 'closed' });
    expect(no.status).toBe(403);
  });

  test('ownership: another member cannot edit or delete someone else\'s issue (403)', async function () {
    const s = await scenario();
    const issue = (await make(s, s.member, { title: 'Not yours' })).body.data;
    expect((await api().patch(`/api/issues/${issue._id}`).set(s.member2.auth).send({ title: 'Hijacked' })).status).toBe(403);
    expect((await api().delete(`/api/issues/${issue._id}`).set(s.member2.auth)).status).toBe(403);
  });

  test('the reporter deletes own issue (204) and it is gone (404)', async function () {
    const s = await scenario();
    const issue = (await make(s, s.member, { title: 'Temporary issue' })).body.data;
    expect((await api().delete(`/api/issues/${issue._id}`).set(s.member.auth)).status).toBe(204);
    expect((await api().get(`/api/issues/${issue._id}`).set(s.member.auth)).status).toBe(404);
  });

  test('labels must belong to the same project (400)', async function () {
    const s = await scenario();
    const other = (await api().post('/api/projects').set(s.manager.auth).send({ name: 'Other', key: 'OTH' })).body.data;
    const foreign = (await api().post(`/api/projects/${other._id}/labels`).set(s.manager.auth).send({ name: 'bug' })).body.data;
    expect((await make(s, s.member, { title: 'Wrong label', labels: [foreign._id] })).status).toBe(400);
  });

  test('attachment metadata is embedded in the issue and can be removed', async function () {
    const s = await scenario();
    const issue = (await make(s, s.member, { title: 'With attachment' })).body.data;
    const add = await api().post(`/api/issues/${issue._id}/attachments`).set(s.member.auth)
      .send({ filename: 'shot.png', url: 'https://example.com/shot.png', mimeType: 'image/png', size: 1234 });
    expect(add.status).toBe(201);
    expect(add.body.data.attachments).toHaveLength(1);
    const bad = await api().post(`/api/issues/${issue._id}/attachments`).set(s.member.auth).send({ filename: 'x', url: 'javascript:alert(1)' });
    expect(bad.status).toBe(400);
    const rm = await api().delete(`/api/issues/${issue._id}/attachments/${add.body.data.attachments[0]._id}`).set(s.member.auth);
    expect(rm.body.data.attachments).toHaveLength(0);
  });
});

describe('Issues - attachment limit', function () {
  test('an issue accepts 20 attachments and rejects the next one (400)', async function () {
    const s = await scenario();
    const issue = (await make(s, s.member, { title: 'Many attachments' })).body.data;
    const url = `/api/issues/${issue._id}/attachments`;
    const file = { filename: 'shot.png', url: 'https://example.com/shot.png' };
    for (let i = 0; i < 20; i += 1) {
      expect((await api().post(url).set(s.member.auth).send(file)).status).toBe(201);
    }
    const res = await api().post(url).set(s.member.auth).send(file);
    expect(res.status).toBe(400);
    expect((await api().get(`/api/issues/${issue._id}`).set(s.member.auth)).body.data.attachments).toHaveLength(20);
  });

  test('another member cannot add or remove attachments (403)', async function () {
    const s = await scenario();
    const issue = (await make(s, s.member, { title: 'With attachment' })).body.data;
    const url = `/api/issues/${issue._id}/attachments`;
    const file = { filename: 'shot.png', url: 'https://example.com/shot.png' };
    const added = await api().post(url).set(s.member.auth).send(file);
    expect((await api().post(url).set(s.member2.auth).send(file)).status).toBe(403);
    expect((await api().delete(`${url}/${added.body.data.attachments[0]._id}`).set(s.member2.auth)).status).toBe(403);
  });
});

describe('Issues - filtering and search', function () {
  async function seedIssues() {
    const s = await scenario();
    const bug = (await api().post(`/api/projects/${s.project._id}/labels`).set(s.manager.auth).send({ name: 'bug' })).body.data;
    const ui = (await api().post(`/api/projects/${s.project._id}/labels`).set(s.manager.auth).send({ name: 'ui' })).body.data;
    const a = (await make(s, s.member, { title: 'Crash on login', labels: [bug._id] })).body.data;
    const b = (await make(s, s.member, { title: 'Button colour', description: 'Wrong blue', labels: [ui._id] })).body.data;
    await make(s, s.member2, { title: 'Slow search' });
    await api().patch(`/api/issues/${a._id}`).set(s.manager.auth).send({ status: 'in_progress', assignee: String(s.member2.user._id), priority: 'high' });
    await api().patch(`/api/issues/${b._id}`).set(s.manager.auth).send({ status: 'closed' });
    return { s, bug, ui, a, b };
  }

  test('filters by status', async function () {
    const { s } = await seedIssues();
    const res = await api().get('/api/issues?status=open').set(s.member.auth);
    expect(valuesOf(res.body.data, 'title')).toEqual(['Slow search']);
  });

  test('filters by label name and by label id', async function () {
    const { s, bug } = await seedIssues();
    const byName = await api().get('/api/issues?label=bug').set(s.member.auth);
    expect(valuesOf(byName.body.data, 'title')).toEqual(['Crash on login']);
    const byId = await api().get(`/api/projects/${s.project._id}/issues?label=${bug._id}`).set(s.member.auth);
    expect(byId.body.data).toHaveLength(1);
  });

  test('filters by assignee (me, unassigned, id)', async function () {
    const { s } = await seedIssues();
    const me = await api().get('/api/issues?assignee=me').set(s.member2.auth);
    expect(valuesOf(me.body.data, 'title')).toEqual(['Crash on login']);
    const un = await api().get('/api/issues?assignee=unassigned').set(s.member.auth);
    expect(un.body.meta.total).toBe(2);
    const id = await api().get(`/api/issues?assignee=${s.member2.user._id}`).set(s.member.auth);
    expect(id.body.meta.total).toBe(1);
  });

  test('combines filters, searches text (case-insensitive) and paginates', async function () {
    const { s } = await seedIssues();
    const combo = await api().get('/api/issues?status=in_progress&priority=high&assignee=me').set(s.member2.auth);
    expect(combo.body.meta.total).toBe(1);
    const text = await api().get('/api/issues?q=BLUE').set(s.member.auth);
    expect(valuesOf(text.body.data, 'title')).toEqual(['Button colour']);
    const page = await api().get('/api/issues?limit=2&page=2&sort=createdAt').set(s.member.auth);
    expect(page.body.data).toHaveLength(1);
    expect(page.body.meta).toMatchObject({ page: 2, limit: 2, total: 3, pages: 2 });
  });

  test('rejects invalid filter values (400) and never leaks other projects\' issues', async function () {
    const { s } = await seedIssues();
    expect((await api().get('/api/issues?status=banana').set(s.member.auth)).status).toBe(400);
    expect((await api().get('/api/issues').set(s.outsider.auth)).body.data).toHaveLength(0);
    expect((await api().get('/api/issues?q=.*').set(s.member.auth)).body.data).toHaveLength(0);
  });
});
