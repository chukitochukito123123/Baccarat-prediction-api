# Documentación de la API de Predicción de Baccarat

## Descripción General

Esta API proporciona predicciones en tiempo real para el juego de mesa Baccarat, utilizando análisis de patrones históricos y gestión de estrategia Martingala.

## Instalación y Configuración

### Requisitos Python

```bash
pip install flask flask-cors psycopg2-binary python-dotenv
```

### Configuración de Variables de Entorno

Crear un archivo `.env` con:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/baccarat
```

### Ejecutar el Servidor

```bash
python baccarat_api.py
```

El servidor se iniciará en `http://localhost:5000`

---

## Endpoints de la API

### 1. Gestionar Sesiones

**Endpoint:** `POST /api/session`

**Descripción:** Crear, pausar, reanudar o finalizar sesiones de juego.

**Body:**
```json
{
  "action": "start",
  "user_id": "usuario123"
}
```

**Acciones disponibles:**
- `start` - Iniciar nueva sesión
- `pause` - Pausar sesión activa
- `resume` - Reanudar sesión pausada
- `end` - Finalizar sesión

**Respuesta:**
```json
{
  "session": {
    "id": "uuid-de-sesion",
    "user_id": "usuario123",
    "started_at": "2024-01-15T10:30:00Z",
    "is_active": true,
    "total_signals": 0,
    "total_wins": 0,
    "total_losses": 0,
    "win_rate": 0,
    "total_profit": 0,
    "profit_percentage": 0
  }
}
```

**Ejemplo con cURL:**
```bash
curl -X POST http://localhost:5000/api/session \
  -H "Content-Type: application/json" \
  -d '{"action": "start", "user_id": "usuario123"}'
```

---

### 2. Obtener Predicción

**Endpoint:** `POST /api/predict`

**Descripción:** Obtiene una predicción para la siguiente jugada basada en el historial.

**Body:**
```json
{
  "history": ["banker", "player", "banker", "banker"],
  "martingale_level": 1,
  "session_id": "uuid-de-sesion"
}
```

**Parámetros:**
- `history` (array): Historial de resultados anteriores
- `martingale_level` (integer): Nivel actual de Martingala (default: 1)
- `session_id` (string): ID de la sesión activa

**Respuesta:**
```json
{
  "prediction": "player",
  "confidence": 0.87,
  "martingale_level": 1,
  "round_number": 5,
  "signal": {
    "id": "uuid-señal",
    "session_id": "uuid-sesion",
    "round_number": 5,
    "prediction": "player",
    "confidence": 0.87,
    "martingale_level": 1,
    "status": "pending",
    "created_at": "2024-01-15T10:35:00Z"
  }
}
```

**Valores posibles de predicción:**
- `banker` - Apuesta a la banca
- `player` - Apuesta al jugador
- `tie` - Apuesta a empate

**Ejemplo con cURL:**
```bash
curl -X POST http://localhost:5000/api/predict \
  -H "Content-Type: application/json" \
  -d '{
    "history": ["banker", "player", "banker"],
    "martingale_level": 1,
    "session_id": "tu-session-id"
  }'
```

**Ejemplo con Python:**
```python
import requests

url = "http://localhost:5000/api/predict"
data = {
    "history": ["banker", "player", "banker"],
    "martingale_level": 1,
    "session_id": "tu-session-id"
}

response = requests.post(url, json=data)
prediction = response.json()
print(f"Predicción: {prediction['prediction']}")
print(f"Confianza: {prediction['confidence']:.2%}")
```

---

### 3. Actualizar Señal con Resultado

**Endpoint:** `POST /api/signal`

**Descripción:** Actualiza una señal con el resultado real de la jugada.

**Body:**
```json
{
  "session_id": "uuid-de-sesion",
  "round_number": 5,
  "result": "player",
  "bet_amount": 10.0
}
```

**Parámetros:**
- `session_id` (string): ID de la sesión
- `round_number` (integer): Número de ronda
- `result` (string): Resultado real ("banker", "player", o "tie")
- `bet_amount` (float): Cantidad apostada

**Respuesta:**
```json
{
  "success": true,
  "is_win": true,
  "profit_loss": 10.0
}
```

**Ejemplo con cURL:**
```bash
curl -X POST http://localhost:5000/api/signal \
  -H "Content-Type: application/json" \
  -d '{
    "session_id": "tu-session-id",
    "round_number": 5,
    "result": "player",
    "bet_amount": 10.0
  }'
```

---

### 4. Obtener Estadísticas

**Endpoint:** `GET /api/statistics`

**Descripción:** Obtiene estadísticas de todas las sesiones del usuario.

**Query Parameters:**
- `user_id` (string): ID del usuario (opcional, default: "default_user")

