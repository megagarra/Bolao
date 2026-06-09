import React from 'react';
import { LeaderboardEntry } from '../types';
import { Trophy, Award, Target, HelpCircle, Shield, CheckCircle } from 'lucide-react';
import { motion } from 'motion/react';

interface LeaderboardProps {
  entries: LeaderboardEntry[];
  currentUserId: string | null;
  onSelectUser: (userId: string, username: string) => void;
}

export default function Leaderboard({ entries, currentUserId, onSelectUser }: LeaderboardProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm relative overflow-hidden text-slate-800">
      {/* Background radial highlight */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-500 rounded-xl shadow-md">
            <Trophy className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-800 tracking-tight flex items-center gap-1.5 uppercase">
              Classificação Geral
            </h3>
            <p className="text-xs text-slate-400 font-mono">Atualizado em tempo real</p>
          </div>
        </div>
        <span className="text-xs bg-slate-100 text-slate-600 font-mono px-2.5 py-1 rounded-full border border-slate-200/50 font-bold">
          {entries.length} Participantes
        </span>
      </div>

      {entries.length === 0 ? (
        <div className="text-center py-12 text-slate-400 border border-dashed border-slate-200 rounded-xl">
          <p className="text-sm font-medium">Nenhum jogador cadastrado ainda.</p>
          <p className="text-xs mt-1">Crie seu apelido no painel de palpites!</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-[580px] overflow-y-auto pr-1">
          {entries.map((entry, index) => {
            const isMe = currentUserId === entry.userId;
            const rank = index + 1;

            // Medals or badges
            const getRankBadge = () => {
              if (rank === 1) {
                return (
                  <div className="w-6 h-6 rounded-full bg-amber-500/10 flex items-center justify-center border border-amber-500/30 text-amber-600 font-bold text-xs shadow-sm">
                    1º
                  </div>
                );
              }
              if (rank === 2) {
                return (
                  <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center border border-slate-300 text-slate-700 font-bold text-xs shadow-sm">
                    2º
                  </div>
                );
              }
              if (rank === 3) {
                return (
                  <div className="w-6 h-6 rounded-full bg-amber-700/10 flex items-center justify-center border border-amber-700/30 text-amber-800 font-bold text-xs shadow-sm">
                    3º
                  </div>
                );
              }
              return (
                <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-mono text-[10px] font-bold">
                  {rank}
                </div>
              );
            };

            return (
              <motion.div
                key={entry.userId}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: index * 0.04 }}
                whileHover={{ scale: 1.01 }}
                onClick={() => onSelectUser(entry.userId, entry.username)}
                className={`flex items-center justify-between p-3.5 rounded-xl transition-all cursor-pointer group ${
                  isMe
                    ? 'bg-emerald-50 border-2 border-emerald-500/30 shadow-sm'
                    : 'bg-white hover:bg-slate-50 border border-slate-200/80 hover:border-slate-300'
                }`}
                id={`leaderboard-user-${entry.userId}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {getRankBadge()}
                  <div className="min-w-0">
                    <span
                      className={`text-sm font-bold truncate block ${
                        isMe ? 'text-emerald-700' : 'text-slate-800 group-hover:text-emerald-600'
                      }`}
                    >
                      {entry.username} {isMe && <span className="text-[10px] text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded ml-1 font-bold">Você</span>}
                    </span>
                    
                    {/* Distribution Stats */}
                    <div className="flex items-center gap-3 mt-1 text-[10.5px] text-slate-550 font-mono font-medium">
                      <span className="flex items-center gap-0.5 text-amber-600" title="Placares Exatos">
                        <CheckCircle className="w-2.5 h-2.5" />
                        {entry.exactScores}ex
                      </span>
                      <span className="flex items-center gap-0.5 text-blue-600" title="Saldos Corretos">
                        <Target className="w-2.5 h-2.5" />
                        {entry.correctGoalDiffs}sd
                      </span>
                      <span className="flex items-center gap-0.5 text-slate-500" title="Vencedores Corretos">
                        <Award className="w-2.5 h-2.5" />
                        {entry.correctOutcomes}vc
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-right pl-3">
                  <div className={`text-base font-black font-mono leading-none ${isMe ? 'text-emerald-700' : 'text-slate-800'}`}>
                    {entry.points}
                  </div>
                  <span className="text-[9px] text-slate-400 uppercase tracking-wider font-mono font-bold">pontos</span>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Rules Summary Accordion */}
      <div className="mt-6 pt-5 border-t border-slate-100 text-xs text-slate-600 space-y-2 select-none">
        <h4 className="font-bold text-slate-700 flex items-center gap-1.5 mb-2 uppercase tracking-wide text-[11px]">
          <HelpCircle className="w-4 h-4 text-emerald-600" />
          Como funciona a pontuação?
        </h4>
        <div className="grid grid-cols-3 gap-2 font-mono text-[10px] text-center">
          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200/60">
            <div className="text-amber-600 font-bold text-xs mb-0.5">+25 Pts</div>
            <div className="text-slate-450 font-semibold">Placar Exato</div>
          </div>
          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200/60">
            <div className="text-blue-600 font-bold text-xs mb-0.5">+15 Pts</div>
            <div className="text-slate-450 font-semibold">Saldo Exato</div>
          </div>
          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200/60">
            <div className="text-emerald-700 font-bold text-xs mb-0.5">+10 Pts</div>
            <div className="text-slate-450 font-semibold">Vencedor</div>
          </div>
        </div>
        <p className="text-[10px] text-slate-400 italic mt-2 text-center font-medium">
          * Clique na linha de um jogador para ver todos os palpites dele!
        </p>
      </div>
    </div>
  );
}
