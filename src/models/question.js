module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'Question',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      question_set_id: { type: DataTypes.INTEGER, allowNull: false },
      text: { type: DataTypes.TEXT, allowNull: false },
      type: { type: DataTypes.STRING(50), allowNull: false, defaultValue: 'MULTIPLE_CHOICE' },
      time_limit_sec: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 30 },
      difficulty: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'MEDIUM' },
      position: { type: DataTypes.INTEGER, allowNull: false },
      points: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1000 },
    },
    { tableName: 'questions', timestamps: false }
  );
