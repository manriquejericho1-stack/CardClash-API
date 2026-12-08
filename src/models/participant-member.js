module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'ParticipantMember',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      participant_id: { type: DataTypes.INTEGER, allowNull: false },
      player_id: { type: DataTypes.INTEGER, allowNull: false },
    },
    { tableName: 'participant_members', timestamps: false }
  );
