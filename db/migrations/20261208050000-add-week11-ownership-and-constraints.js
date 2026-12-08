'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addConstraint('users', {
      fields: ['school_id'],
      type: 'unique',
      name: 'uq_users_school_id',
    });

    await queryInterface.addColumn('question_sets', 'host_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: {
        model: 'users',
        key: 'user_id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT',
    });

    await queryInterface.addColumn('question_sets', 'is_public', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });

    await queryInterface.addColumn('question_sets', 'created_at', {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
    });

    await queryInterface.addColumn('game_sessions', 'host_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: {
        model: 'users',
        key: 'user_id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT',
    });

    await queryInterface.addColumn('game_sessions', 'max_players', {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 30,
    });

    await queryInterface.addColumn('game_sessions', 'current_position', {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 0,
    });

    await queryInterface.addColumn('game_sessions', 'created_at', {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
    });

    await queryInterface.addConstraint('game_sessions', {
      fields: ['status'],
      type: 'check',
      name: 'ck_game_sessions_status',
      where: {
        status: ['LOBBY', 'RUNNING', 'CLOSED'],
      },
    });

    await queryInterface.addConstraint('game_sessions', {
      fields: ['mode'],
      type: 'check',
      name: 'ck_game_sessions_mode',
      where: {
        mode: ['SOLO', 'TEAM'],
      },
    });

    await queryInterface.addColumn('players', 'score', {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 0,
    });

    await queryInterface.addColumn('players', 'last_seen_at', {
      type: Sequelize.DATE,
      allowNull: true,
    });

    await queryInterface.addConstraint('players', {
      fields: ['session_id', 'nickname'],
      type: 'unique',
      name: 'uq_players_session_nickname',
    });

    await queryInterface.addConstraint('players', {
      fields: ['session_id', 'user_id'],
      type: 'unique',
      name: 'uq_players_session_user',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeConstraint('players', 'uq_players_session_user');
    await queryInterface.removeConstraint('players', 'uq_players_session_nickname');
    await queryInterface.removeColumn('players', 'last_seen_at');
    await queryInterface.removeColumn('players', 'score');

    await queryInterface.removeConstraint('game_sessions', 'ck_game_sessions_mode');
    await queryInterface.removeConstraint('game_sessions', 'ck_game_sessions_status');
    await queryInterface.removeColumn('game_sessions', 'created_at');
    await queryInterface.removeColumn('game_sessions', 'current_position');
    await queryInterface.removeColumn('game_sessions', 'max_players');
    await queryInterface.removeColumn('game_sessions', 'host_id');

    await queryInterface.removeColumn('question_sets', 'created_at');
    await queryInterface.removeColumn('question_sets', 'is_public');
    await queryInterface.removeColumn('question_sets', 'host_id');

    await queryInterface.removeConstraint('users', 'uq_users_school_id');
  },
};
