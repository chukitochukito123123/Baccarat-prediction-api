"""
API de Predicción de Baccarat
==============================

Esta API proporciona predicciones para el juego de mesa Baccarat basadas en
el análisis de patrones históricos y gestión de martingala.

Endpoints:
----------
POST /api/session - Gestionar sesiones (start, pause, resume, end)
POST /api/predict - Obtener predicción para la siguiente jugada
POST /api/signal - Actualizar resultado de una señal
GET /api/statistics - Obtener estadísticas de la sesión actual

Instalación:
-----------
pip install flask flask-cors psycopg2-binary python-dotenv

Uso:
----
python baccarat_api.py
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
from datetime import datetime
import random
import os
from typing import List, Dict, Optional
import psycopg2
from psycopg2.extras import RealDictCursor
from dotenv import load_dotenv

load_env()

app = Flask(__name__)
CORS(app)

DATABASE_URL = os.getenv('DATABASE_URL', 'postgresql://user:password@localhost:5432/baccarat')

def get_db_connection():
    """Crear conexión a la base de datos"""
    conn = psycopg2.connect(DATABASE_URL, cursor_factory=RealDictCursor)
    return conn

def analyze_baccarat_pattern(history: List[str]) -> Dict[str, any]:
    """
    Analiza el historial de juego y genera una predicción.

    Args:
        history: Lista de resultados anteriores ['banker', 'player', 'tie']

    Returns:
        Dict con 'prediction' y 'confidence'
    """
    if not history or len(history) == 0:
        return {
            'prediction': random.choice(['banker', 'player']),
            'confidence': 0.5
        }

    recent_history = history[-6:]
    banker_count = sum(1 for r in recent_history if r == 'banker')
    player_count = sum(1 for r in recent_history if r == 'player')

    prediction = 'banker'
    confidence = 0.5

    if banker_count > player_count + 2:
        prediction = 'player'
        confidence = 0.65 + random.random() * 0.15
    elif player_count > banker_count + 2:
        prediction = 'banker'
        confidence = 0.65 + random.random() * 0.15
    else:
        last_three = recent_history[-3:] if len(recent_history) >= 3 else recent_history
        all_same = all(r == last_three[0] for r in last_three) if last_three else False

        if all_same and len(last_three) == 3:
            prediction = 'player' if last_three[0] == 'banker' else 'banker'
            confidence = 0.7 + random.random() * 0.2
        else:
            prediction = 'banker' if banker_count >= player_count else 'player'
            confidence = 0.55 + random.random() * 0.15

    return {
        'prediction': prediction,
        'confidence': min(confidence, 0.95)
    }

@app.route('/api/session', methods=['POST', 'OPTIONS'])
def manage_session():
    """
    Gestionar sesiones de juego

    Body:
        {
            "action": "start" | "pause" | "resume" | "end",
            "user_id": "string" (opcional)
        }
    """
    if request.method == 'OPTIONS':
        return '', 200

    data = request.json
    action = data.get('action')
    user_id = data.get('user_id', 'default_user')

    conn = get_db_connection()
    cur = conn.cursor()

    try:
        if action == 'start':
            cur.execute("""
                INSERT INTO sessions (user_id, started_at, is_active)
                VALUES (%s, %s, %s)
                RETURNING *
            """, (user_id, datetime.now(), True))

            session = cur.fetchone()
            conn.commit()

            return jsonify({
                'session': dict(session)
            }), 201

        elif action in ['pause', 'end', 'resume']:
            is_active = action == 'resume'
            ended_at = datetime.now() if action == 'end' else None

            cur.execute("""
                UPDATE sessions
                SET is_active = %s, ended_at = %s
                WHERE user_id = %s AND is_active = true
                RETURNING *
            """, (is_active, ended_at, user_id))

            session = cur.fetchone()
            conn.commit()

            if not session:
                return jsonify({'error': 'No active session found'}), 404

            return jsonify({
                'session': dict(session)
            }), 200

        return jsonify({'error': 'Invalid action'}), 400

    except Exception as e:
        conn.rollback()
        return jsonify({'error': str(e)}), 500
    finally:
        cur.close()
        conn.close()

@app.route('/api/predict', methods=['POST', 'OPTIONS'])
def get_prediction():
    """
    Obtener predicción para la siguiente jugada

    Body:
        {
            "history": ["banker", "player", ...],
            "martingale_level": 1,
            "session_id": "uuid"
        }

    Response:
        {
            "prediction": "banker" | "player" | "tie",
            "confidence": 0.85,
            "martingale_level": 1,
            "round_number": 5,
            "signal": {...}
        }
    """
    if request.method == 'OPTIONS':
        return '', 200

    data = request.json
    history = data.get('history', [])
    martingale_level = data.get('martingale_level', 1)
    session_id = data.get('session_id')

    result = analyze_baccarat_pattern(history)
    prediction = result['prediction']
    confidence = result['confidence']

    conn = get_db_connection()
    cur = conn.cursor()

    try:
        cur.execute("""
            SELECT * FROM sessions WHERE id = %s AND is_active = true
        """, (session_id,))

        session = cur.fetchone()

        if session:
            round_number = session['total_signals'] + 1

            cur.execute("""
                INSERT INTO signals
                (session_id, round_number, prediction, confidence, martingale_level, status)
                VALUES (%s, %s, %s, %s, %s, %s)
                RETURNING *
            """, (session_id, round_number, prediction, confidence, martingale_level, 'pending'))

            signal = cur.fetchone()
            conn.commit()

            return jsonify({
                'prediction': prediction,
                'confidence': confidence,
                'martingale_level': martingale_level,
                'round_number': round_number,
                'signal': dict(signal) if signal else None
            }), 200

        return jsonify({
            'prediction': prediction,
            'confidence': confidence,
            'martingale_level': martingale_level
        }), 200

    except Exception as e:
        conn.rollback()
        return jsonify({'error': str(e)}), 500
    finally:
        cur.close()
        conn.close()

@app.route('/api/signal', methods=['POST', 'OPTIONS'])
def update_signal():
    """
    Actualizar resultado de una señal

    Body:
        {
            "session_id": "uuid",
            "round_number": 5,
            "result": "banker" | "player" | "tie",
            "bet_amount": 10.0
        }

    Response:
        {
            "success": true,
            "is_win": true,
            "profit_loss": 10.0
        }
    """
    if request.method == 'OPTIONS':
        return '', 200

    data = request.json
    session_id = data.get('session_id')
    round_number = data.get('round_number')
    result = data.get('result')
    bet_amount = data.get('bet_amount', 10.0)

    conn = get_db_connection()
    cur = conn.cursor()

    try:
        cur.execute("""
            SELECT * FROM signals
            WHERE session_id = %s AND round_number = %s
        """, (session_id, round_number))

        signal = cur.fetchone()

        if not signal:
            return jsonify({'error': 'Signal not found'}), 404

        is_win = signal['prediction'] == result
        profit_loss = bet_amount if is_win else -bet_amount

        cur.execute("""
            UPDATE signals
            SET status = %s, result = %s, completed_at = %s, profit_loss = %s
            WHERE id = %s
        """, ('win' if is_win else 'loss', result, datetime.now(), profit_loss, signal['id']))

        cur.execute("""
            SELECT * FROM sessions WHERE id = %s
        """, (session_id,))

        session = cur.fetchone()

        if session:
            total_wins = session['total_wins'] + (1 if is_win else 0)
            total_losses = session['total_losses'] + (0 if is_win else 1)
            total_signals = session['total_signals'] + 1
            win_rate = (total_wins / total_signals) * 100 if total_signals > 0 else 0
            total_profit = session['total_profit'] + profit_loss
            profit_percentage = (total_profit / (total_signals * bet_amount)) * 100 if total_signals > 0 else 0

            cur.execute("""
                UPDATE sessions
                SET total_signals = %s, total_wins = %s, total_losses = %s,
                    win_rate = %s, total_profit = %s, profit_percentage = %s
                WHERE id = %s
            """, (total_signals, total_wins, total_losses, win_rate, total_profit, profit_percentage, session_id))

        conn.commit()

        return jsonify({
            'success': True,
            'is_win': is_win,
            'profit_loss': profit_loss
        }), 200

    except Exception as e:
        conn.rollback()
        return jsonify({'error': str(e)}), 500
    finally:
        cur.close()
        conn.close()

@app.route('/api/statistics', methods=['GET', 'OPTIONS'])
def get_statistics():
    """
    Obtener estadísticas de sesiones

    Query Params:
        user_id: string (opcional)

    Response:
        {
            "active_session": {...},
            "recent_signals": [...],
            "all_sessions": [...]
        }
    """
    if request.method == 'OPTIONS':
        return '', 200

    user_id = request.args.get('user_id', 'default_user')

    conn = get_db_connection()
    cur = conn.cursor()

    try:
        cur.execute("""
            SELECT * FROM sessions
            WHERE user_id = %s
            ORDER BY started_at DESC
        """, (user_id,))

        sessions = cur.fetchall()
        active_session = next((s for s in sessions if s['is_active']), None)

        recent_signals = []
        if active_session:
            cur.execute("""
                SELECT * FROM signals
                WHERE session_id = %s
                ORDER BY created_at DESC
                LIMIT 10
            """, (active_session['id'],))

            recent_signals = cur.fetchall()

        return jsonify({
            'active_session': dict(active_session) if active_session else None,
            'recent_signals': [dict(s) for s in recent_signals],
            'all_sessions': [dict(s) for s in sessions]
        }), 200

    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        cur.close()
        conn.close()

@app.route('/api/health', methods=['GET'])
def health_check():
    """Endpoint de verificación de salud"""
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.now().isoformat()
    }), 200

if __name__ == '__main__':
    print("""
    ╔═══════════════════════════════════════════════╗
    ║   API de Predicción de Baccarat - Iniciada   ║
    ╚═══════════════════════════════════════════════╝

    📊 Endpoints disponibles:
    ────────────────────────────────────────────────
    POST   /api/session      - Gestionar sesiones
    POST   /api/predict      - Obtener predicción
    POST   /api/signal       - Actualizar señal
    GET    /api/statistics   - Ver estadísticas
    GET    /api/health       - Estado del servidor

    🚀 Servidor corriendo en: http://localhost:5000
    """)

    app.run(debug=True, host='0.0.0.0', port=5000)
