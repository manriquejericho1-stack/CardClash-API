const { sequelize, Question, Choice, QuestionCard } = require('../models');

const WITH_CHOICES = {
  include: [{ model: Choice, as: 'choices' }],
  order: [[{ model: Choice, as: 'choices' }, 'choice_index', 'ASC']],
};

function listByQuestionSet(questionSetId) {
  return Question.findAll({
    where: { question_set_id: questionSetId },
    include: [{ model: Choice, as: 'choices' }],
    order: [
      ['position', 'ASC'],
      [{ model: Choice, as: 'choices' }, 'choice_index', 'ASC'],
    ],
  });
}

function findByIdInSet(questionSetId, questionId, transaction) {
  return Question.findOne({
    where: { id: questionId, question_set_id: questionSetId },
    ...WITH_CHOICES,
    ...(transaction ? { transaction } : {}),
  });
}

function countByQuestionSet(questionSetId) {
  return Question.count({ where: { question_set_id: questionSetId } });
}

function findByPositionInSet(questionSetId, position) {
  return Question.findOne({
    where: { question_set_id: questionSetId, position },
    ...WITH_CHOICES,
  });
}

function createInTransaction(questionSetId, data) {
  return sequelize.transaction(async (t) => {
    const maxPos =
      (await Question.max('position', {
        where: { question_set_id: questionSetId },
        transaction: t,
      })) || 0;

    const question = await Question.create(
      {
        question_set_id: questionSetId,
        text: data.text,
        type: data.type,
        time_limit_sec: data.time_limit_sec,
        difficulty: data.difficulty,
        points: data.points,
        position: maxPos + 1,
      },
      { transaction: t }
    );

    await Choice.bulkCreate(
      data.choices.map((choice, idx) => ({
        question_id: question.id,
        choice_index: idx + 1,
        choice_text: choice.choice_text,
        is_correct: choice.is_correct,
      })),
      { transaction: t }
    );

    await QuestionCard.create(
      {
        question_id: question.id,
        difficulty: question.difficulty,
        team_points: question.points,
        solo_points: question.points,
      },
      { transaction: t }
    );

    return findByIdInSet(questionSetId, question.id, t);
  });
}

function updateInTransaction(question, changes, newChoices) {
  return sequelize.transaction(async (t) => {
    if (Object.keys(changes).length > 0) {
      await question.update(changes, { transaction: t });
    }

    if (changes.difficulty !== undefined || changes.points !== undefined) {
      await QuestionCard.update(
        {
          difficulty: question.difficulty,
          team_points: question.points,
          solo_points: question.points,
        },
        { where: { question_id: question.id }, transaction: t }
      );
    }

    if (Array.isArray(newChoices)) {
      await Choice.destroy({ where: { question_id: question.id }, transaction: t });
      await Choice.bulkCreate(
        newChoices.map((choice, idx) => ({
          question_id: question.id,
          choice_index: idx + 1,
          choice_text: choice.choice_text,
          is_correct: choice.is_correct,
        })),
        { transaction: t }
      );
    }

    return findByIdInSet(question.question_set_id, question.id, t);
  });
}

function deleteInTransaction(question) {
  return sequelize.transaction(async (t) => {
    const questionSetId = question.question_set_id;
    await question.destroy({ transaction: t });

    const remaining = await Question.findAll({
      where: { question_set_id: questionSetId },
      order: [
        ['position', 'ASC'],
        ['id', 'ASC'],
      ],
      transaction: t,
    });

    for (let i = 0; i < remaining.length; i += 1) {
      if (remaining[i].position !== i + 1) {
        await remaining[i].update({ position: i + 1 }, { transaction: t });
      }
    }
  });
}

module.exports = {
  listByQuestionSet,
  findByIdInSet,
  countByQuestionSet,
  findByPositionInSet,
  createInTransaction,
  updateInTransaction,
  deleteInTransaction,
};
