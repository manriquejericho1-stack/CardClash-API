module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'Participant',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      session_id: { type: DataTypes.INTEGER, allowNull: false },
      type: { type: DataTypes.STRING(30), allowNull: false },
      name: { type: DataTypes.STRING(100), allowNull: false },
      score: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      hp: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 100 },
      revival_count: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      status: { type: DataTypes.STRING(30), allowNull: false },
    },
    { tableName: 'participants', timestamps: false }
  );
