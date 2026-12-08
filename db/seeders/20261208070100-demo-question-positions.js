'use strict';

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(`
      WITH ranked AS (
        SELECT id, ROW_NUMBER() OVER (PARTITION BY question_set_id ORDER BY id ASC) AS pos
        FROM questions
      )
      UPDATE questions
      SET position = ranked.pos
      FROM ranked
      WHERE questions.id = ranked.id
        AND questions.position IS NULL;
    `);
  },

  async down(queryInterface) {
    await queryInterface.bulkUpdate('questions', { position: null }, {});
  },
};
