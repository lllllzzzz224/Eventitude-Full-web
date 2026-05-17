const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const Joi = require('joi');
const Users = require('../models/user.model');

const userCreateSchema = Joi.object({
  first_name: Joi.string().min(1).required(),
  last_name: Joi.string().min(1).required(),
  email: Joi.string().email().required(),
 password: Joi.string()
   .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,30}$/)
   .required()
}).unknown(false);

exports.register = async (req, res) => {
  try {
    const { error, value } = userCreateSchema.validate(req.body);
    if (error) return res.status(400).json({ error_message: error.message });

    const existingUser = await Users.findByEmail(value.email);
    if (existingUser) return res.status(400).json({ error_message: 'Email already exists' });

    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync(value.password, salt);
    const user_id = await Users.create({
      first_name: value.first_name,
      last_name: value.last_name,
      email: value.email,
      passwordHash: hash,
      salt
    });
    return res.status(201).json({ user_id });
  } catch (e) {
    return res.status(500).json({ error_message: 'Server error' });
  }
};


const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
}).unknown(false);

exports.login = async (req, res) => {
  try {
    const { error, value } = loginSchema.validate(req.body);
    if (error) return res.status(400).json({ error_message: error.message });

    const user = await Users.findByEmail(value.email);
    if (!user || !bcrypt.compareSync(value.password, user.password))
      return res.status(400).json({ error_message: 'Incorrect email or password' });

    if (user.session_token)
      return res.status(200).json({ user_id: user.user_id, session_token: user.session_token });

    const token = crypto.randomBytes(24).toString('hex');
    await Users.setSessionToken(user.user_id, token);
    return res.status(200).json({ user_id: user.user_id, session_token: token });
  } catch {
    return res.sendStatus(500);
  }
};

exports.logout = async (req, res) => {
  try {
    const token = req.header('X-Authorization');
    const u = await Users.findBySessionToken(token);
    if (!u) return res.sendStatus(401);
    await Users.clearSessionToken(u.user_id);
    return res.sendStatus(200);
  } catch {
    return res.sendStatus(500);
  }
};
