const express = require('express');
const rateLimit = require('express-rate-limit');
const validate = require('../middleware/validate');
const authSchemas = require('../validators/authSchemas');

function createAuthRoutes(container) {
  const controller = container.authController;
  const authenticate = container.authMiddleware.authenticate;
  const router = express.Router();

  
  let maxTries = 30;
  if (process.env.NODE_ENV === 'test') {
    maxTries = 10000;
  }
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: maxTries,
    standardHeaders: true,
    legacyHeaders: false,
    message: { status: 'error', message: 'Too many attempts, try again later' },
  });

  router.post('/register', limiter, validate(authSchemas.register), controller.register);
  router.post('/login', limiter, validate(authSchemas.login), controller.login);
  router.post('/logout', authenticate, controller.logout);
  router.get('/me', authenticate, controller.me);

  return router;
}

module.exports = createAuthRoutes;