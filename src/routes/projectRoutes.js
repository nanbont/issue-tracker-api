const express = require('express');
const validate = require('../middleware/validate');
const projectSchemas = require('../validators/projectSchemas');
const { ROLES } = require('../models/constants');

function createProjectRoutes(container) {
  const controller = container.projectController;
  const authenticate = container.authMiddleware.authenticate;
  const requireRole = container.authMiddleware.requireRole;
  const idParams = projectSchemas.idParams;
  const router = express.Router();

  // Every URL in this file needs a logged-in user
  router.use(authenticate);

  // Projects
  router.get('/projects', validate(projectSchemas.list, 'query'), controller.list);
  // Role-protected: only Project Managers and Administrators can create projects
  router.post('/projects', requireRole(ROLES.PROJECT_MANAGER, ROLES.ADMIN), validate(projectSchemas.create), controller.create);
  router.get('/projects/:id', validate(idParams('id'), 'params'), controller.get);
  router.patch('/projects/:id', validate(idParams('id'), 'params'), validate(projectSchemas.update), controller.update);
  router.delete('/projects/:id', validate(idParams('id'), 'params'), controller.remove);

  // Members of a project
  router.post('/projects/:id/members', validate(idParams('id'), 'params'), validate(projectSchemas.addMember), controller.addMember);
  router.delete('/projects/:id/members/:userId', validate(idParams('id', 'userId'), 'params'), controller.removeMember);

  // Labels of a project
  router.get('/projects/:projectId/labels', validate(idParams('projectId'), 'params'), controller.listLabels);
  router.post('/projects/:projectId/labels', validate(idParams('projectId'), 'params'), validate(projectSchemas.label), controller.createLabel);
  router.patch('/labels/:id', validate(idParams('id'), 'params'), validate(projectSchemas.labelUpdate), controller.updateLabel);
  router.delete('/labels/:id', validate(idParams('id'), 'params'), controller.removeLabel);

  return router;
}

module.exports = createProjectRoutes;