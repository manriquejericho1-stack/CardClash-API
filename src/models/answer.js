module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'Answer',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      session_id: { type: DataTypes.INTEGER, allowNull: false },
      card_id: { type: DataTypes.INTEGER, allowNull: true },
      participant_id: { type: DataTypes.INTEGER, allowNull: true },
      player_id: { type: DataTypes.INTEGER, allowNull: false },
      question_id: { type: DataTypes.INTEGER, allowNull: true },
      selected_choice: { type: DataTypes.INTEGER, allowNull: false },
      correct: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      points_earned: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      hp_change: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      answered_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    },
    { tableName: 'answers', timestamps: false }
  );
