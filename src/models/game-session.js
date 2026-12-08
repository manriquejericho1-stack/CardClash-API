module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'GameSession',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      join_code: { type: DataTypes.STRING(6), allowNull: false, unique: true },
      question_set_id: { type: DataTypes.INTEGER, allowNull: false },
      host_id: { type: DataTypes.INTEGER, allowNull: true },
      mode: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'SOLO' },
      status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'LOBBY' },
      max_players: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 30 },
      current_position: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      question_started_at: { type: DataTypes.DATE, allowNull: true },
      started_at: { type: DataTypes.DATE, allowNull: true },
      ended_at: { type: DataTypes.DATE, allowNull: true },
    },
    { tableName: 'game_sessions', timestamps: true, createdAt: 'created_at', updatedAt: false }
  );
