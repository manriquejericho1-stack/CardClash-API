// ONE Sequelize instance (one connection pool) for the whole API.
// Every other file imports it from here - nobody opens a second one.
const { Sequelize, DataTypes } = require('sequelize');
const env = require('../config/env');
const dbConfig = require('../config/database')[env.nodeEnv];

const sequelize = dbConfig.use_env_variable
  ? new Sequelize(process.env[dbConfig.use_env_variable], dbConfig)
  : new Sequelize(dbConfig.database, dbConfig.username, dbConfig.password, dbConfig);

const User = require('./user')(sequelize, DataTypes);
const QuestionSet = require('./question-set')(sequelize, DataTypes);
const Question = require('./question')(sequelize, DataTypes);
const Choice = require('./choice')(sequelize, DataTypes);
const QuestionCard = require('./question-card')(sequelize, DataTypes);
const GameSession = require('./game-session')(sequelize, DataTypes);
const Seat = require('./seat')(sequelize, DataTypes);
const Player = require('./player')(sequelize, DataTypes);
const Answer = require('./answer')(sequelize, DataTypes);
const Participant = require('./participant')(sequelize, DataTypes);
const ParticipantMember = require('./participant-member')(sequelize, DataTypes);
const GameResult = require('./game-result')(sequelize, DataTypes);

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

GameSession.hasMany(Answer, { foreignKey: 'session_id', as: 'answers' });
Answer.belongsTo(GameSession, { foreignKey: 'session_id', as: 'session' });

Player.hasMany(Answer, { foreignKey: 'player_id', as: 'answers' });
Answer.belongsTo(Player, { foreignKey: 'player_id', as: 'player' });

Question.hasMany(Answer, { foreignKey: 'question_id', as: 'answers' });
Answer.belongsTo(Question, { foreignKey: 'question_id', as: 'question' });

GameSession.hasMany(Participant, { foreignKey: 'session_id', as: 'participants' });
Participant.belongsTo(GameSession, { foreignKey: 'session_id', as: 'session' });

Participant.hasMany(ParticipantMember, { foreignKey: 'participant_id', as: 'members' });
ParticipantMember.belongsTo(Participant, { foreignKey: 'participant_id', as: 'participant' });

Player.hasMany(ParticipantMember, { foreignKey: 'player_id', as: 'participantMembers' });
ParticipantMember.belongsTo(Player, { foreignKey: 'player_id', as: 'player' });

GameSession.hasMany(GameResult, { foreignKey: 'session_id', as: 'gameResults' });
GameResult.belongsTo(GameSession, { foreignKey: 'session_id', as: 'session' });

Participant.hasMany(GameResult, { foreignKey: 'participant_id', as: 'gameResults' });
GameResult.belongsTo(Participant, { foreignKey: 'participant_id', as: 'participant' });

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
  Answer,
  Participant,
  ParticipantMember,
  GameResult,
};
