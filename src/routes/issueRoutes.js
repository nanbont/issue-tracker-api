const express = require('express');
const validate = require('../middleware/validate');
const issueSchemas = require('../validators/issueSchemas');
const { idParams } = require('../validators/projectSchemas');

function createIssueRoutes(container) {
  const controller = container.issueController;
  const authenticate = container.authMiddleware.authenticate;
  const router = express.Router();

  
  router.use(authenticate);

  
  router.get('/projects/:projectId/issues', validate(idParams('projectId'), 'params'), validate(issueSchemas.list, 'query'), controller.listByProject);
  router.post('/projects/:projectId/issues', validate(idParams('projectId'), 'params'), validate(issueSchemas.create), controller.create);

  
  router.get('/issues', validate(issueSchemas.list, 'query'), controller.search);
  router.get('/issues/:id', validate(idParams('id'), 'params'), controller.get);
  router.patch('/issues/:id', validate(idParams('id'), 'params'), validate(issueSchemas.update), controller.update);
  router.put('/issues/:id', validate(idParams('id'), 'params'), validate(issueSchemas.replace), controller.replace);
  router.delete('/issues/:id', validate(idParams('id'), 'params'), controller.remove);

  
  router.post('/issues/:id/attachments', validate(idParams('id'), 'params'), validate(issueSchemas.attachment), controller.addAttachment);
  router.delete('/issues/:id/attachments/:attachmentId', validate(idParams('id', 'attachmentId'), 'params'), controller.removeAttachment);

  return router;
}

module.exports = createIssueRoutes;