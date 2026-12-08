module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'Player',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      session_id: { type: DataTypes.INTEGER, allowNull: false },
      user_id: { type: DataTypes.INTEGER, allowNull: false },
      nickname: { type: DataTypes.STRING(24), allowNull: false },
      token: { type: DataTypes.STRING(255), allowNull: true },
      score: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'READY' },
      last_seen_at: { type: DataTypes.DATE, allowNull: true },
    },
    { tableName: 'players', timestamps: false }
  );
