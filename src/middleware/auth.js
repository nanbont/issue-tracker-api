const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

function createAuthMiddleware(authService) {
 
  async function checkToken(req, res, next) {
    const header = req.headers.authorization || '';
    const parts = header.split(' ');
    const scheme = parts[0];
    const token = parts[1];

    if (scheme !== 'Bearer' || !token) {
      throw AppError.unauthorized('Missing Bearer token in Authorization header');
    }

    const result = await authService.authenticate(token);
    req.user = result.user;
    req.token = result.token;
    next();
  }
  const authenticate = asyncHandler(checkToken);

 
  function requireRole(...roles) {
    return function checkRole(req, res, next) {
      if (!req.user) {
        return next(AppError.unauthorized());
      }
      if (!roles.includes(req.user.role)) {
        return next(AppError.forbidden(`This action requires one of the roles: ${roles.join(', ')}`));
      }
      next();
    };
  }

  return { authenticate, requireRole };
}

module.exports = createAuthMiddleware;