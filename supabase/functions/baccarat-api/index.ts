import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface PredictionRequest {
  history?: string[];
  martingaleLevel?: number;
}

interface SessionRequest {
  action: 'start' | 'pause' | 'resume' | 'end';
}

interface SignalRequest {
  sessionId: string;
  roundNumber: number;
  result?: string;
  betAmount?: number;
}

function analyzeBaccaratPattern(history: string[]): {
  prediction: string;
  confidence: number;
} {
  if (!history || history.length === 0) {
    return {
      prediction: Math.random() > 0.5 ? 'banker' : 'player',
      confidence: 0.5,
    };
  }

  const recentHistory = history.slice(-6);
  const bankerCount = recentHistory.filter((r) => r === 'banker').length;
  const playerCount = recentHistory.filter((r) => r === 'player').length;

  let prediction = 'banker';
  let confidence = 0.5;

  if (bankerCount > playerCount + 2) {
    prediction = 'player';
    confidence = 0.65 + Math.random() * 0.15;
  } else if (playerCount > bankerCount + 2) {
    prediction = 'banker';
    confidence = 0.65 + Math.random() * 0.15;
  } else {
    const lastThree = recentHistory.slice(-3);
    const allSame = lastThree.every((r) => r === lastThree[0]);

    if (allSame && lastThree.length === 3) {
      prediction = lastThree[0] === 'banker' ? 'player' : 'banker';
      confidence = 0.7 + Math.random() * 0.2;
    } else {
      prediction = bankerCount >= playerCount ? 'banker' : 'player';
      confidence = 0.55 + Math.random() * 0.15;
    }
  }

  return { prediction, confidence: Math.min(confidence, 0.95) };
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'No authorization header' }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const token = authHeader.replace('Bearer ', '');
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Invalid token' }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const url = new URL(req.url);
    const path = url.pathname.split('/').pop();

    if (path === 'session' && req.method === 'POST') {
      const { action }: SessionRequest = await req.json();

      if (action === 'start') {
        const { data: session, error } = await supabase
          .from('sessions')
          .insert({
            user_id: user.id,
            is_active: true,
          })
          .select()
          .single();

        if (error) throw error;

        return new Response(JSON.stringify({ session }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      if (action === 'pause' || action === 'end') {
        const { data: session, error } = await supabase
          .from('sessions')
          .update({
            is_active: action === 'resume',
            ended_at: action === 'end' ? new Date().toISOString() : null,
          })
          .eq('user_id', user.id)
          .eq('is_active', true)
          .select()
          .single();

        if (error) throw error;

        return new Response(JSON.stringify({ session }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    if (path === 'predict' && req.method === 'POST') {
      const { history, martingaleLevel = 1 }: PredictionRequest =
        await req.json();

      const { prediction, confidence } = analyzeBaccaratPattern(history || []);

      const { data: activeSession } = await supabase
        .from('sessions')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_active', true)
        .single();

      if (activeSession) {
        const roundNumber = activeSession.total_signals + 1;

        const { data: signal } = await supabase
          .from('signals')
          .insert({
            session_id: activeSession.id,
            round_number: roundNumber,
            prediction,
            confidence,
            martingale_level: martingaleLevel,
            status: 'pending',
          })
          .select()
          .single();

        return new Response(
          JSON.stringify({
            prediction,
            confidence,
            martingaleLevel,
            roundNumber,
            signal,
          }),
          {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      return new Response(
        JSON.stringify({
          prediction,
          confidence,
          martingaleLevel,
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (path === 'signal' && req.method === 'POST') {
      const { sessionId, roundNumber, result, betAmount }: SignalRequest =
        await req.json();

      const { data: signal } = await supabase
        .from('signals')
        .select('*')
        .eq('session_id', sessionId)
        .eq('round_number', roundNumber)
        .single();

      if (!signal) {
        return new Response(
          JSON.stringify({ error: 'Signal not found' }),
          {
            status: 404,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      const isWin = signal.prediction === result;
      const profitLoss = isWin
        ? betAmount || 0
        : -(betAmount || 0);

      await supabase
        .from('signals')
        .update({
          status: isWin ? 'win' : 'loss',
          result,
          completed_at: new Date().toISOString(),
          profit_loss: profitLoss,
        })
        .eq('id', signal.id);

      const { data: session } = await supabase
        .from('sessions')
        .select('*')
        .eq('id', sessionId)
        .single();

      if (session) {
        const totalWins = session.total_wins + (isWin ? 1 : 0);
        const totalLosses = session.total_losses + (isWin ? 0 : 1);
        const totalSignals = session.total_signals + 1;
        const winRate = (totalWins / totalSignals) * 100;
        const totalProfit = session.total_profit + profitLoss;

        await supabase
          .from('sessions')
          .update({
            total_signals: totalSignals,
            total_wins: totalWins,
            total_losses: totalLosses,
            win_rate: winRate,
            total_profit: totalProfit,
            profit_percentage:
              ((totalProfit / (totalSignals * (betAmount || 10))) * 100),
          })
          .eq('id', sessionId);
      }

      return new Response(
        JSON.stringify({
          success: true,
          isWin,
          profitLoss,
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (path === 'statistics' && req.method === 'GET') {
      const { data: sessions } = await supabase
        .from('sessions')
        .select('*')
        .eq('user_id', user.id)
        .order('started_at', { ascending: false });

      const activeSession = sessions?.find((s) => s.is_active);

      const { data: recentSignals } = await supabase
        .from('signals')
        .select('*')
        .eq('session_id', activeSession?.id || '')
        .order('created_at', { ascending: false })
        .limit(10);

      return new Response(
        JSON.stringify({
          activeSession,
          recentSignals: recentSignals || [],
          allSessions: sessions || [],
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Endpoint not found' }),
      {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
