const userRepository = require('../repositories/user.repository');
const { conflict, notFound } = require('../errors/app-error');

function list() {
  return userRepository.findAll();
}

// Rule: administrators cannot modify their own role.
async function changeRole(targetUserId, role, actor) {
  if (targetUserId === actor.user_id) {
    throw conflict('SELF_ROLE_CHANGE_FORBIDDEN', 'You cannot change your own role.');
  }

  const target = await userRepository.findById(targetUserId);
  if (!target) {
    throw notFound('USER_NOT_FOUND', `No user has the id ${targetUserId}.`);
  }

  return userRepository.update(target, { role });
}

module.exports = {
  list,
  changeRole,
};
