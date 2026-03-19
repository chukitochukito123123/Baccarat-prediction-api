/*
  # Baccarat Prediction System Schema

  1. New Tables
    - `sessions`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references auth.users)
      - `started_at` (timestamptz)
      - `ended_at` (timestamptz, nullable)
      - `is_active` (boolean)
      - `total_signals` (integer)
      - `total_wins` (integer)
      - `total_losses` (integer)
      - `win_rate` (decimal)
      - `total_profit` (decimal)
      - `profit_percentage` (decimal)
    
    - `signals`
      - `id` (uuid, primary key)
      - `session_id` (uuid, references sessions)
      - `round_number` (integer)
      - `prediction` (text) - 'banker', 'player', 'tie'
      - `confidence` (decimal)
      - `martingale_level` (integer)
      - `status` (text) - 'pending', 'win', 'loss'
      - `result` (text, nullable)
      - `created_at` (timestamptz)
      - `completed_at` (timestamptz, nullable)
      - `bet_amount` (decimal)
      - `profit_loss` (decimal, nullable)
    
    - `game_history`
      - `id` (uuid, primary key)
      - `session_id` (uuid, references sessions)
      - `round_number` (integer)
      - `result` (text) - 'banker', 'player', 'tie'
      - `created_at` (timestamptz)
    
    - `statistics`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references auth.users)
      - `total_sessions` (integer)
      - `total_signals` (integer)
      - `total_wins` (integer)
      - `total_losses` (integer)
      - `overall_win_rate` (decimal)
      - `total_profit` (decimal)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to manage their own data
*/

CREATE TABLE IF NOT EXISTS sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id),
  started_at timestamptz DEFAULT now(),
  ended_at timestamptz,
  is_active boolean DEFAULT true,
  total_signals integer DEFAULT 0,
  total_wins integer DEFAULT 0,
  total_losses integer DEFAULT 0,
  win_rate decimal DEFAULT 0,
  total_profit decimal DEFAULT 0,
  profit_percentage decimal DEFAULT 0
);

CREATE TABLE IF NOT EXISTS signals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid REFERENCES sessions(id) ON DELETE CASCADE,
  round_number integer NOT NULL,
  prediction text NOT NULL,
  confidence decimal DEFAULT 0,
  martingale_level integer DEFAULT 1,
  status text DEFAULT 'pending',
  result text,
  created_at timestamptz DEFAULT now(),
  completed_at timestamptz,
  bet_amount decimal DEFAULT 0,
  profit_loss decimal DEFAULT 0
);

CREATE TABLE IF NOT EXISTS game_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid REFERENCES sessions(id) ON DELETE CASCADE,
  round_number integer NOT NULL,
  result text NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS statistics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) UNIQUE,
  total_sessions integer DEFAULT 0,
  total_signals integer DEFAULT 0,
  total_wins integer DEFAULT 0,
  total_losses integer DEFAULT 0,
  overall_win_rate decimal DEFAULT 0,
  total_profit decimal DEFAULT 0,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE signals ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE statistics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own sessions"
  ON sessions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own sessions"
  ON sessions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own sessions"
  ON sessions FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view signals from own sessions"
  ON signals FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM sessions
      WHERE sessions.id = signals.session_id
      AND sessions.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create signals for own sessions"
  ON signals FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM sessions
      WHERE sessions.id = signals.session_id
      AND sessions.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update signals from own sessions"
  ON signals FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM sessions
      WHERE sessions.id = signals.session_id
      AND sessions.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM sessions
      WHERE sessions.id = signals.session_id
      AND sessions.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can view game history from own sessions"
  ON game_history FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM sessions
      WHERE sessions.id = game_history.session_id
      AND sessions.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create game history for own sessions"
  ON game_history FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM sessions
      WHERE sessions.id = game_history.session_id
      AND sessions.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can view own statistics"
  ON statistics FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own statistics"
  ON statistics FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own statistics"
  ON statistics FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);