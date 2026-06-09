import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { Match, UserGuesses, LeaderboardEntry, Guess } from "./src/types";

const app = express();
const PORT = 3000;
const DB_FILE = path.join(process.cwd(), "db.json");

app.use(express.json());

// Initial Match Seed Data
const DEFAULT_MATCHES: Match[] = [
  {
    id: "match-1",
    teamA: "Brasil",
    teamB: "Croácia",
    teamAFlag: "🇧🇷",
    teamBFlag: "🇭🇷",
    teamAGoals: 3,
    teamBGoals: 1,
    date: "Wednesday, June 10 - 15:00",
    group: "Grupo A",
    status: "finished"
  },
  {
    id: "match-2",
    teamA: "México",
    teamB: "Camarões",
    teamAFlag: "🇲🇽",
    teamBFlag: "🇨🇲",
    teamAGoals: 1,
    teamBGoals: 0,
    date: "Wednesday, June 10 - 18:00",
    group: "Grupo A",
    status: "finished"
  },
  {
    id: "match-3",
    teamA: "Espanha",
    teamB: "Holanda",
    teamAFlag: "🇪🇸",
    teamBFlag: "🇳🇱",
    teamAGoals: null,
    teamBGoals: null,
    date: "Thursday, June 11 - 15:00",
    group: "Grupo B",
    status: "scheduled"
  },
  {
    id: "match-4",
    teamA: "Chile",
    teamB: "Austrália",
    teamAFlag: "🇨🇱",
    teamBFlag: "🇦🇺",
    teamAGoals: null,
    teamBGoals: null,
    date: "Thursday, June 11 - 18:00",
    group: "Grupo B",
    status: "scheduled"
  },
  {
    id: "match-5",
    teamA: "Inglaterra",
    teamB: "Itália",
    teamAFlag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿",
    teamBFlag: "🇮🇹",
    teamAGoals: null,
    teamBGoals: null,
    date: "Friday, June 12 - 15:00",
    group: "Grupo D",
    status: "scheduled"
  },
  {
    id: "match-6",
    teamA: "Uruguai",
    teamB: "Costa Rica",
    teamAFlag: "🇺🇾",
    teamBFlag: "🇨🇷",
    teamAGoals: null,
    teamBGoals: null,
    date: "Friday, June 12 - 18:00",
    group: "Grupo D",
    status: "scheduled"
  },
  {
    id: "match-7",
    teamA: "Alemanha",
    teamB: "Portugal",
    teamAFlag: "🇩🇪",
    teamBFlag: "🇵🇹",
    teamAGoals: null,
    teamBGoals: null,
    date: "Saturday, June 13 - 15:00",
    group: "Grupo G",
    status: "scheduled"
  },
  {
    id: "match-8",
    teamA: "Argentina",
    teamB: "França",
    teamAFlag: "🇦🇷",
    teamBFlag: "🇫🇷",
    teamAGoals: null,
    teamBGoals: null,
    date: "Sunday, June 14 - 17:00",
    group: "Grupo F",
    status: "scheduled"
  }
];

const DEFAULT_GUESSES: UserGuesses[] = [
  {
    userId: "user-lucas",
    username: "Lucas Silva",
    guesses: {
      "match-1": { teamAGoals: 3, teamBGoals: 1 }, // Exact score (+25)
      "match-2": { teamAGoals: 2, teamBGoals: 1 }, // Correct outcome, wrong score (+10)
      "match-3": { teamAGoals: 1, teamBGoals: 1 }
    }
  },
  {
    userId: "user-julia",
    username: "Júlia Santos",
    guesses: {
      "match-1": { teamAGoals: 2, teamBGoals: 0 }, // Correct outcome, correct diff (+15)
      "match-2": { teamAGoals: 1, teamBGoals: 0 }, // Exact score (+25)
      "match-3": { teamAGoals: 0, teamBGoals: 2 }
    }
  },
  {
    userId: "user-thiago",
    username: "Thiago Souza",
    guesses: {
      "match-1": { teamAGoals: 0, teamBGoals: 2 }, // Wrong outcome (0)
      "match-2": { teamAGoals: 1, teamBGoals: 0 }, // Exact score (+25)
      "match-3": { teamAGoals: 3, teamBGoals: 1 }
    }
  }
];

interface DBState {
  matches: Match[];
  userGuesses: UserGuesses[];
}

