const { Op } = require('sequelize');
const {
  sequelize,
  Answer,
  Question,
  Player,
  Participant,
  ParticipantMember,
  GameResult,
} = require('../models');

function recordAnswerAndScore({
  sessionId,
  questionId,
  player,
  choiceId,
  isCorrect,
  pointsEarned,
}) {
  return sequelize.transaction(async (t) => {
    const answer = await Answer.create(
      {
        session_id: sessionId,
        question_id: questionId,
        player_id: player.id,
        selected_choice: choiceId,
        correct: isCorrect,
        points_earned: pointsEarned,
        hp_change: 0,
        answered_at: new Date(),
      },
      { transaction: t }
    );

    if (pointsEarned > 0) {
      await player.increment('score', { by: pointsEarned, transaction: t });
    }
    await player.reload({ transaction: t });

    return { answer, totalScore: player.score };
  });
}

function buildStatsMap(answers) {
  const stats = new Map();
  for (const ans of answers) {
    const entry = stats.get(ans.player_id) || { total: 0, correct: 0, wrong: 0 };
    entry.total += 1;
    if (ans.correct) entry.correct += 1;
    else entry.wrong += 1;
    stats.set(ans.player_id, entry);
  }
  return stats;
}

function finalizeClosedSession(session, changes) {
  return sequelize.transaction(async (t) => {
    const updatedSession = await session.update(changes, { transaction: t });

    const totalQuestions = await Question.count({
      where: { question_set_id: session.question_set_id },
      transaction: t,
    });

    const players = await Player.findAll({
      where: { session_id: session.id },
      order: [['id', 'ASC']],
      transaction: t,
    });

    const answers = await Answer.findAll({
      where: { session_id: session.id, question_id: { [Op.ne]: null } },
      attributes: ['player_id', 'correct'],
      transaction: t,
    });

    const statsByPlayer = buildStatsMap(answers);

    for (const player of players) {
      const stats = statsByPlayer.get(player.id) || { total: 0, correct: 0, wrong: 0 };
      const completed = totalQuestions > 0 && stats.total >= totalQuestions;

      await player.update(
        { status: completed ? 'COMPLETED' : 'LEFT_EARLY' },
        { transaction: t }
      );

      const existingMember = await ParticipantMember.findOne({
        where: { player_id: player.id },
        transaction: t,
      });

      if (!existingMember) {
        const participant = await Participant.create(
          {
            session_id: session.id,
            type: session.mode,
            name: player.nickname,
            score: player.score,
            hp: completed ? 100 : 0,
            revival_count: 0,
            status: completed ? 'ACTIVE' : 'ELIMINATED',
          },
          { transaction: t }
        );

        await ParticipantMember.create(
          {
            participant_id: participant.id,
            player_id: player.id,
          },
          { transaction: t }
        );

        await GameResult.create(
          {
            session_id: session.id,
            participant_id: participant.id,
            final_score: player.score,
            final_hp: completed ? 100 : 0,
            correct_answers: stats.correct,
            wrong_answers: stats.wrong,
            power_cards_used: 0,
            revivals_used: 0,
            comeback_points: 0,
            final_status: completed ? 'COMPLETED' : 'INCOMPLETE',
          },
          { transaction: t }
        );
      }
    }

    return updatedSession;
  });
}

module.exports = {
  recordAnswerAndScore,
  finalizeClosedSession,
};
