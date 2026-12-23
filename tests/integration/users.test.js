const { setupDb, resetDb, teardownDb, api, createUser } = require('../helpers');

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
});
