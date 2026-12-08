const crypto = require('crypto');
const gameInfo = require('../config/game-info');
const sessionRepository = require('../repositories/session.repository');
const questionRepository = require('../repositories/question.repository');
const gameplayRepository = require('../repositories/gameplay.repository');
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

// Rule: only the host of the session or an admin may start, advance, or close a game session.
async function update(code, payload, user) {
  const session = await findOrFail(code);
  if (session.host_id !== user.user_id && user.role !== 'ADMIN') {
    throw forbidden('This game session belongs to another host.');
  }

  const { status, current_position: nextPosition } = payload;

  if (status !== undefined) {
    if (!NEXT_STATUS[session.status].includes(status)) {
      throw conflict(
        'INVALID_STATUS_CHANGE',
        `A ${session.status} game session cannot become ${status}.`
      );
    }

    const now = new Date();
    if (status === 'RUNNING') {
      const totalQuestions = await questionRepository.countByQuestionSet(session.question_set_id);
      if (totalQuestions === 0) {
        throw conflict('NO_QUESTIONS_IN_SET', 'Add at least one question before starting this game.');
      }

      return sessionRepository.update(session, {
        status: 'RUNNING',
        started_at: now,
        current_position: 1,
        question_started_at: now,
      });
    }

    const changes = {
      status: 'CLOSED',
      ended_at: now,
      ...(session.started_at ? {} : { started_at: now }),
    };
    return gameplayRepository.finalizeClosedSession(session, changes);
  }

  if (nextPosition !== undefined) {
    if (session.status !== 'RUNNING') {
      throw conflict(
        'SESSION_NOT_RUNNING',
        'Question position can advance only while the game is running.'
      );
    }

    const totalQuestions = await questionRepository.countByQuestionSet(session.question_set_id);
    if (session.current_position >= totalQuestions && nextPosition > session.current_position) {
      throw conflict('NO_MORE_QUESTIONS', 'There are no more questions in this question set.');
    }

    if (nextPosition !== session.current_position + 1) {
      throw conflict(
        'NOT_NEXT_QUESTION',
        `Expected next question position ${session.current_position + 1}, received ${nextPosition}.`
      );
    }

    if (nextPosition > totalQuestions) {
      throw conflict('NO_MORE_QUESTIONS', 'There are no more questions in this question set.');
    }

    return sessionRepository.update(session, {
      current_position: nextPosition,
      question_started_at: new Date(),
    });
  }

  return session;
}

function changeStatus(code, status, user) {
  return update(code, { status }, user);
}

module.exports = {
  findOrFail,
  create,
  get,
  update,
  changeStatus,
};
