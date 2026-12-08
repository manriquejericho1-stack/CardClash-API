const { matchedData } = require('express-validator');
const sessionService = require('../services/session.service');

function toJson(session) {
  return {
    id: session.id,
    code: session.join_code,
    question_set_id: session.question_set_id,
    host_id: session.host_id,
    mode: session.mode,
    status: session.status,
    max_players: session.max_players,
    current_position: session.current_position,
    started_at: session.started_at,
    ended_at: session.ended_at,
    created_at: session.created_at,
  };
}

async function create(req, res) {
  const payload = matchedData(req, { locations: ['body'] });
  const session = await sessionService.create(payload, req.user);
  res.status(201).json(toJson(session));
}

async function get(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const session = await sessionService.get(code);
  res.status(200).json(toJson(session));
}

async function changeStatus(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const { status } = matchedData(req, { locations: ['body'] });
  const session = await sessionService.changeStatus(code, status, req.user);
  res.status(200).json(toJson(session));
}

module.exports = {
  create,
  get,
  changeStatus,
};
