const questionRepository = require('../repositories/question.repository');
const questionSetService = require('./question-set.service');
const { badRequest, forbidden, notFound } = require('../errors/app-error');

function assertExactlyOneCorrectChoice(choices) {
  if (!Array.isArray(choices) || choices.length < 2) {
    throw badRequest('INVALID_CHOICES', 'A question must include at least 2 choices.');
  }
  const correctCount = choices.filter((choice) => choice && choice.is_correct === true).length;
  if (correctCount !== 1) {
    throw badRequest('INVALID_CHOICES', 'Exactly one choice must be marked as correct.');
  }
}

async function findQuestionOrFail(questionSetId, questionId) {
  const question = await questionRepository.findByIdInSet(questionSetId, questionId);
  if (!question) {
    throw notFound(
      'QUESTION_NOT_FOUND',
      `No question with id ${questionId} belongs to question set ${questionSetId}.`
    );
  }
  return question;
}

// Rule: a set's questions may be listed by its owner, an admin, or any host if public.
async function list(questionSetId, user) {
  const questionSet = await questionSetService.findOrFail(questionSetId);
  if (!questionSetService.isOwner(questionSet, user) && !questionSet.is_public) {
    throw forbidden('This question set belongs to another host.');
  }
  return questionRepository.listByQuestionSet(questionSet.id);
}

// Rule: only the owning host or an admin may add questions to an unused question set.
async function create(questionSetId, data, user) {
  const questionSet = await questionSetService.findOrFail(questionSetId);
  if (!questionSetService.isOwner(questionSet, user)) {
    throw forbidden('This question set belongs to another host.');
  }
  await questionSetService.assertMutable(questionSet.id);
  assertExactlyOneCorrectChoice(data.choices);

  return questionRepository.createInTransaction(questionSet.id, {
    text: data.text,
    type: data.type ?? 'MULTIPLE_CHOICE',
    time_limit_sec: data.time_limit_sec ?? 30,
    difficulty: data.difficulty ?? 'MEDIUM',
    points: data.points ?? 1000,
    choices: data.choices,
  });
}

// Rule: only the owning host or an admin may update questions on an unused question set.
async function update(questionSetId, questionId, payload, user) {
  const questionSet = await questionSetService.findOrFail(questionSetId);
  if (!questionSetService.isOwner(questionSet, user)) {
    throw forbidden('This question set belongs to another host.');
  }
  await questionSetService.assertMutable(questionSet.id);

  const question = await findQuestionOrFail(questionSet.id, questionId);
  const { choices, ...changes } = payload;
  if (choices !== undefined) {
    assertExactlyOneCorrectChoice(choices);
  }

  return questionRepository.updateInTransaction(question, changes, choices);
}

// Rule: only the owning host or an admin may remove questions from an unused question set.
async function remove(questionSetId, questionId, user) {
  const questionSet = await questionSetService.findOrFail(questionSetId);
  if (!questionSetService.isOwner(questionSet, user)) {
    throw forbidden('This question set belongs to another host.');
  }
  await questionSetService.assertMutable(questionSet.id);

  const question = await findQuestionOrFail(questionSet.id, questionId);
  await questionRepository.deleteInTransaction(question);
}

module.exports = {
  assertExactlyOneCorrectChoice,
  list,
  create,
  update,
  remove,
};
