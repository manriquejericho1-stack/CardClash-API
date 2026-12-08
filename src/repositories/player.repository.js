const { Op } = require('sequelize');
const { sequelize, GameSession, Player, Seat } = require('../models');

function findSeat(sessionId, userId) {
  return Player.findOne({
    where: { session_id: sessionId, user_id: userId },
  });
}

function findPhysicalSeat(sessionId, userId) {
  return Seat.findOne({
    where: { game: sessionId, user_id: userId },
  });
}

function findRunningSeatElsewhere(userId, sessionId) {
  return Player.findOne({
    where: {
      user_id: userId,
      session_id: { [Op.ne]: sessionId },
    },
    include: [
      {
        model: GameSession,
        as: 'session',
        where: { status: 'RUNNING' },
        attributes: ['id', 'join_code'],
      },
    ],
  });
}

function listBySession(sessionId) {
  return Player.findAll({
    where: { session_id: sessionId },
    order: [['id', 'ASC']],
  });
}

function leaderboardBySession(sessionId, limit = 10) {
  return Player.findAll({
    where: { session_id: sessionId },
    order: [
      ['score', 'DESC'],
      ['id', 'ASC'],
    ],
    limit,
  });
}

function countBySession(sessionId) {
  return Player.count({ where: { session_id: sessionId } });
}

function markSeen(player) {
  return player.update({ last_seen_at: new Date() });
}

function createWithSeat({ sessionId, userId, nickname }) {
  return sequelize.transaction(async (transaction) => {
    const seatNumber = (await Seat.count({ where: { game: sessionId }, transaction })) + 1;

    const seat = await Seat.create(
      {
        game: sessionId,
        user_id: userId,
        seat_number: seatNumber,
      },
      { transaction }
    );

    const player = await Player.create(
      {
        session_id: sessionId,
        user_id: userId,
        nickname,
        score: 0,
        status: 'READY',
        last_seen_at: new Date(),
      },
      { transaction }
    );

    return { player, seat };
  });
}

module.exports = {
  findSeat,
  findPhysicalSeat,
  findRunningSeatElsewhere,
  listBySession,
  leaderboardBySession,
  countBySession,
  markSeen,
  createWithSeat,
};
