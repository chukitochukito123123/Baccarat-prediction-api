"""
Script de Ejemplo - API de Predicción de Baccarat
=================================================

Este script demuestra cómo usar la API para:
1. Iniciar una sesión de juego
2. Obtener predicciones
3. Registrar resultados
4. Ver estadísticas
5. Finalizar sesión

Ejecutar:
--------
python example_usage.py
"""

import requests
import random
import time
from typing import List

BASE_URL = "http://localhost:5000"
USER_ID = "demo_user_001"

class BaccaratAPIClient:
    """Cliente para interactuar con la API de Baccarat"""

    def __init__(self, base_url: str, user_id: str):
        self.base_url = base_url
        self.user_id = user_id
        self.session_id = None
        self.history = []
        self.martingale_level = 1

    def start_session(self):
        """Iniciar nueva sesión"""
        response = requests.post(
            f"{self.base_url}/api/session",
            json={"action": "start", "user_id": self.user_id}
        )
        data = response.json()
        self.session_id = data['session']['id']
        print(f"✓ Sesión iniciada: {self.session_id}")
        return data['session']

    def get_prediction(self):
        """Obtener predicción para siguiente jugada"""
        if not self.session_id:
            raise Exception("No hay sesión activa")

        response = requests.post(
            f"{self.base_url}/api/predict",
            json={
                "history": self.history,
                "martingale_level": self.martingale_level,
                "session_id": self.session_id
            }
        )
        return response.json()

    def submit_result(self, round_number: int, result: str, bet_amount: float):
        """Enviar resultado de una jugada"""
        response = requests.post(
            f"{self.base_url}/api/signal",
            json={
                "session_id": self.session_id,
                "round_number": round_number,
                "result": result,
                "bet_amount": bet_amount
            }
        )
        data = response.json()

        if data['is_win']:
            self.martingale_level = 1
        else:
            self.martingale_level += 1

        self.history.append(result)
        return data

    def get_statistics(self):
        """Obtener estadísticas"""
        response = requests.get(
            f"{self.base_url}/api/statistics",
            params={"user_id": self.user_id}
        )
        return response.json()

    def end_session(self):
        """Finalizar sesión"""
        response = requests.post(
            f"{self.base_url}/api/session",
            json={"action": "end", "user_id": self.user_id}
        )
        print("✓ Sesión finalizada")
        return response.json()

def print_header(text: str):
    """Imprimir encabezado formateado"""
    print(f"\n{'='*60}")
    print(f"  {text}")
    print(f"{'='*60}")

def print_round_info(round_num: int, prediction: dict, result: str, outcome: dict):
    """Imprimir información de la ronda"""
    print(f"\n📊 RONDA {round_num}")
    print(f"   ├─ Predicción: {prediction['prediction'].upper()}")
    print(f"   ├─ Confianza: {prediction['confidence']:.1%}")
    print(f"   ├─ Martingala: Nivel {prediction['martingale_level']}")
    print(f"   ├─ Resultado Real: {result.upper()}")

    if outcome['is_win']:
        print(f"   └─ ✅ ¡VICTORIA! Ganancia: ${outcome['profit_loss']:.2f}")
    else:
        print(f"   └─ ❌ Derrota. Pérdida: ${outcome['profit_loss']:.2f}")

def simulate_casino_result(prediction: str) -> str:
    """
    Simular resultado del casino.
    En producción, esto vendría de la API del casino real.

    Esta simulación da 70% de probabilidad de acertar la predicción
    para demostrar el sistema funcionando.
    """
    if random.random() < 0.7:
        return prediction
    else:
        options = ['banker', 'player']
        options.remove(prediction)
        return random.choice(options)

def main():
    """Función principal"""
    print_header("🎰 DEMO - API de Predicción de Baccarat")

    client = BaccaratAPIClient(BASE_URL, USER_ID)

    try:
        print("\n🔄 Verificando conexión con el servidor...")
        response = requests.get(f"{BASE_URL}/api/health")
        if response.status_code == 200:
            print("✓ Servidor conectado")
        else:
            print("❌ Error de conexión con el servidor")
            return

        print("\n🚀 Iniciando sesión...")
        client.start_session()

        print_header("JUGANDO 15 RONDAS")

        for round_num in range(1, 16):
            prediction_data = client.get_prediction()

            actual_result = simulate_casino_result(prediction_data['prediction'])

            bet_amount = 10 * (2 ** (client.martingale_level - 1))

            outcome = client.submit_result(
                round_number=round_num,
                result=actual_result,
                bet_amount=bet_amount
            )

            print_round_info(round_num, prediction_data, actual_result, outcome)

            time.sleep(0.5)

        print_header("ESTADÍSTICAS FINALES")

        stats = client.get_statistics()
        session = stats['active_session']

        if session:
            print(f"\n📈 Resumen de la Sesión:")
            print(f"   ├─ Señales Tomadas: {session['total_signals']}")
            print(f"   ├─ Victorias: {session['total_wins']} ✅")
            print(f"   ├─ Derrotas: {session['total_losses']} ❌")
            print(f"   ├─ Tasa de Acierto: {session['win_rate']:.2f}%")
            print(f"   ├─ Ganancia Total: ${session['total_profit']:.2f}")
            print(f"   └─ ROI: {session['profit_percentage']:.2f}%")

            print(f"\n📊 Historial de Resultados:")
            history_display = " → ".join([
                f"{'🔵' if r == 'banker' else '🔴'} {r.upper()}"
                for r in client.history
            ])
            print(f"   {history_display}")

            if session['win_rate'] >= 60:
                print(f"\n🎉 ¡Excelente sesión! Tasa de acierto superior al 60%")
            elif session['total_profit'] > 0:
                print(f"\n✨ ¡Sesión positiva! Ganancia neta obtenida")
            else:
                print(f"\n💡 Sesión de aprendizaje. Ajusta tu estrategia.")

        print(f"\n🏁 Finalizando sesión...")
        client.end_session()

        print_header("DEMO COMPLETADA")
        print("\n✅ La demostración ha finalizado exitosamente")
        print("\n💡 Próximos pasos:")
        print("   1. Revisa API_DOCUMENTATION.md para más detalles")
        print("   2. Integra la API con tu sistema de casino")
        print("   3. Ajusta el algoritmo de predicción según necesites")
        print("   4. Implementa autenticación y seguridad para producción")

    except requests.exceptions.ConnectionError:
        print("\n❌ ERROR: No se puede conectar al servidor")
        print("   Asegúrate de que el servidor esté corriendo:")
        print("   python baccarat_api.py")
    except Exception as e:
        print(f"\n❌ ERROR: {str(e)}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    main()
