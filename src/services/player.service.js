const playerRepository = require('../repositories/player.repository');
const sessionService = require('../services/session.service');
const { constraintOf } = require('../errors/db-errors');
const { conflict } = require('../errors/app-error');

async function join(code, nickname, user) {
  const session = await sessionService.findOrFail(code);

  // Rejoin: return the caller's existing seat before checking running/lobby/capacity rules.
  const existing = await playerRepository.findSeat(session.id, user.user_id);
  if (existing) {
    const updated = await playerRepository.markSeen(existing);
    const seat = await playerRepository.findPhysicalSeat(session.id, user.user_id);
    return { session, player: updated, seat, created: false };
  }

  // Hub Contract v1.2: one running game per account at a time.
  const elsewhere = await playerRepository.findRunningSeatElsewhere(user.user_id, session.id);
  if (elsewhere) {
    throw conflict(
      'ALREADY_IN_GAME',
      'You are still playing another game. Finish it first.'
    );
  }

  // New seats are allowed only while the session is in LOBBY and below capacity.
  if (session.status === 'CLOSED') {
    throw conflict('SESSION_ENDED', 'This game session has ended.');
  }
  if (session.status !== 'LOBBY') {
    throw conflict('SESSION_NOT_JOINABLE', 'This game session has already started.');
  }

  const taken = await playerRepository.countBySession(session.id);
  if (taken >= session.max_players) {
    throw conflict('SESSION_FULL', 'This game session is full.');
  }

  try {
    const { player, seat } = await playerRepository.createWithSeat({
      sessionId: session.id,
      userId: user.user_id,
      nickname,
    });
    return { session, player, seat, created: true };
  } catch (error) {
    const constraint = constraintOf(error);
    if (constraint === 'uq_seat_game_user' || constraint === 'uq_players_session_user') {
      const seatRow = await playerRepository.findSeat(session.id, user.user_id);
      if (seatRow) {
        const seat = await playerRepository.findPhysicalSeat(session.id, user.user_id);
        return { session, player: seatRow, seat, created: false };
      }
    }
    throw error;
  }
}

async function list(code) {
  const session = await sessionService.findOrFail(code);
  return playerRepository.listBySession(session.id);
}

module.exports = {
  join,
  list,
};
