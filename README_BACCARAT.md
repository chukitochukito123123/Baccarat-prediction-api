# 🎰 Sistema de Predicción de Baccarat

Sistema completo de predicción para el juego de mesa Baccarat con interfaz web moderna y API REST completa en Python.

## 📋 Características

- ✅ **Predicciones en tiempo real** basadas en análisis de patrones
- ✅ **Gestión de Martingala** automática
- ✅ **Estadísticas detalladas** de victorias, derrotas y rentabilidad
- ✅ **Interfaz web moderna** con diseño profesional
- ✅ **API REST completa** en Python/Flask
- ✅ **Base de datos Supabase** con seguridad RLS
- ✅ **Sistema de sesiones** para seguimiento de jugadas

## 🎯 Componentes del Sistema

### 1. Frontend Web (React + TypeScript)
- Interfaz moderna inspirada en el diseño original
- Estadísticas en tiempo real
- Visualización de historial de jugadas
- Gestión de sesiones
- Indicadores de profit y ROI

### 2. API Python (Flask)
- Endpoints REST completos
- Análisis de patrones de Baccarat
- Gestión de sesiones y señales
- Cálculo automático de estadísticas
- Sistema de Martingala integrado

### 3. Base de Datos (Supabase/PostgreSQL)
- Tablas: sessions, signals, game_history, statistics
- Row Level Security (RLS) activado
- Políticas de seguridad implementadas

## 🚀 Instalación Rápida

### Paso 1: Instalar Dependencias Python

```bash
pip install -r requirements.txt
```

### Paso 2: Configurar Base de Datos

El sistema usa Supabase (ya configurado). Las migraciones se aplicaron automáticamente.

### Paso 3: Configurar Variables de Entorno

Edita el archivo `.env` con tus credenciales de Supabase:

```env
VITE_SUPABASE_URL=tu_url_de_supabase
VITE_SUPABASE_ANON_KEY=tu_anon_key_de_supabase
DATABASE_URL=postgresql://user:password@host:port/database
```

### Paso 4: Ejecutar la API Python

```bash
python baccarat_api.py
```

El servidor iniciará en `http://localhost:5000`

### Paso 5: Ejecutar el Frontend

```bash
npm install
npm run dev
```

El frontend iniciará en `http://localhost:5173`

## 📚 Uso de la API

### Ejemplo Básico

```python
import requests

BASE_URL = "http://localhost:5000"

# 1. Iniciar sesión
response = requests.post(f"{BASE_URL}/api/session", json={
    "action": "start",
    "user_id": "mi_usuario"
})
session_id = response.json()['session']['id']

# 2. Obtener predicción
response = requests.post(f"{BASE_URL}/api/predict", json={
    "history": ["banker", "player"],
    "martingale_level": 1,
    "session_id": session_id
})
prediction = response.json()
print(f"Predicción: {prediction['prediction']}")
print(f"Confianza: {prediction['confidence']:.2%}")

# 3. Enviar resultado
response = requests.post(f"{BASE_URL}/api/signal", json={
    "session_id": session_id,
    "round_number": 1,
    "result": "banker",
    "bet_amount": 10.0
})
outcome = response.json()
print(f"Ganaste: {outcome['is_win']}")
```

### Script de Demo

Ejecuta el script de ejemplo completo:

```bash
python example_usage.py
```

Este script demuestra:
- Inicio de sesión
- 15 rondas de juego
- Estadísticas finales
- Cierre de sesión

