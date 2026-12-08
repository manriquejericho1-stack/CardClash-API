const { matchedData } = require('express-validator');
const playerService = require('../services/player.service');

function toPlayerSummary(player) {
  return {
    player_id: player.id,
    nickname: player.nickname,
    score: player.score,
    status: player.status,
  };
}

async function join(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const { nickname } = matchedData(req, { locations: ['body'] });
  const { session, player, seat, created } = await playerService.join(code, nickname, req.user);

  res.status(created ? 201 : 200).json({
    player_id: player.id,
    nickname: player.nickname,
    score: player.score,
    status: player.status,
    seat_number: seat ? seat.seat_number : null,
    rejoined: !created,
    session: {
      code: session.join_code,
      mode: session.mode,
      status: session.status,
      current_position: session.current_position,
    },
  });
}

async function list(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const players = await playerService.list(code);
  res.status(200).json(players.map(toPlayerSummary));
}

module.exports = {
  join,
  list,
};
