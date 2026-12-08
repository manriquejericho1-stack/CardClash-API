const crypto = require('crypto');
const gameInfo = require('../config/game-info');
const sessionRepository = require('../repositories/session.repository');
const questionSetService = require('../services/question-set.service');
const { constraintOf } = require('../errors/db-errors');
const { conflict, forbidden, notFound } = require('../errors/app-error');

const NEXT_STATUS = {
  LOBBY: ['RUNNING', 'CLOSED'],
  RUNNING: ['CLOSED'],
  CLOSED: [],
};

// Six-digit code without leading zero (100000 to 999999).
function generateJoinCode() {
  return String(crypto.randomInt(100000, 1000000));
}

async function findOrFail(code) {
  const session = await sessionRepository.findByCode(code);
  if (!session) {
    throw notFound('SESSION_NOT_FOUND', `No game session has join code ${code}.`);
  }
  return session;
}

// Rule: only the owning host, an admin, or anyone if the set is public may launch a game with it.
async function create({ question_set_id, mode = 'SOLO', max_players }, user) {
  const questionSet = await questionSetService.findOrFail(question_set_id);
  const mayUse =
    questionSet.host_id === user.user_id ||
    questionSet.is_public ||
    user.role === 'ADMIN';

  if (!mayUse) {
    throw forbidden('This question set belongs to another host.');
  }

  for (let attempt = 1; attempt <= 5; attempt += 1) {
    try {
      return await sessionRepository.create({
        join_code: generateJoinCode(),
        question_set_id: questionSet.id,
        host_id: user.user_id,
        mode,
        max_players: max_players ?? gameInfo.max_players,
        status: 'LOBBY',
        current_position: 0,
      });
    } catch (error) {
      if (constraintOf(error) !== 'uq_game_sessions_join_code') throw error;
    }
  }

  throw new Error('Could not generate a unique join code after 5 attempts.');
}

function get(code) {
  return findOrFail(code);
}

// Rule: only the host of the session or an admin may advance or close its status.
async function changeStatus(code, status, user) {
  const session = await findOrFail(code);
  if (session.host_id !== user.user_id && user.role !== 'ADMIN') {
    throw forbidden('This game session belongs to another host.');
  }

  if (!NEXT_STATUS[session.status].includes(status)) {
    throw conflict(
      'INVALID_STATUS_CHANGE',
      `A ${session.status} game session cannot become ${status}.`
    );
  }

  const changes = { status };
  if (status === 'RUNNING') {
    changes.started_at = new Date();
  }
  if (status === 'CLOSED') {
    if (!session.started_at) changes.started_at = new Date();
    changes.ended_at = new Date();
  }

  return sessionRepository.update(session, changes);
}

module.exports = {
  findOrFail,
  create,
  get,
  changeStatus,
};