## 🔌 Endpoints de la API

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/session` | Gestionar sesiones (start/pause/end) |
| POST | `/api/predict` | Obtener predicción |
| POST | `/api/signal` | Actualizar resultado |
| GET | `/api/statistics` | Ver estadísticas |
| GET | `/api/health` | Estado del servidor |

Consulta `API_DOCUMENTATION.md` para detalles completos.

## 📊 Estructura de Datos

### Predicción
```json
{
  "prediction": "banker",
  "confidence": 0.87,
  "martingale_level": 1,
  "round_number": 5
}
```

### Sesión
```json
{
  "id": "uuid",
  "total_signals": 15,
  "total_wins": 12,
  "total_losses": 3,
  "win_rate": 80.0,
  "total_profit": 90.0,
  "profit_percentage": 60.0
}
```

## 🧠 Algoritmo de Predicción

El sistema analiza:

1. **Últimas 6 jugadas** del historial
2. **Tendencias** de banker vs player
3. **Rachas** de resultados iguales
4. **Patrones de inversión** (después de rachas largas)

Formula de confianza:
- Patrón fuerte: 70-95%
- Patrón moderado: 55-70%
- Sin patrón: 50%

## 💰 Sistema Martingala

| Nivel | Apuesta | Total Invertido |
|-------|---------|-----------------|
| 1 | $10 | $10 |
| 2 | $20 | $30 |
| 3 | $40 | $70 |
| 4 | $80 | $150 |
| 5 | $160 | $310 |

Al ganar, el nivel vuelve a 1.

## 📁 Archivos Importantes

```
.
├── baccarat_api.py              # API Python completa
├── example_usage.py             # Script de ejemplo
├── requirements.txt             # Dependencias Python
├── API_DOCUMENTATION.md         # Documentación de API
├── README_BACCARAT.md          # Este archivo
├── .env                        # Variables de entorno
├── src/
│   ├── App.tsx                 # Aplicación principal
│   ├── components/
│   │   ├── Statistics.tsx      # Componente de estadísticas
│   │   └── BaccaratGame.tsx    # Componente del juego
│   └── lib/
│       └── supabase.ts         # Cliente de Supabase
└── supabase/
    └── functions/
        └── baccarat-api/       # Edge Function desplegada
            └── index.ts
```

## 🔐 Seguridad

⚠️ **IMPORTANTE para Producción:**

1. ✅ Implementar autenticación JWT
2. ✅ Usar HTTPS obligatoriamente
3. ✅ Implementar rate limiting
4. ✅ Validar todos los inputs
5. ✅ No exponer credenciales en código
6. ✅ Usar variables de entorno
7. ✅ Implementar logging y monitoreo

## 🎨 Interfaz Web

La interfaz incluye:

- **Panel de Estadísticas**: Muestra victorias, derrotas, índice de acierto
- **Profit Total**: Ganancias del día en USDT
- **Visualización de Ronda**: Número de ronda y tiempo transcurrido
- **Historial Visual**: Círculos azules (banker) y rojos (player)
- **Nivel Martingala**: Indicador visual del nivel actual
- **Resultado de Señal**: Pantalla de victoria/derrota

## 🛠️ Personalización

### Modificar el Algoritmo

Edita la función `analyze_baccarat_pattern()` en `baccarat_api.py`:

```python
def analyze_baccarat_pattern(history: List[str]) -> Dict[str, any]:
    # Tu lógica personalizada aquí
    pass
```

### Cambiar Límites de Martingala

```python
# En baccarat_api.py
MAX_MARTINGALE_LEVEL = 5  # Añadir límite
```

### Ajustar Confianza

```python
# Aumentar confianza mínima
confidence = 0.70 + random.random() * 0.15  # 70-85%
```

## 📞 Integración con Casino Real

Para conectar con un casino real:

1. Reemplaza `simulate_casino_result()` con llamada a API del casino
2. Implementa webhook para recibir resultados automáticamente
3. Usa WebSockets para actualizaciones en tiempo real
4. Sincroniza con el sistema de apuestas del casino

## 🐛 Solución de Problemas

### Error: No se puede conectar a la base de datos
```bash
# Verifica la conexión
psql $DATABASE_URL
```

### Error: CORS en producción
```python
# En baccarat_api.py, ajusta CORS:
CORS(app, origins=["https://tu-dominio.com"])
```

### Error: El servidor no inicia
```bash
# Verifica dependencias
pip install -r requirements.txt

# Verifica puerto
lsof -i :5000
```

## 📈 Próximos Pasos

1. ✨ Implementar WebSockets para tiempo real
2. ✨ Añadir machine learning para mejorar predicciones
3. ✨ Dashboard de administración
4. ✨ Sistema de notificaciones
5. ✨ Soporte multi-usuario
6. ✨ Integración con múltiples mesas

## 📄 Licencia

Este es un proyecto educativo y de demostración.

⚠️ **Advertencia**: El juego puede ser adictivo. Juega responsablemente.

---

## 🤝 Soporte

Para más información, consulta:
- `API_DOCUMENTATION.md` - Documentación completa de la API
- `example_usage.py` - Ejemplos de uso
- Logs del servidor para debugging

---

**¡Buena suerte en tus predicciones!** 🎰🍀
