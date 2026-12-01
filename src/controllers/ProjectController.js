const asyncHandler = require('../utils/asyncHandler');

class ProjectController {
  constructor({ projectService, labelService }) {
    this.projects = projectService;
    this.labels = labelService;

    const methodNames = [
      'list', 'get', 'create', 'update', 'remove', 'addMember', 'removeMember',
      'listLabels', 'createLabel', 'updateLabel', 'removeLabel',
    ];
    for (const name of methodNames) {
      const methodWithBadge = this[name].bind(this);
      this[name] = asyncHandler(methodWithBadge);
    }
  }

  
  async list(req, res) {
    const { items, meta } = await this.projects.list(req.user, req.validatedQuery);
    res.json({ data: items, meta });
  }

 
  async get(req, res) {
    const project = await this.projects.get(req.user, req.params.id);
    res.json({ data: project });
  }


  
  async create(req, res) {
    const project = await this.projects.create(req.user, req.body);
    res.status(201).json({ data: project });
  }

   async update(req, res) {
    const project = await this.projects.update(req.user, req.params.id, req.body);
    res.json({ data: project });
  }

   async remove(req, res) {
    await this.projects.remove(req.user, req.params.id);
    res.status(204).end();
  }


  async addMember(req, res) {
    const project = await this.projects.addMember(req.user, req.params.id, req.body.userId);
    res.json({ data: project });
  }

  
  async removeMember(req, res) {
    const project = await this.projects.removeMember(req.user, req.params.id, req.params.userId);
    res.json({ data: project });
  }

  
  async listLabels(req, res) {
    const labels = await this.labels.list(req.user, req.params.projectId);
    res.json({ data: labels });
  }

  
  async createLabel(req, res) {
    const label = await this.labels.create(req.user, req.params.projectId, req.body);
    res.status(201).json({ data: label });
  }

 
  async updateLabel(req, res) {
    const label = await this.labels.update(req.user, req.params.id, req.body);
    res.json({ data: label });
  }

 
  async removeLabel(req, res) {
    await this.labels.remove(req.user, req.params.id);
    res.status(204).end();
  }
}

module.exports = ProjectController;