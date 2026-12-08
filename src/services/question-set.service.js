const fs = require('fs');
const path = require('path');
const questionSetRepository = require('../repositories/question-set.repository');
const { notFound, forbidden, conflict } = require('../errors/app-error');

const COVERS_DIR = path.join(__dirname, '..', '..', 'uploads', 'covers');

async function removeFileBestEffort(filePath) {
  if (!filePath) return;
  try {
    await fs.promises.unlink(filePath);
  } catch {
    // Best-effort cleanup for rejected or replaced upload files.
  }
}

async function findOrFail(id) {
  const questionSet = await questionSetRepository.findById(id);
  if (!questionSet) {
    throw notFound('QUESTION_SET_NOT_FOUND', `No question set has the id ${id}.`);
  }
  return questionSet;
}

function isOwner(questionSet, user) {
  return questionSet.host_id === user.user_id || user.role === 'ADMIN';
}

// Rule: once a question set has been used by any game session, its questions and settings are frozen.
async function assertMutable(id) {
  const usedCount = await questionSetRepository.countSessionsUsing(id);
  if (usedCount > 0) {
    throw conflict(
      'QUESTION_SET_IN_USE',
      'This question set was used in a game session and cannot be modified.'
    );
  }
}

// Rule: a host lists their own question sets; an admin lists every set.
function list(user, filters = {}) {
  const hostId = user.role === 'ADMIN' ? null : user.user_id;
  return questionSetRepository.findPaged({ hostId, ...filters });
}

// Rule: a question set can be read by its owner, an admin, or any host if public.
async function get(id, user, { includeQuestions = false } = {}) {
  const questionSet = includeQuestions
    ? await questionSetRepository.findByIdWithQuestions(id)
    : await questionSetRepository.findById(id);

  if (!questionSet) {
    throw notFound('QUESTION_SET_NOT_FOUND', `No question set has the id ${id}.`);
  }
  if (!isOwner(questionSet, user) && !questionSet.is_public) {
    throw forbidden('This question set belongs to another host.');
  }
  return questionSet;
}

// Rule: the creator is always the caller; a client cannot assign host_id.
function create(data, user) {
  return questionSetRepository.create({
    ...data,
    host_id: user.user_id,
  });
}

// Rule: only the owning host or an admin may update an unused question set.
async function update(id, changes, user) {
  const questionSet = await findOrFail(id);
  if (!isOwner(questionSet, user)) {
    throw forbidden('This question set belongs to another host.');
  }
  await assertMutable(questionSet.id);
  return questionSetRepository.update(questionSet, changes);
}

// Rule: only the owning host or an admin may delete a question set.
async function remove(id, user) {
  const questionSet = await findOrFail(id);
  if (!isOwner(questionSet, user)) {
    throw forbidden('This question set belongs to another host.');
  }
  await questionSetRepository.remove(questionSet);
}

// Rule: only the owning host or an admin may set or replace a question set's cover picture.
async function uploadCover(id, file, user) {
  let questionSet;
  try {
    questionSet = await findOrFail(id);
    if (!isOwner(questionSet, user)) {
      throw forbidden('This question set belongs to another host.');
    }
    const previousUrl = questionSet.cover_url;
    const coverUrl = `/uploads/covers/${file.filename}`;
    const updated = await questionSetRepository.update(questionSet, { cover_url: coverUrl });

    if (previousUrl && previousUrl.startsWith('/uploads/covers/') && previousUrl !== coverUrl) {
      await removeFileBestEffort(path.join(COVERS_DIR, path.basename(previousUrl)));
    }
    return updated;
  } catch (error) {
    await removeFileBestEffort(file && file.path);
    throw error;
  }
}

module.exports = {
  findOrFail,
  isOwner,
  assertMutable,
  list,
  get,
  create,
  update,
  remove,
  uploadCover,
};
