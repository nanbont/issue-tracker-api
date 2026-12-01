const AppError = require('../utils/AppError');


function validate(schema, source = 'body') {
  return function validateMiddleware(req, res, next) {
    const options = { abortEarly: false, stripUnknown: true, convert: true };
    const { value, error } = schema.validate(req[source], options);

    if (error) {
      const details = [];
      for (const problem of error.details) {
        details.push({
          field: problem.path.join('.'),
          message: problem.message.replace(/"/g, "'"),
        });
      }
      return next(AppError.badRequest('Validation failed', details));
    }

    if (source === 'query') {
      req.validatedQuery = value;
    } else {
      req[source] = value;
    }
    next();
  };
}

module.exports = validate;