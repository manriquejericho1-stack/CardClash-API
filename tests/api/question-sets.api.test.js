const fs = require('fs');
const path = require('path');
const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

const uploadedFiles = [];

afterAll(async () => {
  for (const relUrl of uploadedFiles) {
    const target = path.join(__dirname, '..', '..', relUrl.replace(/^\//, ''));
    try {
      fs.unlinkSync(target);
    } catch {
      // File already deleted or missing.
    }
  }
  await sequelize.close();
});

describe('Question Sets, Nested Questions & Cover Uploads API', () => {
  test('lists sets in { data, meta }, handles search, and rejects non-allowlisted sort', async () => {
    const hostHeader = await bearer('20990005');

    const created = await request(app)
      .post('/api/v1/question-sets')
      .set('Authorization', hostHeader)
      .send({
        title: 'Jest Searchable Set',
        description: 'Created for API integration suite',
        subject: 'Software Engineering',
        grade_level: 'College',
        is_public: false,
      });
    expect(created.status).toBe(201);
    const setId = created.body.id;

    const listRes = await request(app)
      .get('/api/v1/question-sets?page=1&limit=5&sort=title&order=asc')
      .set('Authorization', hostHeader);
    expect(listRes.status).toBe(200);
    expect(Array.isArray(listRes.body.data)).toBe(true);
    expect(listRes.body.meta).toMatchObject({ page: 1, limit: 5 });

    const emptySearch = await request(app)
      .get('/api/v1/question-sets?q=zzzz-no-set-matches-this')
      .set('Authorization', hostHeader);
    expect(emptySearch.status).toBe(200);
    expect(emptySearch.body.data).toEqual([]);
    expect(emptySearch.body.meta.total).toBe(0);

    const badSort = await request(app)
      .get('/api/v1/question-sets?sort=password_hash')
      .set('Authorization', hostHeader);
    expect(badSort.status).toBe(400);
    expect(badSort.body.error.code).toBe('VALIDATION_FAILED');

    const delRes = await request(app)
      .delete(`/api/v1/question-sets/${setId}`)
      .set('Authorization', hostHeader);
    expect(delRes.status).toBe(204);

    const missing = await request(app)
      .get(`/api/v1/question-sets/${setId}`)
      .set('Authorization', hostHeader);
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('QUESTION_SET_NOT_FOUND');
  });

  test('enforces ownership, frozen sets (409), transactional nested CRUD, and cover uploads', async () => {
    const hostHeader = await bearer('20990005');
    const otherHostHeader = await bearer('20990006');
    const playerHeader = await bearer('20990008');

    const created = await request(app)
      .post('/api/v1/question-sets')
      .set('Authorization', hostHeader)
      .send({
        title: 'Nested Bank HTTP Test',
        subject: 'Computer Science',
        is_public: false,
      });
    expect(created.status).toBe(201);
    const setId = created.body.id;

    // Cover upload tests (400 wrong type, 413 too big, 200 valid PNG + static GET)
    const badType = await request(app)
      .put(`/api/v1/question-sets/${setId}/cover`)
      .set('Authorization', hostHeader)
      .attach('cover', path.join(__dirname, '../../postman/fixtures/not-a-picture.txt'));
    expect(badType.status).toBe(400);
    expect(badType.body.error.code).toBe('INVALID_FILE_TYPE');

    const tooBig = await request(app)
      .put(`/api/v1/question-sets/${setId}/cover`)
      .set('Authorization', hostHeader)
      .attach('cover', path.join(__dirname, '../../postman/fixtures/too-big.png'));
    expect(tooBig.status).toBe(413);
    expect(tooBig.body.error.code).toBe('FILE_TOO_LARGE');

    const goodUpload = await request(app)
      .put(`/api/v1/question-sets/${setId}/cover`)
      .set('Authorization', hostHeader)
      .attach('cover', path.join(__dirname, '../../postman/fixtures/cover.png'));
    expect(goodUpload.status).toBe(200);
    expect(goodUpload.body.cover_url).toMatch(/^\/uploads\/covers\/set-\d+-.+\.png$/);
    uploadedFiles.push(goodUpload.body.cover_url);

    const staticImg = await request(app).get(goodUpload.body.cover_url);
    expect(staticImg.status).toBe(200);

    // Nested questions rules
    const playerWrite = await request(app)
      .post(`/api/v1/question-sets/${setId}/questions`)
      .set('Authorization', playerHeader)
      .send({
        text: 'Blocked',
        choices: [
          { choice_text: 'A', is_correct: true },
          { choice_text: 'B', is_correct: false },
        ],
      });
    expect(playerWrite.status).toBe(403);
    expect(playerWrite.body.error.code).toBe('FORBIDDEN');

    const otherHostWrite = await request(app)
      .post(`/api/v1/question-sets/${setId}/questions`)
      .set('Authorization', otherHostHeader)
      .send({
        text: 'Blocked',
        choices: [
          { choice_text: 'A', is_correct: true },
          { choice_text: 'B', is_correct: false },
        ],
      });
    expect(otherHostWrite.status).toBe(403);
    expect(otherHostWrite.body.error.code).toBe('FORBIDDEN');

    const twoCorrect = await request(app)
      .post(`/api/v1/question-sets/${setId}/questions`)
      .set('Authorization', hostHeader)
      .send({
        text: 'Invalid choices',
        choices: [
          { choice_text: 'A', is_correct: true },
          { choice_text: 'B', is_correct: true },
        ],
      });
    expect(twoCorrect.status).toBe(400);
    expect(twoCorrect.body.error.code).toBe('VALIDATION_FAILED');

    const q1 = await request(app)
      .post(`/api/v1/question-sets/${setId}/questions`)
      .set('Authorization', hostHeader)
      .send({
        text: 'Q1 text',
        choices: [
          { choice_text: 'Yes', is_correct: true },
          { choice_text: 'No', is_correct: false },
        ],
      });
    expect(q1.status).toBe(201);
    expect(q1.body.position).toBe(1);

    const included = await request(app)
      .get(`/api/v1/question-sets/${setId}?include=questions`)
      .set('Authorization', hostHeader);
    expect(included.status).toBe(200);
    expect(included.body.questions).toHaveLength(1);

    const patchQ1 = await request(app)
      .patch(`/api/v1/question-sets/${setId}/questions/${q1.body.id}`)
      .set('Authorization', hostHeader)
      .send({ text: 'Q1 edited' });
    expect(patchQ1.status).toBe(200);
    expect(patchQ1.body.text).toBe('Q1 edited');

    const delQ1 = await request(app)
      .delete(`/api/v1/question-sets/${setId}/questions/${q1.body.id}`)
      .set('Authorization', hostHeader);
    expect(delQ1.status).toBe(204);

    // Seeded set 1 is referenced by game 418263 and must be frozen (409)
    const frozenPatch = await request(app)
      .patch('/api/v1/question-sets/1')
      .set('Authorization', hostHeader)
      .send({ title: 'Attempt Modify Seeded' });
    expect(frozenPatch.status).toBe(409);
    expect(frozenPatch.body.error.code).toBe('QUESTION_SET_IN_USE');

    const frozenDelete = await request(app)
      .delete('/api/v1/question-sets/1')
      .set('Authorization', hostHeader);
    expect(frozenDelete.status).toBe(409);
    expect(frozenDelete.body.error.code).toBe('QUESTION_SET_IN_USE');

    await request(app).delete(`/api/v1/question-sets/${setId}`).set('Authorization', hostHeader);
  });
});
