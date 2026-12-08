const { pointsFor, rankLeaderboard } = require('../../src/services/scoring.service');

describe('scoring.service pointsFor', () => {
  const question = { points: 1000, time_limit_sec: 20 };

  test('awards full points at 0 ms elapsed', () => {
    expect(pointsFor(question, true, 0)).toBe(1000);
  });

  test('awards 75% points at half the time limit (10 s of 20 s)', () => {
    expect(pointsFor(question, true, 10000)).toBe(750);
  });

  test('awards 50% points right at the time limit (20 s of 20 s)', () => {
    expect(pointsFor(question, true, 20000)).toBe(500);
  });

  test('awards 0 points when wrong even at 0 ms', () => {
    expect(pointsFor(question, false, 0)).toBe(0);
  });

  test('awards 0 points when submitted 1 ms after the limit (20001 ms)', () => {
    expect(pointsFor(question, true, 20001)).toBe(0);
  });

  test('clamps slight negative elapsed time to full points', () => {
    expect(pointsFor(question, true, -5)).toBe(1000);
  });
});

describe('scoring.service rankLeaderboard', () => {
  test('assigns shared competition ranks (1, 2, 2, 4)', () => {
    const board = rankLeaderboard([
      { id: 1, nickname: 'First', score: 950, status: 'COMPLETED' },
      { id: 2, nickname: 'TiedA', score: 750, status: 'COMPLETED' },
      { id: 3, nickname: 'TiedB', score: 750, status: 'COMPLETED' },
      { id: 4, nickname: 'Fourth', score: 400, status: 'COMPLETED' },
    ]);

    expect(board.map((row) => [row.nickname, row.rank])).toEqual([
      ['First', 1],
      ['TiedA', 2],
      ['TiedB', 2],
      ['Fourth', 4],
    ]);
  });
});