// Low-db style helper
function loadDB(): DBState {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, "utf-8");
      return JSON.parse(raw);
    }
  } catch (e) {
    console.error("Error reading db file, restoring defaults:", e);
  }

  // Write default state
  const defaultState: DBState = {
    matches: DEFAULT_MATCHES,
    userGuesses: DEFAULT_GUESSES
  };
  saveDB(defaultState);
  return defaultState;
}

function saveDB(data: DBState) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (e) {
    console.error("Error writing db file:", e);
  }
}

// Points Calculator
function calculatePointsForGuess(match: Match, guess: Guess) {
  if (match.teamAGoals === null || match.teamBGoals === null) {
    return { points: 0, outcome: 0, exact: 0, diff: 0 };
  }

  const actualA = match.teamAGoals;
  const actualB = match.teamBGoals;
  const guessA = guess.teamAGoals;
  const guessB = guess.teamBGoals;

  // Exact Score (25 points)
  if (guessA === actualA && guessB === actualB) {
    return { points: 25, outcome: 0, exact: 1, diff: 0 };
  }

  const actualSign = Math.sign(actualA - actualB);
  const guessSign = Math.sign(guessA - guessB);

  // Correct Outcome (Winner or Draw)
  if (actualSign === guessSign) {
    const actualDiff = actualA - actualB;
    const guessDiff = guessA - guessB;

    // Correct Goal Difference (15 points)
    if (actualDiff === guessDiff) {
      return { points: 15, outcome: 0, exact: 0, diff: 1 };
    }

    // Correct Winner/Draw only (10 points)
    return { points: 10, outcome: 1, exact: 0, diff: 0 };
  }

  return { points: 0, outcome: 0, exact: 0, diff: 0 };
}

// REST endpoints
app.get("/api/matches", (req, res) => {
  const db = loadDB();
  res.json(db.matches);
});

// Admin save or update match
app.post("/api/admin/matches", (req, res) => {
  const password = req.headers["admin-password"];
  if (password !== "admin123") {
    res.status(403).json({ error: "Acesso negado. Senha de administrador incorreta." });
    return;
  }

  const { id, teamA, teamB, teamAFlag, teamBFlag, date, group, status, teamAGoals, teamBGoals } = req.body;
  if (!teamA || !teamB) {
    res.status(400).json({ error: "Times A e B são obrigatórios." });
    return;
  }

  const db = loadDB();
  
  if (id) {
    // Edit mode
    const idx = db.matches.findIndex(m => m.id === id);
    if (idx !== -1) {
      db.matches[idx] = {
        ...db.matches[idx],
        teamA,
        teamB,
        teamAFlag: teamAFlag || "🏳️",
        teamBFlag: teamBFlag || "🏳️",
        date: date || db.matches[idx].date,
        group: group || db.matches[idx].group,
        status: status || db.matches[idx].status,
        teamAGoals: teamAGoals !== undefined ? teamAGoals : db.matches[idx].teamAGoals,
        teamBGoals: teamBGoals !== undefined ? teamBGoals : db.matches[idx].teamBGoals,
      };
      saveDB(db);
      res.json({ message: "Partida atualizada com sucesso", match: db.matches[idx] });
    } else {
      res.status(404).json({ error: "Partida não encontrada" });
    }
  } else {
    // Create Mode
    const newMatch: Match = {
      id: "match-" + Date.now(),
      teamA,
      teamB,
      teamAFlag: teamAFlag || "🏳️",
      teamBFlag: teamBFlag || "🏳️",
      date: date || "Hoje",
      group: group || "Grupo A",
      status: (teamAGoals !== null && teamBGoals !== null) ? "finished" : "scheduled",
      teamAGoals: teamAGoals !== undefined ? teamAGoals : null,
      teamBGoals: teamBGoals !== undefined ? teamBGoals : null,
    };
    db.matches.push(newMatch);
    saveDB(db);
    res.json({ message: "Nova partida cadastrada com sucesso", match: newMatch });
  }
});

// Admin delete match
app.delete("/api/admin/matches/:id", (req, res) => {
  const password = req.headers["admin-password"];
  if (password !== "admin123") {
    res.status(403).json({ error: "Acesso negado. Senha de administrador incorreta." });
    return;
  }

  const { id } = req.params;
  const db = loadDB();
  const initialLen = db.matches.length;
  db.matches = db.matches.filter(m => m.id !== id);
  
  if (db.matches.length < initialLen) {
    // Also remove guesses for this match
    db.userGuesses.forEach(ug => {
      if (ug.guesses[id]) {
        delete ug.guesses[id];
      }
    });
    saveDB(db);
    res.json({ message: "Partida removida com sucesso" });
  } else {
    res.status(404).json({ error: "Partida não encontrada" });
  }
});