**Respuesta:**
```json
{
  "active_session": {
    "id": "uuid",
    "total_signals": 15,
    "total_wins": 12,
    "total_losses": 3,
    "win_rate": 80.0,
    "total_profit": 90.0,
    "profit_percentage": 60.0
  },
  "recent_signals": [
    {
      "id": "uuid",
      "round_number": 15,
      "prediction": "banker",
      "result": "banker",
      "status": "win",
      "profit_loss": 10.0
    }
  ],
  "all_sessions": [...]
}
```

**Ejemplo con cURL:**
```bash
curl -X GET "http://localhost:5000/api/statistics?user_id=usuario123"
```

**Ejemplo con Python:**
```python
import requests

response = requests.get("http://localhost:5000/api/statistics",
                       params={"user_id": "usuario123"})
stats = response.json()

if stats['active_session']:
    session = stats['active_session']
    print(f"Tasa de Acierto: {session['win_rate']:.2f}%")
    print(f"Ganancias Totales: ${session['total_profit']:.2f}")
```

---

### 5. Verificación de Salud

**Endpoint:** `GET /api/health`

**Descripción:** Verifica que el servidor esté funcionando.

**Respuesta:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

---

## Flujo de Trabajo Completo

### 1. Iniciar Sesión
```python
import requests

BASE_URL = "http://localhost:5000"

# Iniciar sesión
response = requests.post(f"{BASE_URL}/api/session", json={
    "action": "start",
    "user_id": "mi_usuario"
})
session = response.json()['session']
session_id = session['id']
print(f"Sesión iniciada: {session_id}")
```

### 2. Jugar Rondas
```python
history = []

for round_num in range(1, 11):  # 10 rondas
    # Obtener predicción
    response = requests.post(f"{BASE_URL}/api/predict", json={
        "history": history,
        "martingale_level": 1,
        "session_id": session_id
    })

    prediction_data = response.json()
    print(f"\nRonda {round_num}:")
    print(f"  Predicción: {prediction_data['prediction']}")
    print(f"  Confianza: {prediction_data['confidence']:.2%}")

    # Simular resultado (en producción, esto vendría del casino)
    import random
    actual_result = random.choice(['banker', 'player'])
    history.append(actual_result)

    # Actualizar señal con resultado
    response = requests.post(f"{BASE_URL}/api/signal", json={
        "session_id": session_id,
        "round_number": round_num,
        "result": actual_result,
        "bet_amount": 10.0
    })

    result_data = response.json()
    print(f"  Resultado: {actual_result}")
    print(f"  {'¡GANASTE!' if result_data['is_win'] else 'Perdiste'}")
    print(f"  P/L: ${result_data['profit_loss']}")
```

### 3. Ver Estadísticas
```python
response = requests.get(f"{BASE_URL}/api/statistics",
                       params={"user_id": "mi_usuario"})
stats = response.json()

session = stats['active_session']
print(f"\n{'='*50}")
print(f"ESTADÍSTICAS FINALES")
print(f"{'='*50}")
print(f"Señales Tomadas: {session['total_signals']}")
print(f"Victorias: {session['total_wins']}")
print(f"Derrotas: {session['total_losses']}")
print(f"Tasa de Acierto: {session['win_rate']:.2f}%")
print(f"Ganancia Total: ${session['total_profit']:.2f}")
print(f"ROI: {session['profit_percentage']:.2f}%")
```

### 4. Finalizar Sesión
```python
response = requests.post(f"{BASE_URL}/api/session", json={
    "action": "end",
    "user_id": "mi_usuario"
})
print("\nSesión finalizada")
```

---

## Códigos de Estado HTTP

- `200 OK` - Solicitud exitosa
- `201 Created` - Sesión creada exitosamente
- `400 Bad Request` - Parámetros inválidos
- `404 Not Found` - Recurso no encontrado
- `500 Internal Server Error` - Error del servidor

---

## Algoritmo de Predicción

El sistema analiza los últimos 6 resultados y utiliza las siguientes estrategias:

1. **Tendencia Inversa**: Si un resultado se repite más de 2 veces consecutivas, predice el opuesto
2. **Equilibrio**: Favorece el resultado que ha aparecido menos recientemente
3. **Racha**: Detecta rachas de 3+ resultados iguales y predice cambio
4. **Confianza Variable**: La confianza aumenta según la fortaleza del patrón detectado

---

## Sistema Martingala

La API soporta la estrategia de apuestas Martingala:

- **Nivel 1**: Apuesta base ($10)
- **Nivel 2**: Doble de la apuesta anterior ($20)
- **Nivel 3**: Doble de la apuesta anterior ($40)
- Y así sucesivamente...

Cuando se gana, el nivel vuelve a 1.

---

## Seguridad y Mejores Prácticas

1. **No exponer en producción sin autenticación**
2. **Usar HTTPS en producción**
3. **Implementar rate limiting**
4. **Validar todos los inputs**
5. **Usar variables de entorno para configuración sensible**

---

## Soporte

Para problemas o preguntas sobre la API, revisar los logs del servidor o implementar logging adicional según necesidad.
