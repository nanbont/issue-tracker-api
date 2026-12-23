const policy = require('../../src/services/accessPolicy');

const owner = { _id: 'm1', role: 'project_manager' };
const otherPm = { _id: 'm2', role: 'project_manager' };
const member = { _id: 'u1', role: 'member' };
const admin = { _id: 'a1', role: 'admin' };
const project = { owner: 'm1', members: ['m1', 'u1'] };

describe('accessPolicy (unit)', function () {
  test('who can manage a project', function () {
    expect(policy.canManageProject(project, owner)).toBe(true);
    expect(policy.canManageProject(project, admin)).toBe(true);
    expect(policy.canManageProject(project, otherPm)).toBe(false);
    expect(policy.canManageProject(project, member)).toBe(false);
  });
  test('who can view a project', function () {
    expect(policy.canViewProject(project, member)).toBe(true);
    expect(policy.canViewProject(project, otherPm)).toBe(false);
    expect(policy.canViewProject(project, admin)).toBe(true);
  });
  test('assertCanView hides existence (404) and assertCanManage returns 403', function () {
    expect(function () { policy.assertCanView(project, otherPm); }).toThrow(expect.objectContaining({ statusCode: 404 }));
    expect(function () { policy.assertCanManage(project, member); }).toThrow(expect.objectContaining({ statusCode: 403 }));
  });

  test('who can edit an issue: its reporter, the owning manager and an administrator', function () {
    const issue = { reporter: { _id: 'u1' } };
    expect(policy.canEditIssue(issue, project, member)).toBe(true);
    expect(policy.canEditIssue(issue, project, owner)).toBe(true);
    expect(policy.canEditIssue(issue, project, admin)).toBe(true);
    expect(policy.canEditIssue(issue, project, otherPm)).toBe(false);
    expect(policy.canEditIssue(issue, project, { _id: 'u2', role: 'member' })).toBe(false);
  });
});
