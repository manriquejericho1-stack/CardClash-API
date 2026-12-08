'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('question_sets', 'cover_url', {
      type: Sequelize.STRING(255),
      allowNull: true,
    });

    await queryInterface.addColumn('questions', 'position', {
      type: Sequelize.INTEGER,
      allowNull: true,
    });

    await queryInterface.addColumn('questions', 'points', {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 1000,
    });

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

    await queryInterface.changeColumn('questions', 'position', {
      type: Sequelize.INTEGER,
      allowNull: false,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('questions', 'points');
    await queryInterface.removeColumn('questions', 'position');
    await queryInterface.removeColumn('question_sets', 'cover_url');
  },
};
