/**
 * Computes time-weighted score on the server:
 *   points = round(base * (1 - elapsedMs / (2 * limitMs)))
 * Returns 0 for wrong answers or submissions past the time limit.
 */
function pointsFor(question, isCorrect, elapsedMs) {
  if (!isCorrect) {
    return 0;
  }

  const basePoints = Number(question && question.points ? question.points : 1000);
  const timeLimitSec = Number(question && question.time_limit_sec ? question.time_limit_sec : 30);
  const limitMs = timeLimitSec * 1000;

  if (limitMs <= 0 || typeof elapsedMs !== 'number' || Number.isNaN(elapsedMs)) {
    return 0;
  }

  const clampedElapsed = Math.max(0, elapsedMs);
  if (clampedElapsed > limitMs) {
    return 0;
  }

  return Math.round(basePoints * (1 - clampedElapsed / (2 * limitMs)));
}

/**
 * Assigns standard competition ranks (1, 2, 2, 4) over players sorted by score DESC.
 */
function rankLeaderboard(players) {
  let prevScore = null;
  let currentRank = 0;

  return players.map((player, index) => {
    if (player.score !== prevScore) {
      currentRank = index + 1;
      prevScore = player.score;
    }

    return {
      rank: currentRank,
      player_id: player.id,
      nickname: player.nickname,
      score: player.score,
      status: player.status,
    };
  });
}

module.exports = {
  pointsFor,
  rankLeaderboard,
};
