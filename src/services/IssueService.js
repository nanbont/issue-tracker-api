const AppError = require('../utils/AppError');
const policy = require('./accessPolicy');
const { toSkipLimit, meta } = require('../utils/pagination');
const escapeRegex = require('../utils/escapeRegex');

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

const MANAGER_FIELDS = ['status', 'priority', 'assignee'];
const MANAGER_DEFAULTS = { status: 'open', priority: 'medium', assignee: null };

class IssueService {
  constructor({ issueRepository, projectRepository, labelRepository, commentRepository, runInTransaction }) {
    this.issues = issueRepository;
    this.projects = projectRepository;
    this.labels = labelRepository;
    this.comments = commentRepository;
    this.runInTransaction = runInTransaction;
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

  async search(user, query, forcedProjectId) {
    const filter = {};
    const projectId = forcedProjectId || query.project;

    if (projectId) {
      const project = await this._project(projectId);
      policy.assertCanView(project, user);
      filter.project = projectId;
    } else if (!policy.isAdmin(user)) {
      const visibleIds = await this.projects.idsVisibleTo(user._id);
      filter.project = { $in: visibleIds };
    }

    if (query.status) {
      filter.status = query.status;
    }
    if (query.priority) {
      filter.priority = query.priority;
    }
    if (query.assignee === 'me') {
      filter.assignee = user._id;
    } else if (query.assignee === 'unassigned') {
      filter.assignee = null;
    } else if (query.assignee) {
      filter.assignee = query.assignee;
    }

    if (query.label) {
      if (OBJECT_ID.test(query.label)) {
        filter.labels = query.label;
      } else {
        let scope;
        if (projectId) {
          scope = [projectId];
        }
        const found = await this.labels.findByName(query.label, scope);
        const labelIds = [];
        for (const label of found) {
          labelIds.push(label._id);
        }
        filter.labels = { $in: labelIds };
      }
    }

    if (query.q) {
      const search = { $regex: escapeRegex(query.q), $options: 'i' };
      filter.$or = [{ title: search }, { description: search }];
    }

    const sortText = query.sort || '-createdAt';
    let sortField = sortText;
    let direction = 1;
    if (sortText.startsWith('-')) {
      sortField = sortText.slice(1);
      direction = -1;
    }
    const sort = {};
    sort[sortField] = direction;
    sort._id = -1;

    const { skip, limit } = toSkipLimit(query);
    const { items, total } = await this.issues.list({ filter, sort, skip, limit });
    return { items, meta: meta(query, total) };
  }

  async update(user, id, data) {
    const { issue, project } = await this._load(user, id);
    const isReporter = policy.idOf(issue.reporter) === policy.idOf(user._id);
    if (!isReporter && !policy.canManageProject(project, user)) {
      throw AppError.forbidden('Only the reporter or the project manager can edit this issue');
    }
    this._assertManagerFields(data, project, user);
    await this._assertAssignee(project, data.assignee);
    await this._assertLabels(project._id, data.labels);
    return this.issues.updateById(id, data);
  }

  async replace(user, id, data) {
    const { project } = await this._load(user, id);
    let fullData = data;
    if (policy.canManageProject(project, user)) {
      fullData = { ...MANAGER_DEFAULTS, ...data };
    }
    return this.update(user, id, fullData);
  }

  async remove(user, id) {
    const { issue, project } = await this._load(user, id);
    const isReporter = policy.idOf(issue.reporter) === policy.idOf(user._id);
    if (!isReporter && !policy.canManageProject(project, user)) {
      throw AppError.forbidden('Only the reporter or the project manager can delete this issue');
    }
    await this.runInTransaction(async (session) => {
      await this.comments.deleteByIssue(id, session);
      await this.issues.deleteById(id, session);
    });
  }

  async addAttachment(user, id, data) {
    const { issue, project } = await this._load(user, id);
    const isReporter = policy.idOf(issue.reporter) === policy.idOf(user._id);
    if (!isReporter && !policy.canManageProject(project, user)) {
      throw AppError.forbidden('Only the reporter or the project manager can attach files');
    }
    return this.issues.addAttachment(id, data);
  }

  async removeAttachment(user, id, attachmentId) {
    const { issue, project } = await this._load(user, id);
    const isReporter = policy.idOf(issue.reporter) === policy.idOf(user._id);
    if (!isReporter && !policy.canManageProject(project, user)) {
      throw AppError.forbidden('Only the reporter or the project manager can remove attachments');
    }
    let attachmentExists = false;
    for (const attachment of issue.attachments) {
      if (String(attachment._id) === String(attachmentId)) {
        attachmentExists = true;
      }
    }
    if (!attachmentExists) {
      throw AppError.notFound('Attachment not found');
    }
    return this.issues.removeAttachment(id, attachmentId);
  }
}

module.exports = IssueService;
