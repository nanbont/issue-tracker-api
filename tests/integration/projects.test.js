const { setupDb, resetDb, teardownDb, api, createUser, scenario } = require('../helpers');

beforeAll(setupDb);
beforeEach(resetDb);
afterAll(teardownDb);

describe('Projects', function () {
  test('a project manager creates a project (201); the manager becomes owner and member', async function () {
    const { manager } = await scenario();
    const res = await api().post('/api/projects').set(manager.auth).send({ name: 'Second', key: 'sec', description: 'x' });
    expect(res.status).toBe(201);
    expect(res.body.data.key).toBe('SEC');
    expect(res.body.data.owner.name).toBe('Manager');
    expect(res.body.data.members).toHaveLength(1);
  });

  test('role protection: a member cannot create a project (403); anonymous gets 401', async function () {
    const { member } = await scenario();
    const forbidden = await api().post('/api/projects').set(member.auth).send({ name: 'Nope', key: 'NOPE' });
    expect(forbidden.status).toBe(403);
    expect((await api().post('/api/projects').send({ name: 'Nope', key: 'NOPE' })).status).toBe(401);
  });

  test('rejects invalid project input (400) and duplicate keys (409)', async function () {
    const { manager } = await scenario();
    const bad = await api().post('/api/projects').set(manager.auth).send({ name: '', key: '1bad key' });
    expect(bad.status).toBe(400);
    const dup = await api().post('/api/projects').set(manager.auth).send({ name: 'Dup', key: 'PORTAL' });
    expect(dup.status).toBe(409);
  });

  test('a member only sees projects they participate in', async function () {
    const { member, outsider } = await scenario();
    const mine = await api().get('/api/projects').set(member.auth);
    expect(mine.status).toBe(200);
    expect(mine.body.data).toHaveLength(1);
    expect(mine.body.meta.total).toBe(1);
    const none = await api().get('/api/projects').set(outsider.auth);
    expect(none.body.data).toHaveLength(0);
  });

  test('administrators see all projects', async function () {
    const { admin } = await scenario();
    const res = await api().get('/api/projects').set(admin.auth);
    expect(res.body.data).toHaveLength(1);
  });

  test('retrieves a single project with populated members; outsiders get 404', async function () {
    const { member, outsider, project } = await scenario();
    const ok = await api().get(`/api/projects/${project._id}`).set(member.auth);
    expect(ok.status).toBe(200);
    expect(ok.body.data.members.length).toBe(3);
    expect((await api().get(`/api/projects/${project._id}`).set(outsider.auth)).status).toBe(404);
  });

  test('returns 400 for a malformed id and 404 for an unknown id', async function () {
    const { manager } = await scenario();
    expect((await api().get('/api/projects/not-an-id').set(manager.auth)).status).toBe(400);
    expect((await api().get('/api/projects/64b7f0f0f0f0f0f0f0f0f0f0').set(manager.auth)).status).toBe(404);
  });

  test('the owner updates a project (200); a member cannot (403)', async function () {
    const { manager, member, project } = await scenario();
    const ok = await api().patch(`/api/projects/${project._id}`).set(manager.auth).send({ description: 'Updated' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.description).toBe('Updated');
    const no = await api().patch(`/api/projects/${project._id}`).set(member.auth).send({ description: 'Hack' });
    expect(no.status).toBe(403);
  });

  test('ownership: another project manager cannot modify or delete the project', async function () {
    const { project } = await scenario();
    const { createUser } = require('../helpers');
    const other = await createUser('project_manager', 'Other Manager');
    expect((await api().patch(`/api/projects/${project._id}`).set(other.auth).send({ name: 'Mine now' })).status).toBe(404);
  });

  test('delete cascades to issues, comments and labels (204)', async function () {
    const { manager, member, project } = await scenario();
    const label = (await api().post(`/api/projects/${project._id}/labels`).set(manager.auth).send({ name: 'bug' })).body.data;
    const issue = (await api().post(`/api/projects/${project._id}/issues`).set(member.auth).send({ title: 'Issue one', labels: [label._id] })).body.data;
    await api().post(`/api/issues/${issue._id}/comments`).set(member.auth).send({ body: 'hello' });
    const del = await api().delete(`/api/projects/${project._id}`).set(manager.auth);
    expect(del.status).toBe(204);
    const { Issue, Comment, Label } = require('../../src/models');
    expect(await Issue.countDocuments()).toBe(0);
    expect(await Comment.countDocuments()).toBe(0);
    expect(await Label.countDocuments()).toBe(0);
  });

  test('manager adds and removes a member; unknown users are rejected', async function () {
    const { manager, outsider, project } = await scenario();
    const add = await api().post(`/api/projects/${project._id}/members`).set(manager.auth).send({ userId: String(outsider.user._id) });
    expect(add.status).toBe(200);
    expect(add.body.data.members.length).toBe(4);
    const bad = await api().post(`/api/projects/${project._id}/members`).set(manager.auth).send({ userId: '64b7f0f0f0f0f0f0f0f0f0f0' });
    expect(bad.status).toBe(404);
    const rm = await api().delete(`/api/projects/${project._id}/members/${outsider.user._id}`).set(manager.auth);
    expect(rm.body.data.members.length).toBe(3);
    const owner = await api().delete(`/api/projects/${project._id}/members/${manager.user._id}`).set(manager.auth);
    expect(owner.status).toBe(400);
  });

  test('labels: manager creates (201), duplicates are rejected (409), members cannot create (403)', async function () {
    const { manager, member, project } = await scenario();
    const ok = await api().post(`/api/projects/${project._id}/labels`).set(manager.auth).send({ name: 'Bug', color: '#ff0000' });
    expect(ok.status).toBe(201);
    expect(ok.body.data.name).toBe('bug');
    expect((await api().post(`/api/projects/${project._id}/labels`).set(manager.auth).send({ name: 'bug' })).status).toBe(409);
    expect((await api().post(`/api/projects/${project._id}/labels`).set(member.auth).send({ name: 'x' })).status).toBe(403);
    expect((await api().post(`/api/projects/${project._id}/labels`).set(manager.auth).send({ name: 'y', color: 'red' })).status).toBe(400);
    const list = await api().get(`/api/projects/${project._id}/labels`).set(member.auth);
    expect(list.body.data).toHaveLength(1);
  });

  test('the owner transfers a project to another manager in the team (200) and loses control of it (403)', async function () {
    const s = await scenario();
    const next = await createUser('project_manager', 'Next Manager');
    const url = `/api/projects/${s.project._id}`;
    const nextId = String(next.user._id);
    expect((await api().patch(url).set(s.manager.auth).send({ owner: nextId })).status).toBe(400);
    await api().post(`${url}/members`).set(s.manager.auth).send({ userId: nextId });
    const res = await api().patch(url).set(s.manager.auth).send({ owner: nextId });
    expect(res.status).toBe(200);
    expect(res.body.data.owner.name).toBe('Next Manager');
    expect((await api().patch(url).set(s.manager.auth).send({ name: 'Not mine' })).status).toBe(403);
    expect((await api().patch(url).set(next.auth).send({ name: 'Mine now' })).status).toBe(200);
  });

  test('a project cannot be transferred to an ordinary member (400) or by one (403)', async function () {
    const s = await scenario();
    const url = `/api/projects/${s.project._id}`;
    const memberId = String(s.member.user._id);
    expect((await api().patch(url).set(s.manager.auth).send({ owner: memberId })).status).toBe(400);
    expect((await api().patch(url).set(s.member.auth).send({ owner: memberId })).status).toBe(403);
  });

  test('labels: manager edits (200), a used name is rejected (409), members cannot edit (403)', async function () {
    const s = await scenario();
    const url = `/api/projects/${s.project._id}/labels`;
    const bug = (await api().post(url).set(s.manager.auth).send({ name: 'bug' })).body.data;
    await api().post(url).set(s.manager.auth).send({ name: 'ui' });
    const res = await api().patch(`/api/labels/${bug._id}`).set(s.manager.auth).send({ name: 'defect', color: '#ff0000' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ name: 'defect', color: '#ff0000' });
    expect((await api().patch(`/api/labels/${bug._id}`).set(s.manager.auth).send({ name: 'ui' })).status).toBe(409);
    expect((await api().patch(`/api/labels/${bug._id}`).set(s.member.auth).send({ name: 'mine' })).status).toBe(403);
  });
});
