import { Match, UserGuesses, LeaderboardEntry, Guess } from './types';

const API_BASE = ''; // Safe relative calls since we are on the same origin (Express + Vite)

export async function fetchMatches(): Promise<Match[]> {
  const res = await fetch(`${API_BASE}/api/matches`);
  if (!res.ok) throw new Error('Erro ao carregar partidas');
  return res.json();
}

export async function fetchLeaderboard(): Promise<LeaderboardEntry[]> {
  const res = await fetch(`${API_BASE}/api/leaderboard`);
  if (!res.ok) throw new Error('Erro ao carregar placar de líderes');
  return res.json();
}

export async function fetchUserGuesses(username: string): Promise<UserGuesses> {
  const res = await fetch(`${API_BASE}/api/user/guesses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username })
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Erro ao carregar usuário');
  }
  return res.json();
}

export async function saveUserGuesses(
  userId: string,
  matchGuesses: Record<string, { teamAGoals: number; teamBGoals: number }>
): Promise<{ message: string; userGuesses: UserGuesses }> {
  const res = await fetch(`${API_BASE}/api/guesses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, matchGuesses })
  });
  if (!res.ok) throw new Error('Erro ao salvar palpites');
  return res.json();
}

export async function fetchAllUsersGuesses(): Promise<UserGuesses[]> {
  const res = await fetch(`${API_BASE}/api/users/guesses`);
  if (!res.ok) throw new Error('Erro ao carregar auditoria de palpites');
  return res.json();
}

export async function updateMatchScore(
  id: string,
  goalsA: number | null,
  goalsB: number | null,
  status: 'scheduled' | 'finished',
  adminPass: string
): Promise<boolean> {
  const res = await fetch(`${API_BASE}/api/admin/matches/${id}/score`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'admin-password': adminPass
    },
    body: JSON.stringify({ teamAGoals: goalsA, teamBGoals: goalsB, status })
  });
  return res.ok;
}

export async function saveMatch(match: Partial<Match>, adminPass: string): Promise<boolean> {
  const res = await fetch(`${API_BASE}/api/admin/matches`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'admin-password': adminPass
    },
    body: JSON.stringify(match)
  });
  return res.ok;
}

export async function deleteMatch(id: string, adminPass: string): Promise<boolean> {
  const res = await fetch(`${API_BASE}/api/admin/matches/${id}`, {
    method: 'DELETE',
    headers: {
      'admin-password': adminPass
    }
  });
  return res.ok;
}
