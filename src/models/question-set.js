module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'QuestionSet',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      host_id: { type: DataTypes.INTEGER, allowNull: true },
      title: { type: DataTypes.STRING(150), allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: true },
      subject: { type: DataTypes.STRING(100), allowNull: false },
      grade_level: { type: DataTypes.STRING(50), allowNull: true },
      is_public: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      cover_url: { type: DataTypes.STRING(255), allowNull: true },
    },
    { tableName: 'question_sets', timestamps: true, createdAt: 'created_at', updatedAt: false }
  );
