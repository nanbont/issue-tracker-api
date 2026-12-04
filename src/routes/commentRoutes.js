const express = require('express');
const validate = require('../middleware/validate');
const commentSchemas = require('../validators/commentSchemas');
const { idParams } = require('../validators/projectSchemas');

function createCommentRoutes(container) {
  const controller = container.commentController;
  const authenticate = container.authMiddleware.authenticate;
  const router = express.Router();

 
  router.use(authenticate);

  router.get('/issues/:issueId/comments', validate(idParams('issueId'), 'params'), validate(commentSchemas.list, 'query'), controller.list);
  router.post('/issues/:issueId/comments', validate(idParams('issueId'), 'params'), validate(commentSchemas.body), controller.create);
  router.patch('/comments/:id', validate(idParams('id'), 'params'), validate(commentSchemas.body), controller.update);
  router.delete('/comments/:id', validate(idParams('id'), 'params'), controller.remove);

  return router;
}

module.exports = createCommentRoutes;