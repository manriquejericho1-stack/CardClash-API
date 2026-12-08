const env = require('../config/env');
const password = require('../security/password');
const token = require('../security/token');
const userRepository = require('../repositories/user.repository');
const { unauthorized } = require('../errors/app-error');

// Rule: self-registered accounts always receive the PLAYER role.
async function register({ school_id, full_name, email, password: plainPassword }) {
  const passwordHash = await password.hash(plainPassword);
  return userRepository.create({
    school_id,
    full_name,
    email,
    password_hash: passwordHash,
    role: 'PLAYER',
  });
}

// Rule: unknown school IDs and wrong passwords produce identical 401 responses and timing.
async function login({ school_id, password: plainPassword }) {
  const user = await userRepository.findForLogin(school_id);
  const ok = await password.matches(plainPassword, user ? user.password_hash : null);
  if (!ok) {
    throw unauthorized('Invalid school ID or password.', 'INVALID_CREDENTIALS');
  }

  return {
    token: token.issue(user),
    token_type: 'Bearer',
    expires_in: env.jwt.expiresIn,
    user,
  };
}

async function me(userId) {
  const user = await userRepository.findById(userId);
  if (!user) {
    throw unauthorized('This account no longer exists.', 'INVALID_TOKEN');
  }
  return user;
}

module.exports = {
  register,
  login,
  me,
};
