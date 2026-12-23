const { setupDb, resetDb, teardownDb, api, createUser, scenario, PASSWORD } = require('../helpers');

beforeAll(setupDb);
beforeEach(resetDb);
afterAll(teardownDb);

describe('Administrator user management', function () {
  test('restricted operation: a member cannot list users (403), anonymous gets 401', async function () {
    const member = await createUser('member', 'Plain');
    expect((await api().get('/api/users').set(member.auth)).status).toBe(403);
    expect((await api().get('/api/users')).status).toBe(401);
  });

  test('admin lists and filters users', async function () {
    const admin = await createUser('admin', 'Boss');
    await createUser('member', 'Zed');
    await createUser('project_manager', 'Pam');
    const all = await api().get('/api/users').set(admin.auth);
    expect(all.body.meta.total).toBe(3);
    const pms = await api().get('/api/users?role=project_manager').set(admin.auth);
    expect(pms.body.data).toHaveLength(1);
    const q = await api().get('/api/users?q=zed').set(admin.auth);
    expect(q.body.data[0].name).toBe('Zed');
    expect(q.body.data[0].passwordHash).toBeUndefined();
  });

  test('admin promotes a user (200); invalid role is rejected (400); members cannot (403)', async function () {
    const admin = await createUser('admin', 'Boss');
    const target = await createUser('member', 'Target');
    const ok = await api().patch(`/api/users/${target.user._id}`).set(admin.auth).send({ role: 'project_manager' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.role).toBe('project_manager');
    expect((await api().patch(`/api/users/${target.user._id}`).set(admin.auth).send({ role: 'god' })).status).toBe(400);
    expect((await api().patch(`/api/users/${target.user._id}`).set(target.auth).send({ role: 'admin' })).status).toBe(403);
  });

  test('admin deletes a user (204) but not themselves (400) or a user who owns projects (409)', async function () {
    const admin = await createUser('admin', 'Boss');
    const member = await createUser('member', 'Gone');
    const pm = await createUser('project_manager', 'Owner');
    await api().post('/api/projects').set(pm.auth).send({ name: 'Owned', key: 'OWN' });
    expect((await api().delete(`/api/users/${member.user._id}`).set(admin.auth)).status).toBe(204);
    expect((await api().get(`/api/users/${member.user._id}`).set(admin.auth)).status).toBe(404);
    expect((await api().delete(`/api/users/${admin.user._id}`).set(admin.auth)).status).toBe(400);
    expect((await api().delete(`/api/users/${pm.user._id}`).set(admin.auth)).status).toBe(409);
  });

  test('admin manages any project (update and delete) without being its owner', async function () {
    const admin = await createUser('admin', 'Boss');
    const pm = await createUser('project_manager', 'Owner');
    const p = (await api().post('/api/projects').set(pm.auth).send({ name: 'Managed', key: 'MAN' })).body.data;
    expect((await api().patch(`/api/projects/${p._id}`).set(admin.auth).send({ name: 'Renamed' })).status).toBe(200);
    expect((await api().delete(`/api/projects/${p._id}`).set(admin.auth)).status).toBe(204);
  });

  test('a manager who owns projects cannot be changed to member (409), one without projects can (200)', async function () {
    const s = await scenario();
    const free = await createUser('project_manager', 'Free');
    const owner = await api().patch(`/api/users/${s.manager.user._id}`).set(s.admin.auth).send({ role: 'member' });
    expect(owner.status).toBe(409);
    expect((await api().get(`/api/users/${s.manager.user._id}`).set(s.admin.auth)).body.data.role).toBe('project_manager');
    const ok = await api().patch(`/api/users/${free.user._id}`).set(s.admin.auth).send({ role: 'member' });
    expect(ok.status).toBe(200);
  });
});

describe('Deleting a user keeps their issues and comments', function () {
  async function deletedMember() {
    const s = await scenario();
    const issue = (await api().post(`/api/projects/${s.project._id}/issues`).set(s.member.auth).send({ title: 'Keep this issue' })).body.data;
    await api().post(`/api/issues/${issue._id}/comments`).set(s.member.auth).send({ body: 'Keep this comment' });
    const res = await api().delete(`/api/users/${s.member.user._id}`).set(s.admin.auth);
    expect(res.status).toBe(204);
    return { ...s, issue };
  }

  test('the issue and the comment show "Deleted user" and no personal data', async function () {
    const s = await deletedMember();
    const issue = await api().get(`/api/issues/${s.issue._id}`).set(s.manager.auth);
    expect(issue.body.data.reporter.name).toBe('Deleted user');
    const comments = await api().get(`/api/issues/${s.issue._id}/comments`).set(s.manager.auth);
    expect(comments.body.data[0].author.name).toBe('Deleted user');
    expect(JSON.stringify([issue.body, comments.body])).not.toContain('member@test.com');
  });

  test('the account cannot be used, found or changed any more', async function () {
    const s = await deletedMember();
    const url = `/api/users/${s.member.user._id}`;
    expect((await api().get('/api/auth/me').set(s.member.auth)).status).toBe(401);
    expect((await api().post('/api/auth/login').send({ email: 'member@test.com', password: PASSWORD })).status).toBe(401);
    expect((await api().get(url).set(s.admin.auth)).status).toBe(404);
    expect((await api().patch(url).set(s.admin.auth).send({ role: 'admin' })).status).toBe(404);
    expect((await api().get('/api/users').set(s.admin.auth)).body.meta.total).toBe(4);
    const add = await api().post(`/api/projects/${s.project._id}/members`).set(s.manager.auth).send({ userId: String(s.member.user._id) });
    expect(add.status).toBe(404);
  });

  test('the e-mail address can be registered again (201)', async function () {
    await deletedMember();
    const res = await api().post('/api/auth/register').send({ name: 'New Member', email: 'member@test.com', password: PASSWORD });
    expect(res.status).toBe(201);
  });
});
