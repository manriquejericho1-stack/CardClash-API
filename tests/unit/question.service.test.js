jest.mock('../../src/repositories/question.repository');
jest.mock('../../src/services/question-set.service');

const questionService = require('../../src/services/question.service');
const questionRepository = require('../../src/repositories/question.repository');
const questionSetService = require('../../src/services/question-set.service');
const { conflict } = require('../../src/errors/app-error');

describe('question.service (mocked repository & questionSetService)', () => {
  const owner = { user_id: 5, role: 'HOST' };
  const ownedSet = { id: 3, host_id: 5, is_public: false };

  beforeEach(() => {
    jest.clearAllMocks();
    questionSetService.findOrFail.mockResolvedValue(ownedSet);
    questionSetService.isOwner.mockImplementation((set, user) => set.host_id === user.user_id);
    questionSetService.assertMutable.mockResolvedValue(undefined);
  });

  test('rejects two correct choices with 400 INVALID_CHOICES', async () => {
    await expect(
      questionService.create(
        3,
        {
          text: 'Two answers',
          choices: [
            { choice_text: 'A', is_correct: true },
            { choice_text: 'B', is_correct: true },
          ],
        },
        owner
      )
    ).rejects.toMatchObject({ status: 400, code: 'INVALID_CHOICES' });

    expect(questionRepository.createInTransaction).not.toHaveBeenCalled();
  });

  test('rejects zero correct choices with 400 INVALID_CHOICES', async () => {
    await expect(
      questionService.create(
        3,
        {
          text: 'No correct answer',
          choices: [
            { choice_text: 'A', is_correct: false },
            { choice_text: 'B', is_correct: false },
          ],
        },
        owner
      )
    ).rejects.toMatchObject({ status: 400, code: 'INVALID_CHOICES' });

    expect(questionRepository.createInTransaction).not.toHaveBeenCalled();
  });

  test('rejects non-owner write with 403 FORBIDDEN', async () => {
    questionSetService.isOwner.mockReturnValue(false);

    await expect(
      questionService.create(
        3,
        {
          text: 'Forbidden',
          choices: [
            { choice_text: 'A', is_correct: true },
            { choice_text: 'B', is_correct: false },
          ],
        },
        { user_id: 6, role: 'HOST' }
      )
    ).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });
  });

  test('rejects mutation when question set is already used in a game (409)', async () => {
    questionSetService.assertMutable.mockRejectedValue(
      conflict('QUESTION_SET_IN_USE', 'This question set was used in a game session.')
    );

    await expect(
      questionService.create(
        3,
        {
          text: 'Frozen',
          choices: [
            { choice_text: 'A', is_correct: true },
            { choice_text: 'B', is_correct: false },
          ],
        },
        owner
      )
    ).rejects.toMatchObject({ status: 409, code: 'QUESTION_SET_IN_USE' });
  });

  test('forwards server defaults to transactional repository when valid', async () => {
    questionRepository.createInTransaction.mockResolvedValue({ id: 44, position: 1 });

    const created = await questionService.create(
      3,
      {
        text: 'What is HTTP?',
        choices: [
          { choice_text: 'Protocol', is_correct: true },
          { choice_text: 'Hardware', is_correct: false },
        ],
      },
      owner
    );

    expect(questionRepository.createInTransaction).toHaveBeenCalledWith(3, {
      text: 'What is HTTP?',
      type: 'MULTIPLE_CHOICE',
      time_limit_sec: 30,
      difficulty: 'MEDIUM',
      points: 1000,
      choices: [
        { choice_text: 'Protocol', is_correct: true },
        { choice_text: 'Hardware', is_correct: false },
      ],
    });
    expect(created.id).toBe(44);
  });
});
