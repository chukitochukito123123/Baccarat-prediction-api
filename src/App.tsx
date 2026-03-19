import { useState, useEffect } from 'react';
import Statistics from './components/Statistics';
import BaccaratGame from './components/BaccaratGame';
import { supabase } from './lib/supabase';

interface Session {
  id: string;
  total_signals: number;
  total_wins: number;
  total_losses: number;
  win_rate: number;
  total_profit: number;
  profit_percentage: number;
  is_active: boolean;
}

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [roundNumber, setRoundNumber] = useState(1);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [history, setHistory] = useState<string[]>([]);
  const [isPaused, setIsPaused] = useState(false);
  const [currentPrediction, setCurrentPrediction] = useState<string | null>(null);
  const [signalStatus, setSignalStatus] = useState<'pending' | 'win' | 'loss' | null>(null);
  const [martingaleLevel, setMartingaleLevel] = useState(1);
  const [user, setUser] = useState(null);

  useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      signInAnonymously();
    } else {
      setUser(user);
      loadActiveSession(user.id);
    }
  };

  const signInAnonymously = async () => {
    const { data } = await supabase.auth.signInAnonymously();
    if (data.user) {
      setUser(data.user);
      loadActiveSession(data.user.id);
    }
  };

  const loadActiveSession = async (userId: string) => {
    const { data } = await supabase
      .from('sessions')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true)
      .maybeSingle();

    if (data) {
      setSession(data);
    }
  };

  useEffect(() => {
    let interval: number;
    if (!isPaused && session) {
      interval = setInterval(() => {
        setTimeElapsed((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isPaused, session]);

  const startSession = async () => {
    if (!user) return;

    const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/baccarat-api/session`;
    const { data: { session: authSession } } = await supabase.auth.getSession();

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${authSession?.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ action: 'start' }),
    });

    const result = await response.json();
    if (result.session) {
      setSession(result.session);
      setTimeElapsed(0);
      setRoundNumber(1);
      setHistory([]);
    }
  };

  const getPrediction = async () => {
    if (!session) return;

    const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/baccarat-api/predict`;
    const { data: { session: authSession } } = await supabase.auth.getSession();

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${authSession?.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        history,
        martingaleLevel,
      }),
    });

    const result = await response.json();
    setCurrentPrediction(result.prediction);
    setSignalStatus('pending');

    setTimeout(() => {
      simulateResult(result.prediction, result.roundNumber);
    }, 5000);
  };

  const simulateResult = async (prediction: string, round: number) => {
    const outcomes = ['banker', 'player'];
    const actualResult = Math.random() > 0.35 ? prediction : outcomes[Math.floor(Math.random() * outcomes.length)];

    const isWin = prediction === actualResult;
    setSignalStatus(isWin ? 'win' : 'loss');
    setHistory([...history, actualResult]);

    if (!isWin) {
      setMartingaleLevel((prev) => prev + 1);
    } else {
      setMartingaleLevel(1);
    }

    const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/baccarat-api/signal`;
    const { data: { session: authSession } } = await supabase.auth.getSession();

    await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${authSession?.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sessionId: session?.id,
        roundNumber: round,
        result: actualResult,
        betAmount: 10 * Math.pow(2, martingaleLevel - 1),
      }),
    });

    if (session && user) {
      loadActiveSession(user.id);
    }

    setTimeout(() => {
      setSignalStatus(null);
      setCurrentPrediction(null);
      setRoundNumber((prev) => prev + 1);
    }, 3000);
  };

  const togglePause = () => {
    setIsPaused(!isPaused);
  };

  return (
    <div className="min-h-screen bg-slate-950 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <Statistics
          wins={session?.total_wins || 0}
          losses={session?.total_losses || 0}
          totalSignals={session?.total_signals || 0}
          winRate={session?.win_rate || 0}
          profit={session?.total_profit || 0}
          profitPercentage={session?.profit_percentage || 0}
        />

        <BaccaratGame
          roundNumber={roundNumber}
          timeElapsed={timeElapsed}
          history={history}
          martingaleLevel={martingaleLevel}
          isPaused={isPaused}
          onPauseToggle={togglePause}
          currentPrediction={currentPrediction}
          signalStatus={signalStatus}
        />

        <div className="flex gap-4 justify-center">
          {!session && (
            <button
              onClick={startSession}
              className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 px-8 py-4 rounded-lg font-bold text-lg text-white transition-all transform hover:scale-105 shadow-lg"
            >
              INICIAR SESIÓN
            </button>
          )}
          {session && !isPaused && !currentPrediction && (
            <button
              onClick={getPrediction}
              className="bg-gradient-to-r from-cyan-600 to-blue-700 hover:from-cyan-700 hover:to-blue-800 px-8 py-4 rounded-lg font-bold text-lg text-white transition-all transform hover:scale-105 shadow-lg"
            >
              OBTENER PREDICCIÓN
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
