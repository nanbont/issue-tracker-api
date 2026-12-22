const { Joi, objectId, text, pagination } = require('./common');
const { ISSUE_STATUSES, ISSUE_PRIORITIES } = require('../models/constants');

const fullIssue = Joi.object({
  title: text().min(3).max(150).required(),
  description: text().max(5000).allow('').default(''),
  labels: Joi.array().items(objectId).max(20).unique().default([]),
  
  priority: Joi.string().valid(...ISSUE_PRIORITIES),
  status: Joi.string().valid(...ISSUE_STATUSES),
  assignee: objectId.allow(null),
});

module.exports = {
  create: fullIssue,
  replace: fullIssue,
  update: Joi.object({
    title: text().min(3).max(150),
    description: text().max(5000).allow(''),
    labels: Joi.array().items(objectId).max(20).unique(),
    priority: Joi.string().valid(...ISSUE_PRIORITIES),
    status: Joi.string().valid(...ISSUE_STATUSES),
    assignee: objectId.allow(null),
  }).min(1),
  list: Joi.object({
    status: Joi.string().valid(...ISSUE_STATUSES),
    priority: Joi.string().valid(...ISSUE_PRIORITIES),
    label: text().max(50),
    assignee: Joi.alternatives().try(objectId, Joi.string().valid('me', 'unassigned')),
    project: objectId,
    q: text().max(100),
    sort: Joi.string().valid('createdAt', '-createdAt', 'updatedAt', '-updatedAt').default('-createdAt'),
    ...pagination,
  }),
  attachment: Joi.object({
    filename: text().max(255).required(),
    url: Joi.string().uri({ scheme: ['http', 'https'] }).max(500).required(),
    mimeType: text().max(100),
    size: Joi.number().integer().min(0).max(10 * 1024 * 1024),
  }),
};