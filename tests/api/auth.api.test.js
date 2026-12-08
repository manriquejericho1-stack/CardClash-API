const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

describe('Auth & Users API', () => {
  test('POST /auth/register creates a PLAYER regardless of requested role and hides password_hash', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      school_id: '2098-1001',
      full_name: 'HTTP Test Player',
      email: 'http.player1@cardclash.test',
      password: 'Password2026!',
      role: 'ADMIN',
    });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('PLAYER');
    expect(res.body.user.password_hash).toBeUndefined();
    expect(res.text).not.toContain('Password2026!');
  });

  test('POST /auth/register rejects duplicate school_id (409) and weak password (400)', async () => {
    const dup = await request(app).post('/api/v1/auth/register').send({
      school_id: '2098-1001',
      full_name: 'Duplicate ID',
      email: 'dup.id@cardclash.test',
      password: 'Password2026!',
    });
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('SCHOOL_ID_TAKEN');

    const weak = await request(app).post('/api/v1/auth/register').send({
      school_id: '2098-1002',
      full_name: 'Weak Pass',
      email: 'weak.pass@cardclash.test',
      password: 'abc',
    });
    expect(weak.status).toBe(400);
    expect(weak.body.error.code).toBe('VALIDATION_FAILED');
  });

  test('POST /auth/login issues JWT and gives identical 401 INVALID_CREDENTIALS on wrong login', async () => {
    const wrongPass = await request(app).post('/api/v1/auth/login').send({
      school_id: '2098-1001',
      password: 'WrongPassword1!',
    });
    const unknownId = await request(app).post('/api/v1/auth/login').send({
      school_id: '2098-9999',
      password: 'WrongPassword1!',
    });

    expect(wrongPass.status).toBe(401);
    expect(unknownId.status).toBe(401);
    expect(wrongPass.body.error).toEqual(unknownId.body.error);
    expect(wrongPass.body.error.code).toBe('INVALID_CREDENTIALS');

    const ok = await request(app).post('/api/v1/auth/login').send({
      school_id: '2098-1001',
      password: 'Password2026!',
    });
    expect(ok.status).toBe(200);
    expect(ok.body.token_type).toBe('Bearer');
    expect(ok.body.token.split('.')).toHaveLength(3);
  });

  test('GET /auth/me validates Bearer tokens and rejects missing, tampered, and X-Demo-User', async () => {
    const tokenHeader = await bearer('20990008');

    const ok = await request(app).get('/api/v1/auth/me').set('Authorization', tokenHeader);
    expect(ok.status).toBe(200);
    expect(ok.body.user.school_id).toBe('20990008');

    const none = await request(app).get('/api/v1/auth/me');
    expect(none.status).toBe(401);
    expect(none.body.error.code).toBe('AUTH_REQUIRED');

    const tampered = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `${tokenHeader.slice(0, -2)}xx`);
    expect(tampered.status).toBe(401);
    expect(tampered.body.error.code).toBe('INVALID_TOKEN');

    const legacy = await request(app).get('/api/v1/auth/me').set('X-Demo-User', '20990001');
    expect(legacy.status).toBe(401);
    expect(legacy.body.error.code).toBe('AUTH_REQUIRED');
  });

  test('GET /users & PATCH /users/:id/role enforce ADMIN RBAC and forbid self role changes', async () => {
    const playerHeader = await bearer('20990008');
    const adminHeader = await bearer('20990007');

    const forbiddenRes = await request(app).get('/api/v1/users').set('Authorization', playerHeader);
    expect(forbiddenRes.status).toBe(403);
    expect(forbiddenRes.body.error.code).toBe('FORBIDDEN');

    const usersRes = await request(app).get('/api/v1/users').set('Authorization', adminHeader);
    expect(usersRes.status).toBe(200);
    const adminUser = usersRes.body.find((u) => u.school_id === '20990007');
    const targetUser = usersRes.body.find((u) => u.school_id === '2098-1001');

    const selfRes = await request(app)
      .patch(`/api/v1/users/${adminUser.user_id}/role`)
      .set('Authorization', adminHeader)
      .send({ role: 'PLAYER' });
    expect(selfRes.status).toBe(409);
    expect(selfRes.body.error.code).toBe('SELF_ROLE_CHANGE_FORBIDDEN');

    const promoteRes = await request(app)
      .patch(`/api/v1/users/${targetUser.user_id}/role`)
      .set('Authorization', adminHeader)
      .send({ role: 'HOST' });
    expect(promoteRes.status).toBe(200);
    expect(promoteRes.body.user.role).toBe('HOST');
  });
});
