const asyncHandler = require('../utils/asyncHandler');

class IssueController {
  constructor({ issueService }) {
    this.issues = issueService;

    const methodNames = [
      'listByProject', 'search', 'get', 'create', 'update', 'replace', 'remove',
      'addAttachment', 'removeAttachment',
    ];
    for (const name of methodNames) {
      const methodWithBadge = this[name].bind(this);
      this[name] = asyncHandler(methodWithBadge);
    }
  }

 
  async listByProject(req, res) {
    const { items, meta } = await this.issues.search(req.user, req.validatedQuery, req.params.projectId);
    res.json({ data: items, meta });
  }

 
  async search(req, res) {
    const { items, meta } = await this.issues.search(req.user, req.validatedQuery);
    res.json({ data: items, meta });
  }

 
  async get(req, res) {
    const issue = await this.issues.get(req.user, req.params.id);
    res.json({ data: issue });
  }

  
  async create(req, res) {
    const issue = await this.issues.create(req.user, req.params.projectId, req.body);
    res.status(201).json({ data: issue });
  }

 
  async update(req, res) {
    const issue = await this.issues.update(req.user, req.params.id, req.body);
    res.json({ data: issue });
  }

  
  async replace(req, res) {
    const issue = await this.issues.replace(req.user, req.params.id, req.body);
    res.json({ data: issue });
  }


  async remove(req, res) {
    await this.issues.remove(req.user, req.params.id);
    res.status(204).end();
  }

 
  async addAttachment(req, res) {
    const issue = await this.issues.addAttachment(req.user, req.params.id, req.body);
    res.status(201).json({ data: issue });
  }

  
  async removeAttachment(req, res) {
    const issue = await this.issues.removeAttachment(req.user, req.params.id, req.params.attachmentId);
    res.json({ data: issue });
  }
}

module.exports = IssueController;