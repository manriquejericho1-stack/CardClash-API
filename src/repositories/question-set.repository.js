const { Op } = require('sequelize');
const { QuestionSet, Question, Choice, GameSession } = require('../models');
const { toOffset } = require('../utils/paginate');

function findAll() {
  return QuestionSet.findAll({ order: [['id', 'ASC']] });
}

function findPaged({ hostId, page = 1, limit = 10, sort = 'id', order = 'asc', q }) {
  const where = {};
  if (hostId !== undefined && hostId !== null) {
    where.host_id = hostId;
  }
  if (q) {
    const escaped = q.replace(/[\\%_]/g, '\\$&');
    const pattern = `%${escaped}%`;
    where[Op.or] = [
      { title: { [Op.iLike]: pattern } },
      { subject: { [Op.iLike]: pattern } },
      { description: { [Op.iLike]: pattern } },
    ];
  }

  return QuestionSet.findAndCountAll({
    where,
    order: [
      [sort, order.toUpperCase()],
      ['id', 'ASC'],
    ],
    ...toOffset({ page, limit }),
  });
}

function findById(id) {
  return QuestionSet.findByPk(id);
}

function findByIdWithQuestions(id) {
  return QuestionSet.findByPk(id, {
    include: [
      {
        model: Question,
        as: 'questions',
        include: [{ model: Choice, as: 'choices' }],
      },
    ],
    order: [
      [{ model: Question, as: 'questions' }, 'position', 'ASC'],
      [
        { model: Question, as: 'questions' },
        { model: Choice, as: 'choices' },
        'choice_index',
        'ASC',
      ],
    ],
  });
}

function countSessionsUsing(id) {
  return GameSession.count({ where: { question_set_id: id } });
}

function create(data) {
  return QuestionSet.create(data);
}

function update(questionSet, changes) {
  return questionSet.update(changes);
}

function remove(questionSet) {
  return questionSet.destroy();
}

module.exports = {
  findAll,
  findPaged,
  findById,
  findByIdWithQuestions,
  countSessionsUsing,
  create,
  update,
  remove,
};