// Admin update score and structure
app.post("/api/admin/matches/:id/score", (req, res) => {
  const password = req.headers["admin-password"];
  if (password !== "admin123") {
    res.status(403).json({ error: "Acesso negado." });
    return;
  }

  const { id } = req.params;
  const { teamAGoals, teamBGoals, status } = req.body;

  const db = loadDB();
  const match = db.matches.find(m => m.id === id);
  if (!match) {
    res.status(404).json({ error: "Partida não encontrada" });
    return;
  }

  match.teamAGoals = teamAGoals === "" || teamAGoals === undefined ? null : Number(teamAGoals);
  match.teamBGoals = teamBGoals === "" || teamBGoals === undefined ? null : Number(teamBGoals);
  match.status = status || ((match.teamAGoals !== null && match.teamBGoals !== null) ? "finished" : "scheduled");

  saveDB(db);
  res.json({ message: "Placar atualizado", match });
});

// Get user guesses (by username, creates user if does not exist)
app.post("/api/user/guesses", (req, res) => {
  const { username } = req.body;
  if (!username || !username.trim()) {
    res.status(400).json({ error: "O nome de usuário é obrigatório." });
    return;
  }

  const normUser = username.trim();
  const userId = "user-" + normUser.toLowerCase().replace(/\s+/g, "-");
  
  const db = loadDB();
  let userG = db.userGuesses.find(u => u.userId === userId);
  
  if (!userG) {
    // Create new player with no guesses
    userG = {
      userId,
      username: normUser,
      guesses: {}
    };
    db.userGuesses.push(userG);
    saveDB(db);
  }

  res.json(userG);
});

// Save single/multiple guesses for a user
app.post("/api/guesses", (req, res) => {
  const { userId, matchGuesses } = req.body; // matchGuesses is key -> Guess {teamAGoals, teamBGoals}
  if (!userId) {
    res.status(400).json({ error: "Usuário é obrigatório." });
    return;
  }

  const db = loadDB();
  const idx = db.userGuesses.findIndex(u => u.userId === userId);
  if (idx === -1) {
    res.status(404).json({ error: "Usuário não encontrado." });
    return;
  }

  // Update guesses. Guesses can only be edited/created if the match hasn't started/finished.
  // Note: For simplicity and offline demo, we let users save. But let's check and prevent guessing on already finished matches!
  const userG = db.userGuesses[idx];
  Object.entries(matchGuesses).forEach(([matchId, guessObj]) => {
    const match = db.matches.find(m => m.id === matchId);
    if (match && match.status !== "finished") {
      const g = guessObj as { teamAGoals: any; teamBGoals: any };
      userG.guesses[matchId] = {
        teamAGoals: Number(g.teamAGoals),
        teamBGoals: Number(g.teamBGoals)
      };
    }
  });

  db.userGuesses[idx] = userG;
  saveDB(db);
  res.json({ message: "Palpites salvos com sucesso!", userGuesses: userG });
});

// Get all users' guesses for detail view
app.get("/api/users/guesses", (req, res) => {
  const db = loadDB();
  res.json(db.userGuesses);
});

// Get Leaderboard (sorted by points, then match exact scores, then correct diffs)
app.get("/api/leaderboard", (req, res) => {
  const db = loadDB();
  const leaderboard: LeaderboardEntry[] = db.userGuesses.map(ug => {
    let points = 0;
    let exactScores = 0;
    let correctGoalDiffs = 0;
    let correctOutcomes = 0;

    Object.entries(ug.guesses).forEach(([matchId, guess]) => {
      const match = db.matches.find(m => m.id === matchId);
      if (match && match.status === "finished") {
        const stats = calculatePointsForGuess(match, guess);
        points += stats.points;
        exactScores += stats.exact;
        correctGoalDiffs += stats.diff;
        correctOutcomes += stats.outcome;
      }
    });

    return {
      userId: ug.userId,
      username: ug.username,
      points,
      exactScores,
      correctGoalDiffs,
      correctOutcomes
    };
  });

  // Sort: points (desc), then exact scores (desc), then goal differences (desc), then alphabetical username
  leaderboard.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.exactScores !== a.exactScores) return b.exactScores - a.exactScores;
    if (b.correctGoalDiffs !== a.correctGoalDiffs) return b.correctGoalDiffs - a.correctGoalDiffs;
    return a.username.localeCompare(b.username);
  });

  res.json(leaderboard);
});

// Vite server setup for development or prod static files serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running at http://localhost:${PORT}`);
  });
}

startServer();
