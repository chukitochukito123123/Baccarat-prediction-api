import { TrendingUp } from 'lucide-react';

interface StatisticsProps {
  wins: number;
  losses: number;
  totalSignals: number;
  winRate: number;
  profit: number;
  profitPercentage: number;
}

export default function Statistics({
  wins,
  losses,
  totalSignals,
  winRate,
  profit,
  profitPercentage,
}: StatisticsProps) {
  return (
    <div className="bg-gradient-to-r from-slate-900 to-slate-800 p-6 rounded-lg border border-cyan-500/30">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div>
          <h3 className="text-gray-400 text-sm mb-3">ESTADÍSTICA</h3>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-cyan-500/20 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-cyan-400" />
              </div>
              <div>
                <div className="text-cyan-400 text-2xl font-bold">{wins}</div>
                <div className="text-xs text-gray-400">VICTORIAS:</div>
              </div>
            </div>
            <div className="text-red-400 text-lg">
              DERROTAS: <span className="text-2xl font-bold">{losses}</span>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-gray-400 text-sm mb-3">SEÑALES</h3>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-cyan-500/20 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <div className="text-cyan-400 text-sm">TOMADAS::</div>
              <div className="text-white text-2xl font-bold">{totalSignals}</div>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-gray-400 text-sm mb-3">ÍNDICE</h3>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-cyan-500/20 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <div className="text-cyan-400 text-sm">VICTORIAS::</div>
              <div className="text-white text-2xl font-bold">{wins}</div>
              <div className="text-yellow-400 text-xl font-bold">
                {winRate.toFixed(2)}%
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 bg-gradient-to-r from-green-500 to-green-600 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex flex-col gap-1">
              <div className="w-2 h-6 bg-green-700 rounded"></div>
              <div className="w-2 h-8 bg-green-700 rounded"></div>
              <div className="w-2 h-10 bg-green-700 rounded"></div>
              <div className="w-2 h-12 bg-green-700 rounded"></div>
              <div className="w-2 h-14 bg-green-700 rounded"></div>
            </div>
            <div>
              <div className="text-white text-lg font-semibold">
                PROFIT TOTAL HOY
              </div>
              <div className="text-white text-sm">USDT</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-white text-3xl font-bold">
              {profit.toFixed(2)}
            </div>
            <div className="text-green-200 text-lg font-semibold">
              {profitPercentage >= 0 ? '+' : ''}
              {profitPercentage.toFixed(2)}%
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
