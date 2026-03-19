import { useState, useEffect } from 'react';
import { Circle, Pause, Play } from 'lucide-react';

interface BaccaratGameProps {
  roundNumber: number;
  timeElapsed: number;
  history: string[];
  martingaleLevel: number;
  isPaused: boolean;
  onPauseToggle: () => void;
  currentPrediction: string | null;
  signalStatus: 'pending' | 'win' | 'loss' | null;
}

export default function BaccaratGame({
  roundNumber,
  timeElapsed,
  history,
  martingaleLevel,
  isPaused,
  onPauseToggle,
  currentPrediction,
  signalStatus,
}: BaccaratGameProps) {
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    const hours = Math.floor(mins / 60);
    const displayMins = mins % 60;
    return `${String(hours).padStart(2, '0')}:${String(displayMins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const recentHistory = history.slice(-6);

  return (
    <div className="bg-gradient-to-br from-purple-900 via-purple-800 to-blue-900 rounded-xl p-8 text-white relative overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-cyan-400 to-purple-500"></div>

      <div className="text-center mb-6">
        <h2 className="text-cyan-300 text-3xl font-bold mb-2">BACCARAT 7</h2>
        <div className="text-yellow-400 text-xl font-semibold">
          RONDA {roundNumber}
        </div>
      </div>

      <div className="flex justify-center gap-2 mb-6">
        {recentHistory.map((result, index) => (
          <Circle
            key={index}
            className={`w-10 h-10 ${
              result === 'banker'
                ? 'fill-blue-400 text-blue-400'
                : 'fill-red-400 text-red-400'
            }`}
          />
        ))}
        {Array.from({ length: 6 - recentHistory.length }).map((_, index) => (
          <Circle
            key={`empty-${index}`}
            className="w-10 h-10 text-gray-600"
          />
        ))}
      </div>

      <div className="text-center mb-8">
        <div className="text-pink-300 text-sm mb-2">TIEMPO TRANSCURRIDO</div>
        <div className="text-pink-400 text-3xl font-bold">
          {formatTime(timeElapsed)}
        </div>
      </div>

      {currentPrediction && (
        <div className="bg-slate-800/50 rounded-lg p-4 mb-6 backdrop-blur-sm border border-pink-500/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="text-sm text-gray-400">MG {martingaleLevel}</div>
              <div className="flex gap-2">
                <Circle
                  className={`w-8 h-8 ${
                    currentPrediction === 'banker'
                      ? 'fill-pink-400 text-pink-400 ring-2 ring-pink-400'
                      : 'text-gray-600'
                  }`}
                />
                <Circle
                  className={`w-8 h-8 ${
                    currentPrediction === 'player'
                      ? 'fill-red-400 text-red-400 ring-2 ring-red-400'
                      : 'text-gray-600'
                  }`}
                />
                <Circle
                  className={`w-8 h-8 ${
                    currentPrediction === 'tie'
                      ? 'fill-blue-400 text-blue-400 ring-2 ring-blue-400'
                      : 'text-gray-600'
                  }`}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-center">
        <button
          onClick={onPauseToggle}
          className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 px-8 py-4 rounded-lg font-bold text-lg transition-all transform hover:scale-105 shadow-lg flex items-center gap-2"
        >
          {isPaused ? (
            <>
              <Play className="w-6 h-6" />
              REANUDAR SESIÓN
            </>
          ) : (
            <>
              <Pause className="w-6 h-6" />
              PAUSAR SESIÓN
            </>
          )}
        </button>
      </div>

      {signalStatus && (
        <div className="mt-6 text-center">
          <div className="inline-block bg-slate-800/70 rounded-lg p-6 backdrop-blur-sm border border-cyan-400/50">
            <div className="text-gray-300 text-sm mb-3">
              SEÑAL FINALIZADA
            </div>
            <div
              className={`w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center ${
                signalStatus === 'win' ? 'bg-cyan-400' : 'bg-red-400'
              }`}
            >
              <svg
                className="w-10 h-10 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                {signalStatus === 'win' ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={3}
                    d="M5 13l4 4L19 7"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={3}
                    d="M6 18L18 6M6 6l12 12"
                  />
                )}
              </svg>
            </div>
            <div
              className={`text-2xl font-bold mb-2 ${
                signalStatus === 'win' ? 'text-cyan-400' : 'text-red-400'
              }`}
            >
              RESULTADO {signalStatus === 'win' ? 'POSITIVO' : 'NEGATIVO'}
            </div>
            <div className="text-green-400 text-sm flex items-center justify-center gap-2">
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
              Entrada directa validada
            </div>
            <div className="mt-4 bg-purple-900/50 px-6 py-2 rounded-lg inline-block">
              <div className="text-gray-300 text-sm">Martingala {martingaleLevel}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
