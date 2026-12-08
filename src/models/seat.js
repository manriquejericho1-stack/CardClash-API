module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'Seat',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      game: { type: DataTypes.INTEGER, allowNull: false },
      user_id: { type: DataTypes.INTEGER, allowNull: false },
      seat_number: { type: DataTypes.INTEGER, allowNull: true },
    },
    { tableName: 'seat', timestamps: true, createdAt: 'joined_at', updatedAt: false }
  );
