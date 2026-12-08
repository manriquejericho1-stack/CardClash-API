module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'GameResult',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      session_id: { type: DataTypes.INTEGER, allowNull: false },
      participant_id: { type: DataTypes.INTEGER, allowNull: false },
      final_score: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      final_hp: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      correct_answers: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      wrong_answers: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      power_cards_used: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      revivals_used: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      comeback_points: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      final_status: { type: DataTypes.STRING(30), allowNull: false },
    },
    { tableName: 'game_results', timestamps: false }
  );
