const { setupDb, resetDb, teardownDb, api, scenario } = require('../helpers');
const { Project, Issue, Comment, Label, User } = require('../../src/models');
const { supportsTransactions } = require('../../src/utils/transaction');

let canRollBack;

beforeAll(async function () {
  await setupDb();
  canRollBack = await supportsTransactions();
  if (!canRollBack) {
    console.warn('MongoDB is not a replica set: the rollback checks are skipped. See the README.');
  }
});
beforeEach(resetDb);
afterEach(function () {
  jest.restoreAllMocks();
});
afterAll(teardownDb);

function failOn(model, method) {
  jest.spyOn(model, method).mockImplementation(function () {
    throw new Error('simulated database failure');
  });
}

async function projectWithData() {
  const s = await scenario();
  const label = (await api().post(`/api/projects/${s.project._id}/labels`).set(s.manager.auth).send({ name: 'bug' })).body.data;
  const issue = (await api().post(`/api/projects/${s.project._id}/issues`).set(s.manager.auth)
    .send({ title: 'Issue one', labels: [label._id], assignee: String(s.member.user._id) })).body.data;
  await api().post(`/api/issues/${issue._id}/comments`).set(s.member.auth).send({ body: 'hello' });
  return { ...s, label, issue };
}

describe('Transactions - a failed delete changes nothing', function () {
  test('project delete', async function () {
    const s = await projectWithData();
    failOn(Project, 'findByIdAndDelete');
    const res = await api().delete(`/api/projects/${s.project._id}`).set(s.manager.auth);
    expect(res.status).toBe(500);
    if (!canRollBack) return;
    expect(await Project.countDocuments()).toBe(1);
    expect(await Issue.countDocuments()).toBe(1);
    expect(await Comment.countDocuments()).toBe(1);
    expect(await Label.countDocuments()).toBe(1);
  });

  test('issue delete', async function () {
    const s = await projectWithData();
    failOn(Issue, 'findByIdAndDelete');
    const res = await api().delete(`/api/issues/${s.issue._id}`).set(s.manager.auth);
    expect(res.status).toBe(500);
    if (!canRollBack) return;
    expect(await Comment.countDocuments()).toBe(1);
  });

  test('label delete', async function () {
    const s = await projectWithData();
    failOn(Label, 'findByIdAndDelete');
    const res = await api().delete(`/api/labels/${s.label._id}`).set(s.manager.auth);
    expect(res.status).toBe(500);
    if (!canRollBack) return;
    expect((await Issue.findById(s.issue._id)).labels).toHaveLength(1);
  });

  test('user delete', async function () {
    const s = await projectWithData();
    failOn(User, 'deleteOne');
    const res = await api().delete(`/api/users/${s.member.user._id}`).set(s.admin.auth);
    expect(res.status).toBe(500);
    if (!canRollBack) return;
    expect((await Project.findById(s.project._id)).members).toHaveLength(3);
    expect(String((await Issue.findById(s.issue._id)).assignee)).toBe(String(s.member.user._id));
  });

  test('removing a member from a project', async function () {
    const s = await projectWithData();
    failOn(Project, 'findByIdAndUpdate');
    const res = await api().delete(`/api/projects/${s.project._id}/members/${s.member.user._id}`).set(s.manager.auth);
    expect(res.status).toBe(500);
    if (!canRollBack) return;
    expect(String((await Issue.findById(s.issue._id)).assignee)).toBe(String(s.member.user._id));
  });
});

describe('Transactions - a successful delete still works', function () {
  test('label and user deletes also clean the issues and the project', async function () {
    const s = await projectWithData();
    expect((await api().delete(`/api/labels/${s.label._id}`).set(s.manager.auth)).status).toBe(204);
    expect((await api().delete(`/api/users/${s.member.user._id}`).set(s.admin.auth)).status).toBe(204);
    const issue = await Issue.findById(s.issue._id);
    expect(issue.labels).toHaveLength(0);
    expect(issue.assignee).toBeNull();
    expect((await Project.findById(s.project._id)).members).toHaveLength(2);
  });
});
