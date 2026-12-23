const { Joi, objectId, text, pagination } = require('./common');

function idParams(...names) {
  const shape = {};
  for (const name of names) {
    shape[name] = objectId.required();
  }
  return Joi.object(shape);
}

const color = Joi.string().pattern(/^#[0-9a-fA-F]{6}$/).messages({
  'string.pattern.base': 'Color must be a hex value like #ff0000',
});

module.exports = {
  idParams,
  create: Joi.object({
    name: text().min(2).max(100).required(),
    key: Joi.string().trim().uppercase().pattern(/^[A-Z][A-Z0-9]{1,9}$/).required()
      .messages({ 'string.pattern.base': 'Key must be 2-10 characters (A-Z, 0-9), starting with a letter' }),
    description: text().max(1000).allow('').default(''),
  }),
  update: Joi.object({
    name: text().min(2).max(100),
    description: text().max(1000).allow(''),
    owner: objectId,
  }).min(1),
  list: Joi.object({ q: text().max(100), ...pagination }),
  addMember: Joi.object({ userId: objectId.required() }),
  label: Joi.object({
    name: text().min(1).max(30).required(),
    color: color,
  }),
  labelUpdate: Joi.object({
    name: text().min(1).max(30),
    color: color,
  }).min(1),
};
