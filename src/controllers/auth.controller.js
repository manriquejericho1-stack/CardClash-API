const { matchedData } = require('express-validator');
const authService = require('../services/auth.service');
const { toJson: toUserJson } = require('./user.controller');

async function register(req, res) {
  const data = matchedData(req, { locations: ['body'] });
  const user = await authService.register(data);
  res.status(201).json({ user: toUserJson(user) });
}

async function login(req, res) {
  const data = matchedData(req, { locations: ['body'] });
  const { token, token_type, expires_in, user } = await authService.login(data);
  res.status(200).json({
    token,
    token_type,
    expires_in,
    user: toUserJson(user),
  });
}

async function me(req, res) {
  const user = await authService.me(req.user.user_id);
  res.status(200).json({ user: toUserJson(user) });
}

module.exports = {
  register,
  login,
  me,
};
