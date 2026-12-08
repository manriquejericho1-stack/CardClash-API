jest.mock('../../src/repositories/session.repository');
jest.mock('../../src/repositories/question.repository');
jest.mock('../../src/repositories/gameplay.repository');
jest.mock('../../src/services/question-set.service');

const sessionService = require('../../src/services/session.service');
const sessionRepository = require('../../src/repositories/session.repository');
const questionRepository = require('../../src/repositories/question.repository');
const gameplayRepository = require('../../src/repositories/gameplay.repository');

describe('session.service (mocked repositories)', () => {
  const host = { user_id: 5, role: 'HOST' };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('prevents starting a session whose question set has 0 questions (409 NO_QUESTIONS_IN_SET)', async () => {
    sessionRepository.findByCode.mockResolvedValue({
      id: 1,
      join_code: '123456',
      question_set_id: 4,
      host_id: 5,
      status: 'LOBBY',
      current_position: 0,
    });
    questionRepository.countByQuestionSet.mockResolvedValue(0);

    await expect(
      sessionService.update('123456', { status: 'RUNNING' }, host)
    ).rejects.toMatchObject({ status: 409, code: 'NO_QUESTIONS_IN_SET' });
  });

  test('rejects skipping ahead with 409 NOT_NEXT_QUESTION', async () => {
    sessionRepository.findByCode.mockResolvedValue({
      id: 1,
      join_code: '123456',
      question_set_id: 4,
      host_id: 5,
      status: 'RUNNING',
      current_position: 1,
    });
    questionRepository.countByQuestionSet.mockResolvedValue(3);

    await expect(
      sessionService.update('123456', { current_position: 3 }, host)
    ).rejects.toMatchObject({ status: 409, code: 'NOT_NEXT_QUESTION' });
  });

  test('rejects advancing after final question with 409 NO_MORE_QUESTIONS', async () => {
    sessionRepository.findByCode.mockResolvedValue({
      id: 1,
      join_code: '123456',
      question_set_id: 4,
      host_id: 5,
      status: 'RUNNING',
      current_position: 2,
    });
    questionRepository.countByQuestionSet.mockResolvedValue(2);

    await expect(
      sessionService.update('123456', { current_position: 3 }, host)
    ).rejects.toMatchObject({ status: 409, code: 'NO_MORE_QUESTIONS' });
  });

  test('delegates closing a session to finalizeClosedSession transaction', async () => {
    const running = {
      id: 1,
      join_code: '123456',
      question_set_id: 4,
      host_id: 5,
      status: 'RUNNING',
      started_at: new Date(),
    };
    sessionRepository.findByCode.mockResolvedValue(running);
    gameplayRepository.finalizeClosedSession.mockResolvedValue({ ...running, status: 'CLOSED' });

    const closed = await sessionService.update('123456', { status: 'CLOSED' }, host);

    expect(gameplayRepository.finalizeClosedSession).toHaveBeenCalledTimes(1);
    expect(closed.status).toBe('CLOSED');
  });
});
