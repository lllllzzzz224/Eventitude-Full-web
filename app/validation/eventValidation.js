// app/validation/eventValidation.js

const Joi = require('joi');

const eventCreateSchema = Joi.object({
  name: Joi.string().min(1).required(),
  description: Joi.string().min(1).required(),
  location: Joi.string().min(1).required(),
  start: Joi.number().integer().min(1).required(),
  close_registration: Joi.number().integer().required(),
  max_attendees: Joi.number().integer().min(1).required()
}).unknown(false);

module.exports = { eventCreateSchema };
