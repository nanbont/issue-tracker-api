const Joi = require('joi');


const objectId = Joi.string().hex().length(24).messages({
  'string.hex': '{{#label}} must be a valid id',
  'string.length': '{{#label}} must be a valid id',
});


function stripTags(value) {
  const withoutTags = value.replace(/<[a-z\/!?][^<>]*>/gi, '');
  return withoutTags.replace(/<(?=[a-z\/!?])/gi, '< ');
}
function text() {
  return Joi.string().trim().custom(stripTags, 'strip HTML tags');
}


const pagination = {
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
};

module.exports = { Joi, objectId, text, pagination };