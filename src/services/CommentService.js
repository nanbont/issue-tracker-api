const AppError = require('../utils/AppError');
const policy = require('./accessPolicy');
const { toSkipLimit, meta } = require('../utils/pagination');

class CommentService {
  constructor({ commentRepository, issueRepository, projectRepository }) {
    this.comments = commentRepository;
    this.issues = issueRepository;
    this.projects = projectRepository;
  }

 
  async _issueProject(user, issueId) {
    const issue = await this.issues.findByIdRaw(issueId);
    if (!issue) {
      throw AppError.notFound('Issue not found');
    }
    const project = await this.projects.findByIdRaw(issue.project);
    policy.assertCanView(project, user);
    return { issue, project };
  }

  
  async _loadComment(user, id) {
    const comment = await this.comments.findByIdRaw(id);
    if (!comment) {
      throw AppError.notFound('Comment not found');
    }
    const { project } = await this._issueProject(user, comment.issue);
    return { comment, project };
  }

  async list(user, issueId, query) {
    await this._issueProject(user, issueId);
    const { items, total } = await this.comments.listByIssue(issueId, toSkipLimit(query));
    return { items, meta: meta(query, total) };
  }

  async create(user, issueId, data) {
    await this._issueProject(user, issueId);
    const comment = await this.comments.create({ issue: issueId, author: user._id, body: data.body });
    return this.comments.findById(comment._id);
  }

 
  async update(user, id, data) {
    const { comment } = await this._loadComment(user, id);
    const isAuthor = policy.idOf(comment.author) === policy.idOf(user._id);
    if (!isAuthor) {
      throw AppError.forbidden('You can only edit your own comments');
    }
    return this.comments.updateById(id, { body: data.body });
  }

 
  async remove(user, id) {
    const { comment, project } = await this._loadComment(user, id);
    const isAuthor = policy.idOf(comment.author) === policy.idOf(user._id);
    if (!isAuthor && !policy.canManageProject(project, user)) {
      throw AppError.forbidden('You can only delete your own comments');
    }
    await this.comments.deleteById(id);
  }
}

module.exports = CommentService;