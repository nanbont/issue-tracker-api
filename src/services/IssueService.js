const AppError = require('../utils/AppError');
const policy = require('./accessPolicy');
const { toSkipLimit, meta } = require('../utils/pagination');


function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}


const OBJECT_ID = /^[0-9a-fA-F]{24}$/;


const MANAGER_FIELDS = ['status', 'priority', 'assignee'];

class IssueService {
  constructor({ issueRepository, projectRepository, labelRepository, commentRepository }) {
    this.issues = issueRepository;
    this.projects = projectRepository;
    this.labels = labelRepository;
    this.comments = commentRepository;
  }

 
  async _project(projectId) {
    const project = await this.projects.findByIdRaw(projectId);
    if (!project) {
      throw AppError.notFound('Project not found');
    }
    return project;
  }

 
  async _load(user, id) {
    const issue = await this.issues.findById(id);
    if (!issue) {
      throw AppError.notFound('Issue not found');
    }
    const project = await this._project(issue.project._id);
    policy.assertCanView(project, user);
    return { issue, project };
  }

  
  _assertManagerFields(data, project, user) {
    const used = [];
    for (const field of MANAGER_FIELDS) {
      if (data[field] !== undefined) {
        used.push(field);
      }
    }
    if (used.length > 0 && !policy.canManageProject(project, user)) {
      throw AppError.forbidden(`Only the project manager can set: ${used.join(', ')}`);
    }
  }

    async _assertAssignee(project, assigneeId) {
    if (assigneeId && !policy.isMember(project, { _id: assigneeId })) {
      throw AppError.badRequest('Assignee must be a member of the project');
    }
  }

 
  async _assertLabels(projectId, labelIds) {
    if (!labelIds || labelIds.length === 0) {
      return;
    }
    const found = await this.labels.findByIds(labelIds);
    let ok = found.length === labelIds.length;
    for (const label of found) {
      if (String(label.project) !== String(projectId)) {
        ok = false;
      }
    }
    if (!ok) {
      throw AppError.badRequest('All labels must exist and belong to the same project as the issue');
    }
  }

  async create(user, projectId, data) {
    const project = await this._project(projectId);
    policy.assertCanView(project, user);
    this._assertManagerFields(data, project, user);
    await this._assertAssignee(project, data.assignee);
    await this._assertLabels(projectId, data.labels);
    const issue = await this.issues.create({ ...data, project: projectId, reporter: user._id });
    return this.issues.findById(issue._id);
  }

  async get(user, id) {
    const { issue } = await this._load(user, id);
    return issue;
  }
}

module.exports = IssueService;