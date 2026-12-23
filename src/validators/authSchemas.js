const { Joi, text } = require('./common');

const password = Joi.string().min(8).max(72).pattern(/[A-Za-z]/).pattern(/\d/).messages({
  'string.min': 'Password must be at least 8 characters long',
  'string.pattern.base': 'Password must contain at least one letter and one digit',
});

module.exports = {
  register: Joi.object({
    name: text().min(2).max(80).required(),
    email: Joi.string().trim().lowercase().email().max(254).required(),
    password: password.required(),
  }),
  login: Joi.object({
    email: Joi.string().trim().lowercase().email().required(),
    password: Joi.string().max(72).required(),
  }),
};
