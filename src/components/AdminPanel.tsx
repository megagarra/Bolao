import React, { useState } from 'react';
import { Match } from '../types';
import { Shield, Plus, Edit2, Trash2, Key, Check, AlertTriangle, RefreshCw, X } from 'lucide-react';
import { motion } from 'motion/react';

interface AdminPanelProps {
  isAdmin: boolean;
  onLogin: (password: string) => Promise<boolean>;
  onLogout: () => void;
  matches: Match[];
  onSaveMatch: (match: Partial<Match>) => Promise<boolean>;
  onDeleteMatch: (id: string) => Promise<boolean>;
  onUpdateScore: (id: string, goalsA: number | null, goalsB: number | null, status: 'scheduled' | 'finished') => Promise<boolean>;
}

export default function AdminPanel({
  isAdmin,
  onLogin,
  onLogout,
  matches,
  onSaveMatch,
  onDeleteMatch,
  onUpdateScore,
}: AdminPanelProps) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'scoring' | 'manage' | 'new'>('scoring');
  
  // Scoring temporary states
  const [editingScoreId, setEditingScoreId] = useState<string | null>(null);
  const [goalsA, setGoalsA] = useState<string>('');
  const [goalsB, setGoalsB] = useState<string>('');
  const [scoreStatus, setScoreStatus] = useState<'scheduled' | 'finished'>('finished');

  // New & Edit match states
  const [editMatchId, setEditMatchId] = useState<string | null>(null);
  const [teamA, setTeamA] = useState('');
  const [teamB, setTeamB] = useState('');
  const [teamAFlag, setTeamAFlag] = useState('🇧🇷');
  const [teamBFlag, setTeamBFlag] = useState('🏳️');
  const [date, setDate] = useState('');
  const [group, setGroup] = useState('Grupo A');

  // Loading indicator for asynchronous operations
  const [loading, setLoading] = useState(false);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const success = await onLogin(password);
    setLoading(false);
    if (!success) {
      setError('Senha incorreta! Dica: a senha padrão é admin123');
    } else {
      setPassword('');
    }
  };

  const handleScoreSubmit = async (matchId: string) => {
    if (goalsA === '' || goalsB === '') {
      dispatchStatusAlert('Por favor, preencha ambos os placares.');
      return;
    }
    setLoading(true);
    const success = await onUpdateScore(
      matchId,
      Number(goalsA),
      Number(goalsB),
      scoreStatus
    );
    setLoading(false);
    if (success) {
      setEditingScoreId(null);
    }
  };

  const handleSaveMatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamA || !teamB) return;

    setLoading(true);
    const matchData: Partial<Match> = {
      teamA,
      teamB,
      teamAFlag,
      teamBFlag,
      group,
      date,
    };
    if (editMatchId) {
      matchData.id = editMatchId;
    }

    const success = await onSaveMatch(matchData);
    setLoading(false);
    if (success) {
      // Clear
      resetMatchForm();
      setActiveTab('manage');
    }
  };

  const resetMatchForm = () => {
    setEditMatchId(null);
    setTeamA('');
    setTeamB('');
    setTeamAFlag('🇧🇷');
    setTeamBFlag('🏳️');
    setGroup('Grupo A');
    setDate('');
  };

  const handleEditMatchClick = (match: Match) => {
    setEditMatchId(match.id);
    setTeamA(match.teamA);
    setTeamB(match.teamB);
    setTeamAFlag(match.teamAFlag);
    setTeamBFlag(match.teamBFlag);
    setGroup(match.group);
    setDate(match.date);
    setActiveTab('new');
  };

  const handleDeleteMatchClick = async (id: string) => {
    if (confirm('Tem certeza que deseja excluir esta partida? Isso removerá todos os palpites dos usuários para ela.')) {
      setLoading(true);
      await onDeleteMatch(id);
      setLoading(false);
    }
  };

  const dispatchStatusAlert = (msg: string) => {
    setError(msg);
    setTimeout(() => setError(''), 4000);
  };

  const startScoring = (match: Match) => {
    setEditingScoreId(match.id);
    setGoalsA(match.teamAGoals !== null ? String(match.teamAGoals) : '0');
    setGoalsB(match.teamBGoals !== null ? String(match.teamBGoals) : '0');
    setScoreStatus(match.status);
  };

  const flagPresets = ['🇧🇷', '🇭🇷', '🇲🇽', '🇨🇲', '🇪🇸', '🇳🇱', '🇨🇱', '🇦🇺', '🇺🇸', '🇦🇷', '🇫🇷', '🇩🇪', '🇺🇾', '🇵🇹', '🇧🇪', '🇯🇵', '🇰🇷', '🇸🇦', '🇨🇦', '🇪🇨', '🇶🇦', '🇸🇪', '🇬🇧', '🇮🇹'];

  if (!isAdmin) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm relative">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 bg-rose-550/15 rounded-xl border border-rose-200">
            <Shield className="w-5 h-5 text-rose-600" />
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight">Painel de Administração</h3>
            <p className="text-xs text-slate-400 font-semibold font-mono">Modo restrito para lançamento de resultados</p>
          </div>
        </div>

        <form onSubmit={handleLoginSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-mono uppercase text-slate-650 mb-1.5 font-bold tracking-wide">
              Senha de Acesso
            </label>
            <div className="relative">
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Insira a senha do admin"
                className="w-full bg-slate-50 border border-slate-200 focus:border-slate-300 focus:bg-white focus:outline-none rounded-xl py-2.5 pl-3.5 pr-10 text-sm font-semibold text-slate-800"
                id="admin-password-input"
              />
              <Key className="w-4 h-4 text-slate-400 absolute top-3.5 right-3.5" />
            </div>
            <p className="text-[11px] text-slate-450 mt-2 font-mono">
              * Dica do desenvolvedor: use a senha do sistema <span className="text-amber-600 font-bold font-mono">admin123</span> para testar!
            </p>
          </div>

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2 font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 px-4 rounded-xl shadow-sm transition text-sm disabled:opacity-50 hover:shadow"
            id="admin-login-submit"
          >
            {loading ? 'Entrando...' : 'Autenticar'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm relative text-slate-800">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 mb-5 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-550/15 text-emerald-600 rounded-xl border border-emerald-200">
            <Shield className="w-5 h-5 text-emerald-600" />
          </div>
          <div>
            <h3 className="text-base font-black text-slate-800 flex items-center gap-1.5 uppercase tracking-wide">
              Área do Admin <span className="bg-emerald-100 text-emerald-850 rounded text-[9px] px-2 py-0.5 border border-emerald-250 font-bold lowercase">autorizado</span>
            </h3>
            <p className="text-xs text-slate-450 font-medium">Lance os resultados das partidas da Copa e controle o Bolão</p>
          </div>
        </div>

        <button
          onClick={onLogout}
          className="text-xs text-rose-600 bg-rose-50 hover:bg-rose-100/80 border border-rose-250/60 px-3.5 py-2 rounded-xl transition font-bold"
          id="admin-logout-btn"
        >
          Sair da Sessão Admin
        </button>
      </div>

      {/* Internal Navigation Tabs */}
      <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200/60 mb-6 font-mono text-xs text-slate-500">
        <button
          onClick={() => { setActiveTab('scoring'); resetMatchForm(); }}
          className={`flex-1 py-2 text-center rounded-lg transition font-semibold ${
            activeTab === 'scoring' ? 'bg-white text-slate-800 shadow-sm border border-slate-200/30' : 'hover:text-slate-800'
          }`}
        >
          Lançar Placar Real
        </button>
        <button
          onClick={() => { setActiveTab('manage'); resetMatchForm(); }}
          className={`flex-1 py-2 text-center rounded-lg transition font-semibold ${
            activeTab === 'manage' ? 'bg-white text-slate-800 shadow-sm border border-slate-200/30' : 'hover:text-slate-800'
          }`}
        >
          Editar Times/Jogos
        </button>
        <button
          onClick={() => { setActiveTab('new'); resetMatchForm(); }}
          className={`flex-1 py-2 text-center rounded-lg transition font-semibold ${
            activeTab === 'new' ? 'bg-white text-slate-800 shadow-sm border border-slate-200/30' : 'hover:text-slate-800'
          }`}
        >
          {editMatchId ? 'Editar Jogo' : 'Novo Jogo +'}
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-750 text-xs rounded-xl flex items-center gap-2 font-semibold">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Tab Contents */}
      {activeTab === 'scoring' && (
        <div className="space-y-3.5">
          <p className="text-xs text-slate-450 italic mb-1.5 font-medium">
            * Defina o placar oficial de um jogo. Ao dar 'Salvar', a tabela do bolão será re-calculada na hora!
          </p>

          <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
            {matches.map(match => {
              const isEditing = editingScoreId === match.id;

              return (
                <div key={match.id} className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-col gap-3">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-mono text-slate-550 bg-white border border-slate-200 px-2 py-0.5 rounded-full font-semibold">
                      {match.group} • {match.date}
                    </span>
                    <span className={`text-[10px] font-mono font-bold uppercase rounded-full px-2 py-0.5 border ${
                      match.status === 'finished' 
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-250' 
                        : 'bg-amber-50 text-amber-700 border-amber-250'
                    }`}>
                      {match.status === 'finished' ? 'Encerrado' : 'Aberto'}
                    </span>
                  </div>

                  {isEditing ? (
                    <div className="flex flex-col gap-3 bg-white p-3 rounded-lg border border-slate-200/80">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-1.5 flex-1 justify-end">
                          <span className="text-sm font-bold text-slate-800">{match.teamA}</span>
                          <span className="text-xl leading-none">{match.teamAFlag}</span>
                        </div>

                        <div className="flex items-center gap-1.5 justify-center">
                          <input
                            type="number"
                            min="0"
                            value={goalsA}
                            onChange={(e) => setGoalsA(e.target.value)}
                            className="w-12 text-center bg-slate-50 border border-slate-200 focus:bg-white focus:border-slate-300 text-lg font-black font-mono text-emerald-600 rounded-lg p-1.5"
                          />
                          <span className="text-slate-400 font-bold font-mono px-0.5">X</span>
                          <input
                            type="number"
                            min="0"
                            value={goalsB}
                            onChange={(e) => setGoalsB(e.target.value)}
                            className="w-12 text-center bg-slate-50 border border-slate-200 focus:bg-white focus:border-slate-300 text-lg font-black font-mono text-emerald-600 rounded-lg p-1.5"
                          />
                        </div>

                        <div className="flex items-center gap-1.5 flex-1">
                          <span className="text-xl leading-none">{match.teamBFlag}</span>
                          <span className="text-sm font-bold text-slate-800">{match.teamB}</span>
                        </div>
                      </div>

                      {/* Status toggle & action triggers */}
                      <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 mt-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-slate-650 font-mono font-bold">Status do Jogo:</span>
                          <select
                            value={scoreStatus}
                            onChange={(e) => setScoreStatus(e.target.value as 'scheduled' | 'finished')}
                            className="bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 font-mono p-1 focus:outline-none"
                          >
                            <option value="finished">Encerrado (Calcula Pontos)</option>
                            <option value="scheduled">Aberto (Permite Palpites)</option>
                          </select>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setEditingScoreId(null)}
                            className="p-1 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-650 rounded-lg text-xs font-semibold transition border border-slate-200/40"
                          >
                            Cancelar
                          </button>
                          <button
                            onClick={() => handleScoreSubmit(match.id)}
                            className="p-1 px-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs flex items-center gap-1 transition shadow-sm"
                          >
                            <Check className="w-3 h-3" /> Salvar
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-lg leading-none">{match.teamAFlag}</span>
                          <span className="text-xs font-bold text-slate-700">{match.teamA}</span>
                        </div>

                        <div className="text-sm font-black font-mono bg-white text-slate-800 py-1 px-2.5 rounded-lg border border-slate-200">
                          {match.teamAGoals !== null ? `${match.teamAGoals} - ${match.teamBGoals}` : 'VS'}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span className="text-lg leading-none">{match.teamBFlag}</span>
                          <span className="text-xs font-bold text-slate-700">{match.teamB}</span>
                        </div>
                      </div>

                      <button
                        onClick={() => startScoring(match)}
                        className="text-xs bg-white hover:bg-slate-50 border border-slate-200 text-slate-650 font-bold px-3 py-1.5 rounded-lg transition shadow-sm"
                      >
                        Lançar Placar
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'manage' && (
        <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
          {matches.map(match => (
            <div key={match.id} className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex justify-between items-center">
              <div>
                <p className="text-[10px] font-mono text-slate-550 font-bold uppercase">{match.group}</p>
                <div className="flex items-center gap-2 mt-0.5 text-sm font-bold text-slate-800">
                  <span>{match.teamAFlag} {match.teamA}</span>
                  <span className="text-slate-400 font-mono text-xs font-semibold">vs</span>
                  <span>{match.teamBFlag} {match.teamB}</span>
                </div>
                <p className="text-[10px] text-slate-450 font-mono mt-1 font-semibold">{match.date}</p>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleEditMatchClick(match)}
                  className="p-1.5 hover:bg-slate-200/60 text-amber-600 hover:text-amber-700 rounded-lg transition"
                  title="Editar dados do Jogo"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDeleteMatchClick(match.id)}
                  className="p-1.5 hover:bg-slate-200/60 text-rose-600 hover:text-rose-700 rounded-lg transition"
                  title="Deletar partida"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'new' && (
        <form onSubmit={handleSaveMatchSubmit} className="space-y-4">
          <h4 className="text-xs font-mono font-bold text-slate-600 uppercase tracking-wider mb-2">
            {editMatchId ? 'Alterar Cadastro do Jogo' : 'Cadastrar Jogo da Copa'}
          </h4>

          <div className="grid grid-cols-2 gap-4">
            {/* Team A */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-mono text-slate-450 font-bold uppercase">Seleção Mandante (A)</label>
              <input
                type="text"
                value={teamA}
                required
                onChange={(e) => setTeamA(e.target.value)}
                placeholder="Ex: Brasil"
                className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-slate-300 focus:outline-none rounded-lg p-2 text-sm text-slate-800 font-semibold"
              />
              {/* Flag Selection */}
              <div className="flex flex-wrap gap-1 mt-1 bg-slate-50 p-1.5 rounded-lg border border-slate-250/50">
                {flagPresets.map(f => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setTeamAFlag(f)}
                    className={`w-6 h-6 flex items-center justify-center text-sm rounded ${teamAFlag === f ? 'bg-white border border-slate-300 shadow-sm' : 'opacity-60 hover:opacity-100'}`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {/* Team B */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-mono text-slate-450 font-bold uppercase">Seleção Visitante (B)</label>
              <input
                type="text"
                value={teamB}
                required
                onChange={(e) => setTeamB(e.target.value)}
                placeholder="Ex: Croácia"
                className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-slate-300 focus:outline-none rounded-lg p-2 text-sm text-slate-800 font-semibold"
              />
              {/* Flag Selection */}
              <div className="flex flex-wrap gap-1 mt-1 bg-slate-50 p-1.5 rounded-lg border border-slate-250/50">
                {flagPresets.map(f => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setTeamBFlag(f)}
                    className={`w-6 h-6 flex items-center justify-center text-sm rounded ${teamBFlag === f ? 'bg-white border border-slate-300 shadow-sm' : 'opacity-60 hover:opacity-100'}`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-[11px] font-mono text-slate-450 font-bold uppercase">Grupo da Partida</label>
              <select
                value={group}
                onChange={(e) => setGroup(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-slate-300 focus:outline-none rounded-lg p-2 text-sm text-slate-700 font-mono font-semibold"
              >
                <option value="Grupo A">Grupo A</option>
                <option value="Grupo B">Grupo B</option>
                <option value="Grupo C">Grupo C</option>
                <option value="Grupo D">Grupo D</option>
                <option value="Grupo E">Grupo E</option>
                <option value="Grupo F">Grupo F</option>
                <option value="Grupo G">Grupo G</option>
                <option value="Grupo H">Grupo H</option>
                <option value="Oitavas de Final">Oitavas de Final</option>
                <option value="Quartas de Final">Quartas de Final</option>
                <option value="Semifinal">Semifinal</option>
                <option value="Grande Final">Grande Final</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-mono text-slate-450 font-bold uppercase">Data e Horário</label>
              <input
                type="text"
                value={date}
                required
                onChange={(e) => setDate(e.target.value)}
                placeholder="Ex: Quinta, 11 Jun - 15:00"
                className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-slate-300 focus:outline-none rounded-lg p-2 text-sm text-slate-800 font-semibold"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 mt-4">
            {editMatchId && (
              <button
                type="button"
                onClick={resetMatchForm}
                className="bg-slate-100 hover:bg-slate-200 text-slate-650 hover:text-slate-700 text-xs font-bold py-2 px-4 rounded-xl transition border border-slate-200"
              >
                Cancelar Edição
              </button>
            )}
            <button
              type="submit"
              disabled={loading}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2 px-5 rounded-xl transition shadow-sm hover:shadow disabled:opacity-50"
            >
              {loading ? 'Aguarde...' : (editMatchId ? 'Salvar Edição' : 'Criar Jogo')}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
