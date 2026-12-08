'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('game_sessions', 'question_started_at', {
      type: Sequelize.DATE,
      allowNull: true,
    });

    await queryInterface.addColumn('answers', 'question_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: {
        model: 'questions',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
    });

    await queryInterface.addConstraint('answers', {
      fields: ['player_id', 'question_id'],
      type: 'unique',
      name: 'uq_answers_player_question',
    });

    await queryInterface.changeColumn('answers', 'card_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
    });

    await queryInterface.changeColumn('answers', 'participant_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.changeColumn('answers', 'participant_id', {
      type: Sequelize.INTEGER,
      allowNull: false,
    });

    await queryInterface.changeColumn('answers', 'card_id', {
      type: Sequelize.INTEGER,
      allowNull: false,
    });

    await queryInterface.removeConstraint('answers', 'uq_answers_player_question');
    await queryInterface.removeColumn('answers', 'question_id');
    await queryInterface.removeColumn('game_sessions', 'question_started_at');
  },
};
