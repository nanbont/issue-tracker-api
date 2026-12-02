const { Joi, text, pagination } = require('./common');
const { ROLES } = require('../models/constants');

const allRoles = Object.values(ROLES); 

module.exports = {
  list: Joi.object({
    role: Joi.string().valid(...allRoles),
    q: text().max(100),
    ...pagination,
  }),
  update: Joi.object({
    name: text().min(2).max(80),
    role: Joi.string().valid(...allRoles),
  }).min(1),
};