import React from 'react';
import { Match, Guess } from '../types';
import { X, CheckCircle, AlertCircle, HelpCircle, TrendingUp } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface UserGuessesModalProps {
  isOpen: boolean;
  onClose: () => void;
  username: string;
  userGuesses: Record<string, Guess>;
  matches: Match[];
}

export default function UserGuessesModal({ isOpen, onClose, username, userGuesses, matches }: UserGuessesModalProps) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="relative w-full max-w-2xl bg-slate-950 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh]"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-slate-800 bg-slate-900/60">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-500/15 rounded-xl border border-amber-500/30">
                <TrendingUp className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-100">Palpites de {username}</h3>
                <p className="text-xs text-slate-400">Linha do tempo das previsões</p>
              </div>
            </div>
            
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-100 bg-slate-800 hover:bg-slate-700 rounded-lg transition"
              id="close-guesses-modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Matches List */}
          <div className="overflow-y-auto p-6 space-y-4 flex-1">
            {matches.map(match => {
              const guess = userGuesses[match.id];
              const isFinished = match.status === 'finished';

              // Calculate points for this specific guess
              let pointsEarned = 0;
              let description = 'Aguardando jogo';
              let badgeStyle = 'bg-slate-800 text-slate-400 border-slate-700';

              if (guess && isFinished) {
                const actualA = match.teamAGoals!;
                const actualB = match.teamBGoals!;
                const guessA = guess.teamAGoals;
                const guessB = guess.teamBGoals;

                if (guessA === actualA && guessB === actualB) {
                  pointsEarned = 25;
                  description = 'Placar Exato (+25 pts)';
                  badgeStyle = 'bg-amber-500/15 text-amber-400 border-amber-500/40';
                } else {
                  const actualSign = Math.sign(actualA - actualB);
                  const guessSign = Math.sign(guessA - guessB);

                  if (actualSign === guessSign) {
                    const actualDiff = actualA - actualB;
                    const guessDiff = guessA - guessB;

                    if (actualDiff === guessDiff) {
                      pointsEarned = 15;
                      description = 'Saldo de Gols (+15 pts)';
                      badgeStyle = 'bg-blue-500/15 text-blue-300 border-blue-500/40';
                    } else {
                      pointsEarned = 10;
                      description = 'Vencedor correto (+10 pts)';
                      badgeStyle = 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40';
                    }
                  } else {
                    pointsEarned = 0;
                    description = 'Zero pontos obtidos';
                    badgeStyle = 'bg-rose-500/10 text-rose-400 border-rose-500/30';
                  }
                }
              }

              return (
                <div
                  key={match.id}
                  className="bg-slate-900/50 border border-slate-800/80 rounded-2xl p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                >
                  {/* Left part: Teams & Score */}
                  <div className="flex-1">
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <span className="text-[10px] font-mono text-slate-500 font-semibold uppercase">{match.group}</span>
                      <span className="text-[10px] font-mono text-slate-600">•</span>
                      <span className="text-[10px] font-mono text-slate-400">{match.date}</span>
                    </div>

                    <div className="flex items-center gap-4">
                      {/* Team A */}
                      <div className="flex items-center gap-2">
                        <span className="text-xl leading-none">{match.teamAFlag}</span>
                        <span className="text-sm font-semibold text-slate-200">{match.teamA}</span>
                      </div>

                      <div className="px-2 py-0.5 rounded-lg bg-slate-950 text-xs font-mono font-bold text-slate-400 border border-slate-800">
                        VS
                      </div>

                      {/* Team B */}
                      <div className="flex items-center gap-2">
                        <span className="text-xl leading-none">{match.teamBFlag}</span>
                        <span className="text-sm font-semibold text-slate-200">{match.teamB}</span>
                      </div>
                    </div>
                  </div>

                  {/* Guess comparison */}
                  <div className="flex items-center gap-4 bg-slate-950/60 p-3 rounded-xl border border-slate-800 md:min-w-[280px]">
                    <div className="flex-1 text-center md:text-left">
                      <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider mb-1">Palpite de {username}</p>
                      {guess ? (
                        <p className="text-lg font-black font-mono text-slate-100">
                          {guess.teamAGoals} <span className="text-slate-600">-</span> {guess.teamBGoals}
                        </p>
                      ) : (
                        <p className="text-xs text-slate-600 font-mono italic">Sem palpite</p>
                      )}
                    </div>

                    {isFinished && (
                      <div className="text-center md:text-right border-l border-slate-800 pl-4">
                        <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider mb-1">Resultado Real</p>
                        <p className="text-base font-black font-mono text-slate-300">
                          {match.teamAGoals} <span className="text-slate-700">-</span> {match.teamBGoals}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Outcome badge */}
                  <div className="md:w-44 flex flex-col justify-center items-end">
                    {isFinished ? (
                      <div className={`w-full text-center py-2 px-3 rounded-xl border font-semibold text-xs font-mono ${badgeStyle}`}>
                        {description}
                      </div>
                    ) : (
                      <div className="w-full text-center py-2 px-3 rounded-xl border border-dashed border-slate-800 text-slate-500 text-xs font-mono">
                        Aguardando resultado
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {matches.length === 0 && (
              <div className="text-center py-8 text-slate-500">Nenhuma partida registrada até o momento.</div>
            )}
          </div>

          {/* Footer stats summary */}
          <div className="p-4 bg-slate-900/60 border-t border-slate-800 text-center text-[11px] text-slate-400">
            A Copa do Mundo já se iniciou! Todos os palpites de outros participantes ficam visíveis para auditoria transparente.
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
