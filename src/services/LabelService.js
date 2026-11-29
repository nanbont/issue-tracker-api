const AppError = require('../utils/AppError');
const policy = require('./accessPolicy');

class LabelService {
  constructor({ labelRepository, projectRepository, issueRepository }) {
    this.labels = labelRepository;
    this.projects = projectRepository;
    this.issues = issueRepository;
  }

  
  async _project(id) {
    const project = await this.projects.findByIdRaw(id);
    if (!project) {
      throw AppError.notFound('Project not found');
    }
    return project;
  }

  
  async _labelWithProject(labelId) {
    const label = await this.labels.findById(labelId);
    if (!label) {
      throw AppError.notFound('Label not found');
    }
    const project = await this._project(label.project);
    return { label, project };
  }

  async list(user, projectId) {
    const project = await this._project(projectId);
    policy.assertCanView(project, user);
    return this.labels.findByProject(projectId);
  }

  async create(user, projectId, data) {
    const project = await this._project(projectId);
    policy.assertCanManage(project, user);
    try {
      return await this.labels.create({ ...data, project: projectId });
    } catch (error) {
      if (error.code === 11000) {
        throw AppError.conflict(`Label '${data.name}' already exists in this project`);
      }
      throw error;
    }
  }

  async update(user, labelId, data) {
    const { project } = await this._labelWithProject(labelId);
    policy.assertCanManage(project, user);
    try {
      return await this.labels.updateById(labelId, data);
    } catch (error) {
      if (error.code === 11000) {
        throw AppError.conflict('Another label with that name already exists in this project');
      }
      throw error;
    }
  }

  async remove(user, labelId) {
    const { project } = await this._labelWithProject(labelId);
    policy.assertCanManage(project, user);
    await this.issues.pullLabel(labelId); // keep references consistent
    await this.labels.deleteById(labelId);
  }
}

module.exports = LabelService;