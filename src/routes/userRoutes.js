const express = require('express');
const validate = require('../middleware/validate');
const userSchemas = require('../validators/userSchemas');
const { idParams } = require('../validators/projectSchemas');
const { ROLES } = require('../models/constants');

function createUserRoutes(container) {
  const controller = container.userController;
  const authenticate = container.authMiddleware.authenticate;
  const requireRole = container.authMiddleware.requireRole;
  const router = express.Router();

 
  router.use('/users', authenticate);

  router.get('/users', requireRole(ROLES.ADMIN, ROLES.PROJECT_MANAGER), validate(userSchemas.list, 'query'), controller.list);
  router.get('/users/:id', requireRole(ROLES.ADMIN, ROLES.PROJECT_MANAGER), validate(idParams('id'), 'params'), controller.get);
  router.patch('/users/:id', requireRole(ROLES.ADMIN), validate(idParams('id'), 'params'), validate(userSchemas.update), controller.update);
  router.delete('/users/:id', requireRole(ROLES.ADMIN), validate(idParams('id'), 'params'), controller.remove);

  return router;
}

module.exports = createUserRoutes;