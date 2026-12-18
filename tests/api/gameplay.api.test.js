const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

async function registerAndBearer(schoolId, fullName, email) {
  const password = 'PlayPassword2026!';
  await request(app).post('/api/v1/auth/register').send({
    school_id: schoolId,
    full_name: fullName,
    email,
    password,
  });
  const login = await request(app).post('/api/v1/auth/login').send({
    school_id: schoolId,
    password,
  });
  return `Bearer ${login.body.token}`;
}

describe('Sessions, Players, Gameplay & Results API', () => {
  test('full end-to-end game flow enforces guards, timing, single answer, leaderboard, and /results', async () => {
    const hostHeader = await bearer('20990005');
    const p1Header = await registerAndBearer('2098-3001', 'Match Player 1', 'mp1@cardclash.test');
    const p2Header = await registerAndBearer('2098-3002', 'Match Player 2', 'mp2@cardclash.test');
    const p3Header = await registerAndBearer('2098-3003', 'Outsider Player', 'mp3@cardclash.test');

    const since = new Date(Date.now() - 1000).toISOString();

    // Build fresh 2-question set
    const setRes = await request(app)
      .post('/api/v1/question-sets')
      .set('Authorization', hostHeader)
      .send({ title: 'HTTP Match Set', subject: 'Networking', is_public: false });
    expect(setRes.status).toBe(201);
    const setId = setRes.body.id;

    const q1Res = await request(app)
      .post(`/api/v1/question-sets/${setId}/questions`)
      .set('Authorization', hostHeader)
      .send({
        text: 'Default HTTP port?',
        time_limit_sec: 30,
        points: 1000,
        choices: [
          { choice_text: '80', is_correct: true },
          { choice_text: '21', is_correct: false },
        ],
      });
    const q2Res = await request(app)
      .post(`/api/v1/question-sets/${setId}/questions`)
      .set('Authorization', hostHeader)
      .send({
        text: 'Default HTTPS port?',
        time_limit_sec: 30,
        points: 1000,
        choices: [
          { choice_text: '443', is_correct: true },
          { choice_text: '22', is_correct: false },
        ],
      });
    const q1 = q1Res.body;
    const q2 = q2Res.body;

    // Session creation & bad code errors
    const badCode = await request(app).get('/api/v1/sessions/01234');
    expect(badCode.status).toBe(400);
    expect(badCode.body.error.code).toBe('VALIDATION_FAILED');

    const missingSession = await request(app).get('/api/v1/sessions/999998');
    expect(missingSession.status).toBe(404);
    expect(missingSession.body.error.code).toBe('SESSION_NOT_FOUND');

    const createSession = await request(app)
      .post('/api/v1/sessions')
      .set('Authorization', hostHeader)
      .send({ question_set_id: setId, mode: 'SOLO', max_players: 2 });
    expect(createSession.status).toBe(201);
    const code = createSession.body.code;

    // Join, rejoin, nickname conflict, capacity limit
    const join1 = await request(app)
      .post(`/api/v1/sessions/${code}/players`)
      .set('Authorization', p1Header)
      .send({ nickname: 'AlphaOne' });
    expect(join1.status).toBe(201);

    const rejoin1 = await request(app)
      .post(`/api/v1/sessions/${code}/players`)
      .set('Authorization', p1Header)
      .send({ nickname: 'AlphaOne' });
    expect(rejoin1.status).toBe(200);
    expect(rejoin1.body.rejoined).toBe(true);

    const dupNick = await request(app)
      .post(`/api/v1/sessions/${code}/players`)
      .set('Authorization', p2Header)
      .send({ nickname: 'AlphaOne' });
    expect(dupNick.status).toBe(409);
    expect(dupNick.body.error.code).toBe('NICKNAME_TAKEN');

    const join2 = await request(app)
      .post(`/api/v1/sessions/${code}/players`)
      .set('Authorization', p2Header)
      .send({ nickname: 'BetaTwo' });
    expect(join2.status).toBe(201);

    const fullErr = await request(app)
      .post(`/api/v1/sessions/${code}/players`)
      .set('Authorization', p3Header)
      .send({ nickname: 'TooLate' });
    expect(fullErr.status).toBe(409);
    expect(fullErr.body.error.code).toBe('SESSION_FULL');

    const lobbyPlayers = await request(app).get(`/api/v1/sessions/${code}/players`);
    expect(lobbyPlayers.status).toBe(200);
    expect(lobbyPlayers.body).toHaveLength(2);
    expect(lobbyPlayers.body.map((p) => p.nickname)).toEqual(['AlphaOne', 'BetaTwo']);

    // Start game
    const startRes = await request(app)
      .patch(`/api/v1/sessions/${code}`)
      .set('Authorization', hostHeader)
      .send({ status: 'RUNNING' });
    expect(startRes.status).toBe(200);
    expect(startRes.body.current_position).toBe(1);

    // Unseated player cannot join a RUNNING session, and seated player cannot join a second session
    const joinRunningErr = await request(app)
      .post(`/api/v1/sessions/${code}/players`)
      .set('Authorization', p3Header)
      .send({ nickname: 'TooLateNow' });
    expect(joinRunningErr.status).toBe(409);
    expect(joinRunningErr.body.error.code).toBe('SESSION_NOT_JOINABLE');

    const secondSession = await request(app)
      .post('/api/v1/sessions')
      .set('Authorization', hostHeader)
      .send({ question_set_id: setId, mode: 'TEAM', max_players: 4 });
    expect(secondSession.status).toBe(201);

    const alreadyInGame = await request(app)
      .post(`/api/v1/sessions/${secondSession.body.code}/players`)
      .set('Authorization', p1Header)
      .send({ nickname: 'AlphaTwo' });
    expect(alreadyInGame.status).toBe(409);
    expect(alreadyInGame.body.error.code).toBe('ALREADY_IN_GAME');

    // Unseated answer rejected before question/choice checks
    const outsiderAns = await request(app)
      .post(`/api/v1/sessions/${code}/answers`)
      .set('Authorization', p3Header)
      .send({ question_id: q1.id, choice_id: q1.choices[0].id });
    expect(outsiderAns.status).toBe(403);
    expect(outsiderAns.body.error.code).toBe('FORBIDDEN');

    // Current question omits is_correct
    const q1Read = await request(app)
      .get(`/api/v1/sessions/${code}/question`)
      .set('Authorization', p1Header);
    expect(q1Read.status).toBe(200);
    expect(q1Read.body.question.choices[0].is_correct).toBeUndefined();

    // Q1 answers, duplicate 409, skip Q2 409
    const p1Ans1 = await request(app)
      .post(`/api/v1/sessions/${code}/answers`)
      .set('Authorization', p1Header)
      .send({ question_id: q1.id, choice_id: q1.choices[0].id });
    expect(p1Ans1.status).toBe(201);
    expect(p1Ans1.body.correct).toBe(true);
    expect(p1Ans1.body.points_earned).toBeGreaterThan(0);

    const p1Dup = await request(app)
      .post(`/api/v1/sessions/${code}/answers`)
      .set('Authorization', p1Header)
      .send({ question_id: q1.id, choice_id: q1.choices[0].id });
    expect(p1Dup.status).toBe(409);
    expect(p1Dup.body.error.code).toBe('ALREADY_ANSWERED');

    const skipQ = await request(app)
      .post(`/api/v1/sessions/${code}/answers`)
      .set('Authorization', p1Header)
      .send({ question_id: q2.id, choice_id: q2.choices[0].id });
    expect(skipQ.status).toBe(409);
    expect(skipQ.body.error.code).toBe('NOT_CURRENT_QUESTION');

    const p2Ans1 = await request(app)
      .post(`/api/v1/sessions/${code}/answers`)
      .set('Authorization', p2Header)
      .send({ question_id: q1.id, choice_id: q1.choices[1].id });
    expect(p2Ans1.status).toBe(201);
    expect(p2Ans1.body.points_earned).toBe(0);

    // Host position controls
    const badStep = await request(app)
      .patch(`/api/v1/sessions/${code}`)
      .set('Authorization', hostHeader)
      .send({ current_position: 1 });
    expect(badStep.status).toBe(409);
    expect(badStep.body.error.code).toBe('NOT_NEXT_QUESTION');

    const step2 = await request(app)
      .patch(`/api/v1/sessions/${code}`)
      .set('Authorization', hostHeader)
      .send({ current_position: 2 });
    expect(step2.status).toBe(200);
    expect(step2.body.current_position).toBe(2);

    const pastLast = await request(app)
      .patch(`/api/v1/sessions/${code}`)
      .set('Authorization', hostHeader)
      .send({ current_position: 3 });
    expect(pastLast.status).toBe(409);
    expect(pastLast.body.error.code).toBe('NO_MORE_QUESTIONS');

    // Choice belonging to wrong question -> 400 INVALID_CHOICE
    const wrongChoice = await request(app)
      .post(`/api/v1/sessions/${code}/answers`)
      .set('Authorization', p1Header)
      .send({ question_id: q2.id, choice_id: q1.choices[0].id });
    expect(wrongChoice.status).toBe(400);
    expect(wrongChoice.body.error.code).toBe('INVALID_CHOICE');

    // Finish Q2 and close game
    await request(app)
      .post(`/api/v1/sessions/${code}/answers`)
      .set('Authorization', p1Header)
      .send({ question_id: q2.id, choice_id: q2.choices[0].id });
    await request(app)
      .post(`/api/v1/sessions/${code}/answers`)
      .set('Authorization', p2Header)
      .send({ question_id: q2.id, choice_id: q2.choices[0].id });

    const closeRes = await request(app)
      .patch(`/api/v1/sessions/${code}`)
      .set('Authorization', hostHeader)
      .send({ status: 'CLOSED' });
    expect(closeRes.status).toBe(200);
    expect(closeRes.body.status).toBe('CLOSED');

    const joinClosedErr = await request(app)
      .post(`/api/v1/sessions/${code}/players`)
      .set('Authorization', p3Header)
      .send({ nickname: 'AfterClose' });
    expect(joinClosedErr.status).toBe(409);
    expect(joinClosedErr.body.error.code).toBe('SESSION_ENDED');

    // Leaderboard & Hub /results
    const board = await request(app).get(`/api/v1/sessions/${code}/leaderboard?limit=10`);
    expect(board.status).toBe(200);
    expect(board.body.leaderboard[0]).toMatchObject({ rank: 1, nickname: 'AlphaOne', status: 'COMPLETED' });

    const hub = await request(app)
      .get(`/api/v1/results?since=${encodeURIComponent(since)}`)
      .set('X-Hub-Key', process.env.HUB_API_KEY);
    expect(hub.status).toBe(200);
    const played = hub.body.results.find((g) => g.session_code === code);
    expect(played).toBeDefined();
    expect(played.players.every((p) => p.completed)).toBe(true);

    const gameInfo = await request(app).get('/api/v1/game-info');
    expect(gameInfo.status).toBe(200);
    expect(gameInfo.body.slug).toBe('card-clash');
  });
});
