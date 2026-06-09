export interface Match {
  id: string;
  teamA: string;
  teamB: string;
  teamAFlag: string;
  teamBFlag: string;
  teamAGoals: number | null;
  teamBGoals: number | null;
  date: string;
  group: string;
  status: 'scheduled' | 'finished';
}

export interface Guess {
  teamAGoals: number;
  teamBGoals: number;
}

// User guesses schema for a single user
export interface UserGuesses {
  userId: string;
  username: string;
  guesses: Record<string, Guess>; // key is matchId
}

export interface LeaderboardEntry {
  userId: string;
  username: string;
  points: number;
  exactScores: number;     // 25pts: exact score (e.g. bet 2-1, result 2-1)
  correctOutcomes: number;  // 10pts: correct winner / draw, but wrong score
  correctGoalDiffs: number; // 15pts: correct winner and goal difference (e.g. bet 3-1, result 2-0, both +2 diff, but not exact score)
}
