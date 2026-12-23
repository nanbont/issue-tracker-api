const { Joi, text, pagination } = require('./common');

module.exports = {
  body: Joi.object({ body: text().min(1).max(2000).required() }),
  list: Joi.object({ ...pagination }),
};
