const { matchedData } = require('express-validator');
const questionSetService = require('../services/question-set.service');
const { envelope } = require('../utils/paginate');
const { toQuestionJson } = require('../serializers/question.serializer');

function toJson(questionSet, { includeQuestions = false } = {}) {
  const body = {
    id: questionSet.id,
    title: questionSet.title,
    description: questionSet.description,
    subject: questionSet.subject,
    grade_level: questionSet.grade_level,
    is_public: questionSet.is_public,
    cover_url: questionSet.cover_url ?? null,
    host_id: questionSet.host_id,
    created_at: questionSet.created_at,
  };

  if (includeQuestions && Array.isArray(questionSet.questions)) {
    body.questions = [...questionSet.questions]
      .sort((a, b) => a.position - b.position)
      .map(toQuestionJson);
  }

  return body;
}

async function list(req, res) {
  const query = matchedData(req, { locations: ['query'] });
  const page = query.page ?? 1;
  const limit = query.limit ?? 10;
  const sort = query.sort ?? 'id';
  const order = query.order ?? 'asc';
  const { q } = query;

  const { rows, count } = await questionSetService.list(req.user, {
    page,
    limit,
    sort,
    order,
    q,
  });
  res.status(200).json(envelope(rows.map((s) => toJson(s)), count, { page, limit }));
}

async function get(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const { include } = matchedData(req, { locations: ['query'] });
  const includeQuestions = include === 'questions';
  const questionSet = await questionSetService.get(id, req.user, { includeQuestions });
  res.status(200).json(toJson(questionSet, { includeQuestions }));
}

async function create(req, res) {
  const data = matchedData(req, { locations: ['body'] });
  const questionSet = await questionSetService.create(data, req.user);
  res.status(201).json(toJson(questionSet));
}

async function update(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const changes = matchedData(req, { locations: ['body'] });
  const questionSet = await questionSetService.update(id, changes, req.user);
  res.status(200).json(toJson(questionSet));
}

async function remove(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  await questionSetService.remove(id, req.user);
  res.status(204).end();
}

async function uploadCover(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const questionSet = await questionSetService.uploadCover(id, req.file, req.user);
  res.status(200).json(toJson(questionSet));
}

module.exports = {
  list,
  get,
  create,
  update,
  remove,
  uploadCover,
};
