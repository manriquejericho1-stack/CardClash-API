'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const db = queryInterface.sequelize;

    const accounts = [
      {
        school_id: '20990006',
        full_name: 'Demo Host Two',
        email: 'host2@cardclash.test',
        role: 'HOST',
      },
      {
        school_id: '20990007',
        full_name: 'Demo Admin',
        email: 'admin@cardclash.test',
        role: 'ADMIN',
      },
      {
        school_id: '20990008',
        full_name: 'Demo Player Five',
        email: 'player5@cardclash.test',
        role: 'PLAYER',
      },
      {
        school_id: '20990009',
        full_name: 'Demo Player Six',
        email: 'player6@cardclash.test',
        role: 'PLAYER',
      },
    ];

    for (const account of accounts) {
      const [existing] = await db.query(
        'SELECT user_id FROM users WHERE school_id = :school_id LIMIT 1',
        {
          replacements: { school_id: account.school_id },
          type: Sequelize.QueryTypes.SELECT,
        }
      );

      if (!existing) {
        await queryInterface.bulkInsert('users', [
          {
            ...account,
            created_at: new Date(),
          },
        ]);
      }
    }

    const [primaryHost] = await db.query(
      "SELECT user_id FROM users WHERE school_id = '20990005' LIMIT 1",
      { type: Sequelize.QueryTypes.SELECT }
    );

    if (primaryHost) {
      await queryInterface.bulkUpdate(
        'question_sets',
        { host_id: primaryHost.user_id },
        { host_id: null }
      );
      await queryInterface.bulkUpdate(
        'game_sessions',
        { host_id: primaryHost.user_id },
        { host_id: null }
      );
    }
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('users', {
      school_id: {
        [Sequelize.Op.in]: ['20990006', '20990007', '20990008', '20990009'],
      },
    });
  },
};
