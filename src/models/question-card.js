module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'QuestionCard',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      question_id: { type: DataTypes.INTEGER, allowNull: false },
      difficulty: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'MEDIUM' },
      team_points: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1000 },
      solo_points: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1000 },
    },
    { tableName: 'question_cards', timestamps: false }
  );
