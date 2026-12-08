jest.mock('../../src/services/session.service');
jest.mock('../../src/repositories/player.repository');
jest.mock('../../src/repositories/question.repository');
jest.mock('../../src/repositories/gameplay.repository');

const gameplayService = require('../../src/services/gameplay.service');
const sessionService = require('../../src/services/session.service');
const playerRepository = require('../../src/repositories/player.repository');
const questionRepository = require('../../src/repositories/question.repository');
const gameplayRepository = require('../../src/repositories/gameplay.repository');

describe('gameplay.service (mocked repositories)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const runningSession = {
    id: 10,
    join_code: '654321',
    question_set_id: 2,
    host_id: 5,
    status: 'RUNNING',
    current_position: 1,
    question_started_at: new Date(),
  };

  const currentQuestion = {
    id: 21,
    position: 1,
    points: 1000,
    time_limit_sec: 30,
    choices: [
      { id: 101, choice_index: 1, choice_text: 'A', is_correct: true },
      { id: 102, choice_index: 2, choice_text: 'B', is_correct: false },
    ],
  };

  test('refuses answer when game is not RUNNING without recording anything', async () => {
    sessionService.findOrFail.mockResolvedValue({ ...runningSession, status: 'LOBBY' });

    await expect(
      gameplayService.submitAnswer('654321', { question_id: 21, choice_id: 101 }, { user_id: 1 })
    ).rejects.toMatchObject({ status: 409, code: 'SESSION_NOT_RUNNING' });

    expect(gameplayRepository.recordAnswerAndScore).not.toHaveBeenCalled();
  });

  test('refuses answer when caller is not seated and never calls recordAnswerAndScore', async () => {
    sessionService.findOrFail.mockResolvedValue(runningSession);
    playerRepository.findSeat.mockResolvedValue(null);

    await expect(
      gameplayService.submitAnswer('654321', { question_id: 21, choice_id: 101 }, { user_id: 99 })
    ).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });

    expect(gameplayRepository.recordAnswerAndScore).not.toHaveBeenCalled();
  });

  test('refuses answer for non-current question with 409 NOT_CURRENT_QUESTION', async () => {
    sessionService.findOrFail.mockResolvedValue(runningSession);
    playerRepository.findSeat.mockResolvedValue({ id: 7, score: 0 });
    questionRepository.findByPositionInSet.mockResolvedValue(currentQuestion);

    await expect(
      gameplayService.submitAnswer('654321', { question_id: 99, choice_id: 101 }, { user_id: 1 })
    ).rejects.toMatchObject({ status: 409, code: 'NOT_CURRENT_QUESTION' });

    expect(gameplayRepository.recordAnswerAndScore).not.toHaveBeenCalled();
  });

  test('refuses choice belonging to another question with 400 INVALID_CHOICE', async () => {
    sessionService.findOrFail.mockResolvedValue(runningSession);
    playerRepository.findSeat.mockResolvedValue({ id: 7, score: 0 });
    questionRepository.findByPositionInSet.mockResolvedValue(currentQuestion);

    await expect(
      gameplayService.submitAnswer('654321', { question_id: 21, choice_id: 999 }, { user_id: 1 })
    ).rejects.toMatchObject({ status: 400, code: 'INVALID_CHOICE' });

    expect(gameplayRepository.recordAnswerAndScore).not.toHaveBeenCalled();
  });

  test('computes score server-side and records answer when valid', async () => {
    const fixedStartedAt = new Date(Date.now() - 5000);
    sessionService.findOrFail.mockResolvedValue({
      ...runningSession,
      question_started_at: fixedStartedAt,
    });
    const player = { id: 7, score: 0 };
    playerRepository.findSeat.mockResolvedValue(player);
    questionRepository.findByPositionInSet.mockResolvedValue(currentQuestion);
    gameplayRepository.recordAnswerAndScore.mockResolvedValue({
      answer: { id: 55, correct: true, points_earned: 917 },
      totalScore: 917,
    });

    const out = await gameplayService.submitAnswer(
      '654321',
      { question_id: 21, choice_id: 101 },
      { user_id: 1 }
    );

    expect(gameplayRepository.recordAnswerAndScore).toHaveBeenCalledTimes(1);
    const callArg = gameplayRepository.recordAnswerAndScore.mock.calls[0][0];
    expect(callArg.isCorrect).toBe(true);
    expect(callArg.pointsEarned).toBeGreaterThan(0);
    expect(out.total_score).toBe(917);
  });

  test('getCurrentQuestion blocks unseated non-host players with 403 FORBIDDEN', async () => {
    sessionService.findOrFail.mockResolvedValue(runningSession);
    playerRepository.findSeat.mockResolvedValue(null);

    await expect(
      gameplayService.getCurrentQuestion('654321', { user_id: 88, role: 'PLAYER' })
    ).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });
  });
});
