// ONE Sequelize instance (one connection pool) for the whole API.
// Every other file imports it from here - nobody opens a second one.
const { Sequelize, DataTypes } = require('sequelize');
const env = require('../config/env');
const dbConfig = require('../config/database')[env.nodeEnv];

const sequelize = new Sequelize(
  dbConfig.database,
  dbConfig.username,
  dbConfig.password,
  dbConfig
);

const User = require('./user')(sequelize, DataTypes);
const QuestionSet = require('./question-set')(sequelize, DataTypes);
const Question = require('./question')(sequelize, DataTypes);
const Choice = require('./choice')(sequelize, DataTypes);
const QuestionCard = require('./question-card')(sequelize, DataTypes);
const GameSession = require('./game-session')(sequelize, DataTypes);
const Seat = require('./seat')(sequelize, DataTypes);
const Player = require('./player')(sequelize, DataTypes);

User.hasMany(QuestionSet, { foreignKey: 'host_id', as: 'questionSets' });
QuestionSet.belongsTo(User, { foreignKey: 'host_id', as: 'host' });

QuestionSet.hasMany(Question, { foreignKey: 'question_set_id', as: 'questions' });
Question.belongsTo(QuestionSet, { foreignKey: 'question_set_id', as: 'questionSet' });

Question.hasMany(Choice, { foreignKey: 'question_id', as: 'choices' });
Choice.belongsTo(Question, { foreignKey: 'question_id', as: 'question' });

Question.hasOne(QuestionCard, { foreignKey: 'question_id', as: 'questionCard' });
QuestionCard.belongsTo(Question, { foreignKey: 'question_id', as: 'question' });

QuestionSet.hasMany(GameSession, { foreignKey: 'question_set_id', as: 'sessions' });
GameSession.belongsTo(QuestionSet, { foreignKey: 'question_set_id', as: 'questionSet' });

User.hasMany(GameSession, { foreignKey: 'host_id', as: 'hostedSessions' });
GameSession.belongsTo(User, { foreignKey: 'host_id', as: 'host' });

GameSession.hasMany(Seat, { foreignKey: 'game', as: 'seats' });
Seat.belongsTo(GameSession, { foreignKey: 'game', as: 'session' });

User.hasMany(Seat, { foreignKey: 'user_id', as: 'seats' });
Seat.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

GameSession.hasMany(Player, { foreignKey: 'session_id', as: 'players' });
Player.belongsTo(GameSession, { foreignKey: 'session_id', as: 'session' });

User.hasMany(Player, { foreignKey: 'user_id', as: 'players' });
Player.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

module.exports = {
  sequelize,
  Sequelize,
  DataTypes,
  User,
  QuestionSet,
  Question,
  Choice,
  QuestionCard,
  GameSession,
  Seat,
  Player,
};
