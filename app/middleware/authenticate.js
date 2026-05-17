const Users = require('../models/user.model');

module.exports = async function authenticate(req, res, next) {
  try {
    const token = req.header('X-Authorization');
    if (!token) return res.sendStatus(401);
    const user = await Users.findBySessionToken(token);
    if (!user) return res.sendStatus(401);
    req.user = user;
    req.session_token = token;
    next();
  } catch {
    return res.sendStatus(500);
  }
};
