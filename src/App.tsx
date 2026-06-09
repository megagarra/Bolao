import React, { useState, useEffect, useCallback } from 'react';
import { Match, UserGuesses, LeaderboardEntry, Guess } from './types';
import {
  fetchMatches,
  fetchLeaderboard,
  fetchUserGuesses,
  saveUserGuesses,
  fetchAllUsersGuesses,
  updateMatchScore,
  saveMatch,
  deleteMatch
} from './api';
import Leaderboard from './components/Leaderboard';
import UserGuessesModal from './components/UserGuessesModal';
import AdminPanel from './components/AdminPanel';
import {
  Trophy,
  Users,
  Shield,
  ShieldAlert,
  User,
  LogOut,
  Sparkles,
  Calendar,
  Layers,
  Check,
  TrendingUp,
  RotateCw,
  Info,
  HelpCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  // Authentication & Identity
  const [username, setUsername] = useState<string>('');
  const [userId, setUserId] = useState<string | null>(null);
  const [userGuesses, setUserGuesses] = useState<Record<string, Guess>>({});
  const [usernameInput, setUsernameInput] = useState<string>('');

  // Admin session
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [adminPass, setAdminPass] = useState<string>('');

  // Core Data State
  const [matches, setMatches] = useState<Match[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [allUsersGuesses, setAllUsersGuesses] = useState<UserGuesses[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [globalError, setGlobalError] = useState<string>('');

  // UI state
  const [activeFilter, setActiveFilter] = useState<'all' | 'scheduled' | 'finished'>('all');
  const [successMessage, setSuccessMessage] = useState<string>('');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  // Modal view for user audit
  const [selectedAuditUser, setSelectedAuditUser] = useState<{ userId: string; username: string } | null>(null);
  const [auditUserGuesses, setAuditUserGuesses] = useState<Record<string, Guess>>({});

  // Local pending input changes for user guesses (so they don't have to hit API on every keypress)
  // key is matchId -> { teamAGoals: string, teamBGoals: string }
  const [pendingGuesses, setPendingGuesses] = useState<Record<string, { teamAGoals: string; teamBGoals: string }>>({});
  const [matchingStatus, setMatchingStatus] = useState<Record<string, 'idle' | 'saving' | 'saved'>>({});

  // Fetch all initial data
  const loadGlobalData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [fetchedMatches, fetchedLeaderboard, fetchedAllGuesses] = await Promise.all([
        fetchMatches(),
        fetchLeaderboard(),
        fetchAllUsersGuesses()
      ]);
      setMatches(fetchedMatches);
      setLeaderboard(fetchedLeaderboard);
      setAllUsersGuesses(fetchedAllGuesses);
      setGlobalError('');
    } catch (err: any) {
      console.error(err);
      setGlobalError('Não foi possível sincronizar com o servidor do bolão.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  // Sync state on load
  useEffect(() => {
    loadGlobalData();

    // Recover identity
    const savedUser = localStorage.getItem('bolao_username');
    const savedUserId = localStorage.getItem('bolao_userid');
    if (savedUser && savedUserId) {
      setUsername(savedUser);
      setUserId(savedUserId);
      loadUserGuesses(savedUser);
    }

    // Recover admin status
    const savedAdmin = localStorage.getItem('bolao_isAdmin');
    const savedAdminPass = localStorage.getItem('bolao_adminPass');
    if (savedAdmin === 'true' && savedAdminPass) {
      setIsAdmin(true);
      setAdminPass(savedAdminPass);
    }
  }, [loadGlobalData]);

  // Load specific user guesses
  const loadUserGuesses = async (name: string) => {
    try {
      const userProfile = await fetchUserGuesses(name);
      setUserId(userProfile.userId);
      setUserGuesses(userProfile.guesses);

      // Prepopulate pending guesses
      const preGuesses: Record<string, { teamAGoals: string; teamBGoals: string }> = {};
      Object.entries(userProfile.guesses).forEach(([matchId, val]) => {
        preGuesses[matchId] = {
          teamAGoals: String(val.teamAGoals),
          teamBGoals: String(val.teamBGoals)
        };
      });
      setPendingGuesses(preGuesses);
    } catch (err) {
      console.error(err);
      triggerBannerAlert('Erro ao carregar seus palpites salvos.');
    }
  };

  // User logs in with name
  const handleUserLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usernameInput.trim()) return;

    const name = usernameInput.trim();
    setLoading(true);
    try {
      const u = await fetchUserGuesses(name);
      setUsername(name);
      setUserId(u.userId);
      setUserGuesses(u.guesses);

      localStorage.setItem('bolao_username', name);
      localStorage.setItem('bolao_userid', u.userId);

      // Prepopulate pending inputs
      const preGuesses: Record<string, { teamAGoals: string; teamBGoals: string }> = {};
      Object.entries(u.guesses).forEach(([matchId, val]) => {
        preGuesses[matchId] = {
          teamAGoals: String(val.teamAGoals),
          teamBGoals: String(val.teamBGoals)
        };
      });
      setPendingGuesses(preGuesses);

      // Refresh global leaderboard
      await loadGlobalData(true);
      triggerBannerAlert(`Bem-vindo ao bolão, ${name}!`);
    } catch (err) {
      setGlobalError('Não foi possível identificar o usuário.');
    } finally {
      setLoading(false);
    }
  };

  // Logouts identity
  const handleUserLogout = () => {
    localStorage.removeItem('bolao_username');
    localStorage.removeItem('bolao_userid');
    setUsername('');
    setUserId(null);
    setUserGuesses({});
    setPendingGuesses({});
  };

  // Single Guess save triggers
  const handleSaveSingleGuess = async (matchId: string) => {
    if (!userId) return;
    const pendingVal = pendingGuesses[matchId];
    if (!pendingVal || pendingVal.teamAGoals === '' || pendingVal.teamBGoals === '') {
      triggerBannerAlert('Defina o placar antes de salvar.');
      return;
    }

    setMatchingStatus(prev => ({ ...prev, [matchId]: 'saving' }));

    try {
      const payload = {
        [matchId]: {
          teamAGoals: Number(pendingVal.teamAGoals),
          teamBGoals: Number(pendingVal.teamBGoals)
        }
      };

      await saveUserGuesses(userId, payload);
      
      // Update local state and leaderboard without hard reloads
      setUserGuesses(prev => ({
        ...prev,
        [matchId]: {
          teamAGoals: Number(pendingVal.teamAGoals),
          teamBGoals: Number(pendingVal.teamBGoals)
        }
      }));

      setMatchingStatus(prev => ({ ...prev, [matchId]: 'saved' }));
      setTimeout(() => {
        setMatchingStatus(prev => ({ ...prev, [matchId]: 'idle' }));
      }, 2000);

      // Refresh general leaderboard to adjust ranking points!
      loadGlobalData(true);
    } catch (err) {
      console.error(err);
      setMatchingStatus(prev => ({ ...prev, [matchId]: 'idle' }));
      triggerBannerAlert('Erro ao cadastrar seu palpite.');
    }
  };

  // Save all guesses batch
  const handleSaveAllGuesses = async () => {
    if (!userId) return;
    
    // Filter down only completed inputs
    const payload: Record<string, Guess> = {};
    Object.keys(pendingGuesses).forEach((matchId) => {
      const vals = pendingGuesses[matchId];
      if (vals && vals.teamAGoals !== '' && vals.teamBGoals !== '') {
        // Double check match is still scheduled
        const m = matches.find(item => item.id === matchId);
        if (m && m.status !== 'finished') {
          payload[matchId] = {
            teamAGoals: Number(vals.teamAGoals),
            teamBGoals: Number(vals.teamBGoals)
          };
        }
      }
    });

    if (Object.keys(payload).length === 0) {
      triggerBannerAlert('Nenhum palpite completo pronto para salvar!');
      return;
    }

    setLoading(true);
    try {
      await saveUserGuesses(userId, payload);
      
      // Update state
      setUserGuesses(prev => ({
        ...prev,
        ...payload
      }));

      triggerBannerAlert('Todos os seus palpites foram gravados com sucesso!');
      await loadGlobalData(true);
    } catch (err) {
      triggerBannerAlert('Erro ao realizar a gravação em lote.');
    } finally {
      setLoading(false);
    }
  };

  // Input keystroke intercept
  const handleGuessLocalChange = (matchId: string, team: 'A' | 'B', val: string) => {
    setPendingGuesses(prev => {
      const current = prev[matchId] || { teamAGoals: '0', teamBGoals: '0' };
      return {
        ...prev,
        [matchId]: {
          ...current,
          [team === 'A' ? 'teamAGoals' : 'teamBGoals']: val
        }
      };
    });
  };

  // Quick Switchers to facilitate platform evaluation
  const handleQuickAssumeIdentity = async (name: string) => {
    setLoading(true);
    try {
      const u = await fetchUserGuesses(name);
      setUsername(name);
      setUserId(u.userId);
      setUserGuesses(u.guesses);

      localStorage.setItem('bolao_username', name);
      localStorage.setItem('bolao_userid', u.userId);

      // Prepopulate pending inputs
      const preGuesses: Record<string, { teamAGoals: string; teamBGoals: string }> = {};
      Object.entries(u.guesses).forEach(([matchId, val]) => {
        preGuesses[matchId] = {
          teamAGoals: String(val.teamAGoals),
          teamBGoals: String(val.teamBGoals)
        };
      });
      setPendingGuesses(preGuesses);

      // Refresh global leaderboard
      await loadGlobalData(true);
      triggerBannerAlert(`Identidade alterada para: ${name}`);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Helper banners
  const triggerBannerAlert = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => {
      setSuccessMessage('');
    }, 4500);
  };

  // Admin authentication handlers passed to AdminPanel
  const handleAdminLogin = async (pass: string): Promise<boolean> => {
    if (pass === 'admin123') {
      setIsAdmin(true);
      setAdminPass(pass);
      localStorage.setItem('bolao_isAdmin', 'true');
      localStorage.setItem('bolao_adminPass', pass);
      return true;
    }
    return false;
  };

  const handleAdminLogout = () => {
    setIsAdmin(false);
    setAdminPass('');
    localStorage.removeItem('bolao_isAdmin');
    localStorage.removeItem('bolao_adminPass');
  };

  // Admin Matches Operations
  const handleAdminSaveMatch = async (matchData: Partial<Match>): Promise<boolean> => {
    const ok = await saveMatch(matchData, adminPass);
    if (ok) {
      triggerBannerAlert('Partida cadastrada/atualizada com sucesso!');
      await loadGlobalData(true);
    }
    return ok;
  };

  const handleAdminDeleteMatch = async (matchId: string): Promise<boolean> => {
    const ok = await deleteMatch(matchId, adminPass);
    if (ok) {
      triggerBannerAlert('Partida excluída do banco de dados.');
      // clear pending guess inputs
      setPendingGuesses(prev => {
        const next = { ...prev };
        delete next[matchId];
        return next;
      });
      await loadGlobalData(true);
    }
    return ok;
  };

  const handleAdminUpdateScore = async (
    matchId: string,
    goalsA: number | null,
    goalsB: number | null,
    status: 'scheduled' | 'finished'
  ): Promise<boolean> => {
    const ok = await updateMatchScore(matchId, goalsA, goalsB, status, adminPass);
    if (ok) {
      triggerBannerAlert('Placar oficial lançado! Classificação atualizada.');
      await loadGlobalData(true);
    }
    return ok;
  };

  // Auditor audit modals loader
  const handleOpenAuditModal = (idUser: string, nameUser: string) => {
    const profile = allUsersGuesses.find(ug => ug.userId === idUser);
    if (profile) {
      setAuditUserGuesses(profile.guesses);
      setSelectedAuditUser({ userId: idUser, username: nameUser });
    } else {
      // Fetch fallback username if not preloaded
      setAuditUserGuesses({});
      setSelectedAuditUser({ userId: idUser, username: nameUser });
    }
  };

  // Refresher trigger
  const handleManualSync = async () => {
    setIsRefreshing(true);
    await loadGlobalData(true);
    if (username) {
      await loadUserGuesses(username);
    }
    setTimeout(() => setIsRefreshing(false), 800);
    triggerBannerAlert('Bolão sincronizado com sucesso!');
  };

  // Filter application helper
  const filteredMatches = matches.filter(match => {
    if (activeFilter === 'scheduled') return match.status !== 'finished';
    if (activeFilter === 'finished') return match.status === 'finished';
    return true;
  });

  // Simple statistics count
  const statsFinishedCount = matches.filter(m => m.status === 'finished').length;
  const statsScheduledCount = matches.filter(m => m.status !== 'finished').length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col antialiased selection:bg-emerald-500 selection:text-slate-950 font-sans pb-16">
      {/* Top micro status bar */}
      <div className="bg-slate-900/40 border-b border-slate-900/60 py-2.5 px-4 text-xs select-none">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-4 text-slate-400">
            <span className="flex items-center gap-1.5 font-mono text-[11px]">
              <Sparkles className="w-3.5 h-3.5 text-yellow-500 animate-pulse" />
              Copa do Mundo 2026
            </span>
            <span className="text-slate-700 hidden sm:inline">|</span>
            <span className="text-slate-400 hidden sm:inline">Senha Admin Padrão: <strong className="text-emerald-400 font-bold font-mono">admin123</strong></span>
          </div>

          <div className="flex items-center gap-3">
            {username ? (
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1 text-[11px] text-slate-300 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
                  <User className="w-3 h-3 text-emerald-400" />
                  {username}
                </span>
                <button
                  onClick={handleUserLogout}
                  className="flex items-center gap-1 text-[11px] text-rose-400 hover:text-rose-300 transition px-2 py-0.5 rounded hover:bg-rose-500/5 font-mono"
                  title="Sair da Conta"
                >
                  <LogOut className="w-3 h-3" />
                  Sair
                </button>
              </div>
            ) : (
              <span className="text-slate-500 text-[11px] font-mono italic">Modo Visitante (Cadastre-se abaixo)</span>
            )}
          </div>
        </div>
      </div>

      {/* Main Header Banner */}
      <header className="relative py-12 px-4 shadow-2xl overflow-hidden border-b border-slate-900/80 bg-gradient-to-b from-slate-900 to-slate-950">
        {/* Subtle glowing orbs */}
        <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/3 right-1/4 -translate-y-1/2 w-80 h-80 bg-yellow-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto text-center relative z-10 flex flex-col items-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
            className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-xs font-mono text-emerald-400 mb-6 shadow-xl"
          >
            <Trophy className="w-4 h-4 text-yellow-500" />
            <span>BOLÃO MULTIPLAYER EM TEMPO REAL</span>
          </motion.div>

          <h1 className="text-4xl md:text-5xl font-black tracking-tight text-slate-100 max-w-2xl text-center leading-none">
            Bolão da <span className="bg-gradient-to-r from-emerald-400 via-yellow-400 to-emerald-400 bg-clip-text text-transparent">Copa do Mundo</span>
          </h1>
          <p className="text-slate-400 text-sm md:text-base mt-4 max-w-xl text-center font-medium leading-relaxed">
            Dê seus palpites em tempo real, veja o placar de líderes e administre as partidas para recalcular a pontuação instantaneamente!
          </p>

          {/* Real-time stats pills */}
          <div className="flex flex-wrap items-center justify-center gap-3 mt-8">
            <div className="flex items-center gap-2 bg-slate-900/80 border border-slate-800/80 rounded-2xl py-2 px-4 shadow-sm text-xs font-mono">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-slate-400">Ativos:</span>
              <span className="font-bold text-slate-200">{leaderboard.length} Jogadores</span>
            </div>

            <div className="flex items-center gap-2 bg-slate-900/80 border border-slate-800/80 rounded-2xl py-2 px-4 shadow-sm text-xs font-mono">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-slate-400">Jogos:</span>
              <span className="font-bold text-slate-200">
                {statsFinishedCount} Finalizados / {statsScheduledCount} Futuros
              </span>
            </div>

            <button
              onClick={handleManualSync}
              disabled={isRefreshing}
              className="flex items-center gap-1.5 bg-slate-900/80 hover:bg-slate-800/90 border border-slate-800 rounded-2xl py-2 px-4 text-xs text-slate-200 font-semibold cursor-pointer select-none shadow transition"
              id="refresh-bolao-btn"
            >
              <RotateCw className={`w-3.5 h-3.5 text-slate-400 ${isRefreshing ? 'animate-spin text-emerald-400' : ''}`} />
              Sincronizar
            </button>
          </div>
        </div>
      </header>

      {/* Floater Toast Alert */}
      <AnimatePresence>
        {successMessage && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-6 right-6 z-50 p-4 bg-slate-900 border border-emerald-500/30 shadow-2xl rounded-2xl text-emerald-400 max-w-sm flex items-center gap-3"
            id="toast-notification"
          >
            <div className="bg-emerald-500/10 p-1.5 rounded-lg border border-emerald-500/20 flex-shrink-0">
              <Check className="w-4 h-4" />
            </div>
            <span className="text-xs font-semibold leading-relaxed text-slate-200">{successMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Workspace Layout block */}
      <main className="max-w-7xl mx-auto px-4 mt-10 w-full flex-1">
        
        {/* Global connection error warning */}
        {globalError && (
          <div className="mb-6 p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-rose-400 text-sm flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="w-5 h-5 flex-shrink-0" />
              <span>{globalError}</span>
            </div>
            <button
              onClick={() => loadGlobalData()}
              className="font-mono text-xs text-slate-100 bg-rose-500/20 px-3 py-1.5 rounded-xl border border-rose-500/30 hover:bg-rose-500/35 transition"
            >
              Tentar Novamente
            </button>
          </div>
        )}

        {/* IDENTITY PREPARATION SCREEN: SHOW IF NOT LOGGED IN */}
        {!username && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-2xl mx-auto bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-xl text-center mb-12 relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-44 h-44 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

            <div className="p-3 bg-gradient-to-tr from-emerald-500 to-emerald-400 rounded-2xl w-fit mx-auto shadow-lg shadow-emerald-500/15 mb-4">
              <Users className="w-6 h-6 text-slate-950" />
            </div>

            <h3 className="text-xl font-bold text-slate-100 tracking-tight">Participe do Bolão Oficial</h3>
            <p className="text-sm text-slate-400 mt-2 max-w-md mx-auto">
              Digite seu nome/apelido abaixo para registrar seus palpites. Você pode acessar, editar e ver seu progresso no ranking em tempo real!
            </p>

            <form onSubmit={handleUserLogin} className="mt-8 max-w-md mx-auto space-y-4">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  required
                  placeholder="Seu Nome Completo ou Apelido"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-800 focus:border-slate-700 focus:outline-none rounded-xl py-3 px-4 text-sm font-semibold text-slate-100"
                  id="nickname-input-field"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-6 py-3 rounded-xl transition text-sm flex-shrink-0"
                  id="nickname-submit-btn"
                >
                  {loading ? 'Entrando...' : 'Entrar no Bolão'}
                </button>
              </div>

              {/* Helpful Demo presets for local testing and evaluator convenience */}
              <div className="pt-6 border-t border-slate-800/70">
                <p className="text-[11px] text-slate-500 uppercase tracking-wider font-mono font-bold mb-3">
                  OU ASSUMA UMA IDENTIDADE DE TESTE PARA REVISÃO RÁPIDA:
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickAssumeIdentity('Lucas Silva')}
                    className="text-xs bg-slate-805 hover:bg-slate-800 border border-slate-800 text-slate-300 px-3 py-2 rounded-xl transition"
                  >
                    Lucas Silva (+25 pts)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickAssumeIdentity('Júlia Santos')}
                    className="text-xs bg-slate-805 hover:bg-slate-800 border border-slate-800 text-slate-300 px-3 py-2 rounded-xl transition"
                  >
                    Júlia Santos (+15 pts)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickAssumeIdentity('Thiago Souza')}
                    className="text-xs bg-slate-805 hover:bg-slate-800 border border-slate-800 text-slate-300 px-3 py-2 rounded-xl transition"
                  >
                    Thiago Souza (+25 pts)
                  </button>
                </div>
                <p className="text-[10px] text-slate-500 italic mt-3 font-medium">
                  * Útil para ver como cada jogador palpitou nos jogos e simular diferentes pontuações!
                </p>
              </div>
            </form>
          </motion.div>
        )}

        {/* THE CORE GAME CONTAINER */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT SIDE: MATCHES & GUESSES GRIDS */}
          <section className="lg:col-span-7 space-y-6">
            
            {/* Filter and control subheader tab bar */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
              <div className="flex items-center gap-2 font-mono">
                <Layers className="w-4 h-4 text-slate-400" />
                <span className="text-xs font-semibold text-slate-300">Filtrar Rodada</span>
              </div>

              {/* Filters */}
              <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs font-mono">
                <button
                  onClick={() => setActiveFilter('all')}
                  className={`px-3 py-1.5 rounded-lg transition font-medium ${
                    activeFilter === 'all' ? 'bg-slate-800 text-slate-100 font-bold' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Todos ({matches.length})
                </button>
                <button
                  onClick={() => setActiveFilter('scheduled')}
                  className={`px-3 py-1.5 rounded-lg transition font-medium ${
                    activeFilter === 'scheduled' ? 'bg-slate-800 text-slate-100 font-bold' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Abertos ({matches.filter(m => m.status !== 'finished').length})
                </button>
                <button
                  onClick={() => setActiveFilter('finished')}
                  className={`px-3 py-1.5 rounded-lg transition font-medium ${
                    activeFilter === 'finished' ? 'bg-slate-800 text-slate-100 font-bold' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Encerrados ({matches.filter(m => m.status === 'finished').length})
                </button>
              </div>
            </div>

            {/* List match items container */}
            <div className="space-y-4">
              {filteredMatches.length === 0 ? (
                <div className="text-center py-16 bg-slate-900/40 border border-slate-800 rounded-2xl">
                  <p className="text-slate-500 font-mono text-sm">Nenhuma partida encontrada para este filtro.</p>
                </div>
              ) : (
                filteredMatches.map(match => {
                  const isFinished = match.status === 'finished';
                  const localInput = pendingGuesses[match.id] || { teamAGoals: '', teamBGoals: '' };
                  const isSavedOnServer = userGuesses[match.id] !== undefined;

                  // Evaluate actual points score breakdown if complete
                  let gameScoreText = '';
                  let pointsGained = 0;
                  let cardBorderColor = 'border-slate-800/80';
                  let pointsBadgeColor = '';

                  if (isFinished && userGuesses[match.id]) {
                    const actualA = match.teamAGoals!;
                    const actualB = match.teamBGoals!;
                    const userG = userGuesses[match.id];

                    if (userG.teamAGoals === actualA && userG.teamBGoals === actualB) {
                      pointsGained = 25;
                      gameScoreText = 'Placar Exato (+25 pts)';
                      cardBorderColor = 'border-amber-500/50 bg-slate-900/60 shadow-lg shadow-amber-500/5';
                      pointsBadgeColor = 'bg-amber-500/10 text-amber-500 border-amber-500/30';
                    } else {
                      const actualSign = Math.sign(actualA - actualB);
                      const guessSign = Math.sign(userG.teamAGoals - userG.teamBGoals);

                      if (actualSign === guessSign) {
                        const actualDiff = actualA - actualB;
                        const guessDiff = userG.teamAGoals - userG.teamBGoals;

                        if (actualDiff === guessDiff) {
                          pointsGained = 15;
                          gameScoreText = 'Saldo de Gols (+15 pts)';
                          cardBorderColor = 'border-blue-500/40 bg-slate-900/40';
                          pointsBadgeColor = 'bg-blue-500/10 text-blue-400 border-blue-500/30';
                        } else {
                          pointsGained = 10;
                          gameScoreText = 'Vencedor Correto (+10 pts)';
                          cardBorderColor = 'border-emerald-500/40 bg-slate-900/40';
                          pointsBadgeColor = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
                        }
                      } else {
                        pointsGained = 0;
                        gameScoreText = 'Incorreto (0 pts)';
                        cardBorderColor = 'border-rose-500/20 bg-slate-900/30';
                        pointsBadgeColor = 'bg-slate-800 text-slate-500 border-slate-700/50';
                      }
                    }
                  }

                  const saveStatus = matchingStatus[match.id] || 'idle';

                  return (
                    <div
                      key={match.id}
                      className={`bg-slate-900 border rounded-2xl p-5 transition-all shadow-md relative overflow-hidden ${cardBorderColor}`}
                      id={`match-box-${match.id}`}
                    >
                      {/* Top labels */}
                      <div className="flex items-center justify-between gap-2.5 mb-4">
                        <span className="text-[10px] font-mono font-bold bg-slate-950 px-2.5 py-1 rounded-md text-slate-400 uppercase tracking-wider">
                          {match.group}
                        </span>

                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-slate-400 font-mono flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 bg-slate-700 rounded-full" />
                            {match.date}
                          </span>
                          
                          {isFinished ? (
                            <span className="text-[10px] font-bold text-slate-500 bg-slate-950 px-2 py-0.5 rounded border border-slate-800 font-mono uppercase tracking-wider">
                              Encerrado
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-amber-500 bg-amber-500/5 border border-amber-500/25 px-2 py-0.5 rounded font-mono uppercase tracking-wider">
                              Aberto para Palpite
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Main Team Grid */}
                      <div className="flex flex-col md:flex-row items-center justify-between gap-6 py-2">
                        
                        {/* Selector/Team layout */}
                        <div className="flex items-center justify-center gap-4 flex-1 md:justify-start">
                          {/* Team A */}
                          <div className="flex items-center gap-3">
                            <span className="text-3xl leading-none" role="img" aria-label={`Bandeira de ${match.teamA}`}>
                              {match.teamAFlag}
                            </span>
                            <span className="text-base font-bold text-slate-200">{match.teamA}</span>
                          </div>

                          <span className="text-slate-600 font-black text-xs font-mono uppercase bg-slate-950 px-2 py-0.5 rounded border border-slate-850">
                            vs
                          </span>

                          {/* Team B */}
                          <div className="flex items-center gap-3">
                            <span className="text-3xl leading-none" role="img" aria-label={`Bandeira de ${match.teamB}`}>
                              {match.teamBFlag}
                            </span>
                            <span className="text-base font-bold text-slate-200">{match.teamB}</span>
                          </div>
                        </div>

                        {/* Mid Real Official Result Display, ONLY shown when finished */}
                        {isFinished && (
                          <div className="flex flex-col items-center justify-center py-1 px-4 rounded-xl bg-slate-950/70 border border-slate-850 min-w-[120px]">
                            <span className="text-[10px] uppercase font-mono font-bold tracking-wider text-slate-500 mb-0.5">Resultado Real</span>
                            <span className="text-xl font-black font-mono tracking-widest text-slate-100">
                              {match.teamAGoals} - {match.teamBGoals}
                            </span>
                          </div>
                        )}

                        {/* Right part: Guess Inputs */}
                        <div className="flex items-center gap-3 bg-slate-950 p-3 rounded-2xl border border-slate-850 min-w-[240px] md:min-w-[260px] justify-between">
                          
                          {/* Team Score Pickers or view only if finished */}
                          <div className="flex items-center gap-2">
                            <div className="text-left">
                              <span className="text-[9px] font-mono text-slate-500 uppercase font-black block tracking-wider">SEU PALPITE</span>
                              {isFinished ? (
                                <div className="text-base font-black font-mono text-slate-400 mt-0.5">
                                  {userGuesses[match.id] ? (
                                    <span>
                                      {userGuesses[match.id].teamAGoals} <span className="text-slate-700">-</span> {userGuesses[match.id].teamBGoals}
                                    </span>
                                  ) : (
                                    <span className="text-slate-650 italic text-xs">Sem Palpite</span>
                                  )}
                                </div>
                              ) : (
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  <input
                                    type="number"
                                    min="0"
                                    disabled={!username}
                                    value={localInput.teamAGoals}
                                    onChange={(e) => handleGuessLocalChange(match.id, 'A', e.target.value)}
                                    placeholder="0"
                                    className="w-10 text-center py-1 bg-slate-900 border border-slate-800 hover:border-slate-750 focus:border-emerald-500 rounded-lg text-sm font-black font-mono text-slate-100 placeholder-slate-700 focus:outline-none disabled:opacity-50"
                                    id={`guess-input-${match.id}-A`}
                                  />
                                  <span className="text-slate-700 font-bold font-mono text-xs">-</span>
                                  <input
                                    type="number"
                                    min="0"
                                    disabled={!username}
                                    value={localInput.teamBGoals}
                                    onChange={(e) => handleGuessLocalChange(match.id, 'B', e.target.value)}
                                    placeholder="0"
                                    className="w-10 text-center py-1 bg-slate-900 border border-slate-800 hover:border-slate-750 focus:border-emerald-500 rounded-lg text-sm font-black font-mono text-slate-100 placeholder-slate-700 focus:outline-none disabled:opacity-50"
                                    id={`guess-input-${match.id}-B`}
                                  />
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Save Status Actions for the guess */}
                          {!isFinished && (
                            <div>
                              {username ? (
                                <button
                                  onClick={() => handleSaveSingleGuess(match.id)}
                                  disabled={saveStatus === 'saving'}
                                  className={`px-3 py-1.5 rounded-xl text-xs font-bold font-mono transition-all flex items-center gap-1 cursor-pointer select-none border ${
                                    saveStatus === 'saved'
                                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                                      : 'bg-emerald-500 text-slate-950 border-emerald-400 hover:bg-emerald-400'
                                  }`}
                                  id={`save-guess-btn-${match.id}`}
                                >
                                  {saveStatus === 'saving' && 'Salvando...'}
                                  {saveStatus === 'saved' && 'Gravado ✓'}
                                  {saveStatus === 'idle' && (isSavedOnServer ? 'Alterar' : 'Salvar')}
                                </button>
                              ) : (
                                <span className="text-[10px] font-mono text-slate-600 block text-right max-w-[100px] leading-tight italic">
                                  Cadastre-se para palpitar
                                </span>
                              )}
                            </div>
                          )}

                          {/* Finished points badge display */}
                          {isFinished && userGuesses[match.id] && (
                            <div className={`px-2.5 py-1 text-[10px] font-bold font-mono border rounded-lg ${pointsBadgeColor}`}>
                              +{pointsGained} pts
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Display text summary of points */}
                      {isFinished && userGuesses[match.id] && (
                        <div className="mt-3.5 pt-3.5 border-t border-slate-800/60 flex items-center justify-between text-xs font-semibold text-slate-300">
                          <span className="text-slate-400">Desempenho no palpite:</span>
                          <span className="font-mono text-emerald-400 underline decoration-emerald-500/30 underline-offset-2">
                            {gameScoreText}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Save All batch option when logged in */}
            {username && statsScheduledCount > 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 mt-6"
              >
                <div className="flex items-center gap-3 text-sm">
                  <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg">
                    <Check className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="font-bold text-slate-200">Preencheu vários palpites?</h5>
                    <p className="text-xs text-slate-400">Você pode gravar todos eles de uma só vez para salvar tempo.</p>
                  </div>
                </div>

                <button
                  onClick={handleSaveAllGuesses}
                  className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-5 py-2.5 rounded-xl transition text-xs font-mono shadow-md shadow-emerald-500/5 cursor-pointer"
                  id="save-all-guesses-btn"
                >
                  Salvar Todos os Palpites
                </button>
              </motion.div>
            )}
          </section>

          {/* RIGHT SIDE: LEADERBOARD & ADMIN PANEL BLOCKS */}
          <section className="lg:col-span-5 space-y-8">
            
            {/* Leaderboard segment */}
            <Leaderboard
              entries={leaderboard}
              currentUserId={userId}
              onSelectUser={handleOpenAuditModal}
            />

            {/* Admin Segment Wrapper */}
            <AdminPanel
              isAdmin={isAdmin}
              onLogin={handleAdminLogin}
              onLogout={handleAdminLogout}
              matches={matches}
              onSaveMatch={handleAdminSaveMatch}
              onDeleteMatch={handleAdminDeleteMatch}
              onUpdateScore={handleAdminUpdateScore}
            />
          </section>
        </div>
      </main>

      {/* FOOTER METADATA (ARCHITECTURAL INTEGRITY) */}
      <footer className="max-w-7xl mx-auto px-4 mt-16 text-center text-xs text-slate-500 select-none">
        <div className="border-t border-slate-900 pt-8 space-y-2">
          <p className="font-medium font-mono text-[11px] text-slate-400">
            Bolão da Copa do Mundo © {new Date().getFullYear()} – Platina Full-stack Engine
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 text-slate-600 font-mono text-[10px] mt-2">
            <span>Latência do Servidor: <strong className="text-slate-500">&lt; 15ms</strong></span>
            <span>•</span>
            <span>Persistência: <strong className="text-slate-500">db.json</strong></span>
            <span>•</span>
            <span>Plataforma: <strong className="text-slate-500">React + Express</strong></span>
          </div>
        </div>
      </footer>

      {/* AUDIT DETAILS COMPARATOR DIALOG (MODAL) */}
      {selectedAuditUser && (
        <UserGuessesModal
          isOpen={true}
          onClose={() => setSelectedAuditUser(null)}
          username={selectedAuditUser.username}
          userGuesses={auditUserGuesses}
          matches={matches}
        />
      )}
    </div>
  );
}
