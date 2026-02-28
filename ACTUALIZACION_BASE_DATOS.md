# 🗄️ Actualización de Base de Datos - Predicciones y Bazas

## ✅ Cambios Implementados

Se han añadido dos nuevas columnas a la tabla `pocha_games` para almacenar de forma persistente las **predicciones** (bazas pedidas) y las **bazas ganadas** en cada ronda.

---

## 📊 Estructura Actualizada

### Antes:
```go
type PochaGame struct {
    ID             uint
    NumPlayers     int
    PlayersCSV     string
    Points         JSONIntMatrix  // Solo puntos finales
    FinalPosCSV    string
    WinnerPlayerID *uint
    // ...
}
```

### Después:
```go
type PochaGame struct {
    ID             uint
    NumPlayers     int
    PlayersCSV     string
    Points         JSONIntMatrix  // Puntos finales calculados
    Predictions    JSONIntMatrix  // 🆕 Bazas pedidas por ronda
    Tricks         JSONIntMatrix  // 🆕 Bazas ganadas por ronda
    FinalPosCSV    string
    WinnerPlayerID *uint
    // ...
}
```

---

## 🔧 Migración Automática

La migración se realiza **automáticamente** gracias a GORM:

### ¿Qué hace GORM?
```sql
ALTER TABLE pocha_games ADD COLUMN predictions json;
ALTER TABLE pocha_games ADD COLUMN tricks json;
```

### ¿Cuándo se ejecuta?
- **Al iniciar el servidor** (go run main.go)
- GORM detecta las nuevas columnas y las crea si no existen
- Los datos existentes NO se pierden
- Las nuevas columnas empiezan con valores NULL/vacíos

---

## 📥 Formato de Datos

### Estructura JSON de cada campo:

```json
{
  "predictions": [
    [3, 2, 4, 1, 0, 0],  // Ronda 1: Predicciones de 4 jugadores
    [2, 3, 2, 4, 0, 0],  // Ronda 2
    [1, 5, 3, 2, 0, 0]   // Ronda 3
  ],
  "tricks": [
    [3, 2, 3, 1, 0, 0],  // Ronda 1: Bazas ganadas
    [2, 4, 2, 3, 0, 0],  // Ronda 2
    [1, 5, 4, 2, 0, 0]   // Ronda 3
  ],
  "points": [
    [11, 9, -1, 7, 0, 0],  // Ronda 1: Puntos calculados
    [9, -1, 9, -1, 0, 0],  // Ronda 2
    [7, 15, -1, 9, 0, 0]   // Ronda 3
  ]
}
```

**Nota:** Cada array tiene siempre 6 posiciones (máximo de jugadores). Las posiciones no usadas se llenan con 0.

---

## 🔄 Endpoints Actualizados

### POST /games (Crear juego)
**Request:**
```json
{
  "player_ids": [1, 2, 3, 4],
  "points": [[0, 0, 0, 0, 0, 0]],
  "predictions": [[0, 0, 0, 0, 0, 0]],  // 🆕
  "tricks": [[0, 0, 0, 0, 0, 0]],       // 🆕
  "final_position": []
}
```

**Response:**
```json
{
  "id": 1,
  "num_players": 4,
  "points": [[0, 0, 0, 0, 0, 0]],
  "predictions": [[0, 0, 0, 0, 0, 0]],  // 🆕
  "tricks": [[0, 0, 0, 0, 0, 0]],       // 🆕
  "player_ids": [1, 2, 3, 4],
  // ...
}
```

### PUT /games/:id (Actualizar juego)
**Request:**
```json
{
  "points": [[11, 9, -1, 7, 0, 0]],
  "predictions": [[3, 2, 4, 1, 0, 0]],  // 🆕
  "tricks": [[3, 2, 3, 1, 0, 0]],       // 🆕
  "final_position": []
}
```

### GET /games/:id (Obtener juego)
**Response incluye los nuevos campos:**
```json
{
  "id": 1,
  "predictions": [[3, 2, 4, 1, 0, 0]],  // 🆕
  "tricks": [[3, 2, 3, 1, 0, 0]],       // 🆕
  "points": [[11, 9, -1, 7, 0, 0]],
  // ...
}
```

---

## 🎨 Frontend Actualizado

### Pantalla PochaLive
- **Carga** predicciones y bazas desde el backend
- **Guarda** automáticamente cada 3 segundos
- **Sincroniza** los tres arrays (predictions, tricks, points)

### Flujo de datos:
```
1. Usuario ingresa predicción (🎯)
2. Usuario ingresa bazas ganadas (✅)
3. Frontend calcula puntos automáticamente (💰)
4. Al guardar, envía los 3 arrays al backend
5. Backend persiste en SQLite como JSON
```

---

## ✨ Ventajas de esta Implementación

### 1. **Persistencia completa**
- No se pierde información de predicciones ni bazas
- Puedes cerrar y reabrir la partida
- Historial completo de cada ronda

### 2. **Análisis posterior**
Con estos datos puedes calcular:
- % de acierto de predicciones por jugador
- Promedio de bazas por jugador
- Rondas con mayor/menor acierto
- Estrategias de predicción

### 3. **Compatibilidad hacia atrás**
- Juegos antiguos siguen funcionando
- Las columnas nuevas son opcionales (nullable)
- No se rompen partidas existentes

### 4. **Cálculo verificable**
- Los puntos se pueden recalcular desde predictions + tricks
- Detectar inconsistencias
- Auditoría de partidas

---

## 🧪 Verificación

### Paso 1: Verificar que las columnas existen
```bash
cd backend
go run test_migration.go
```

**Resultado esperado:**
```
✅ Migration completed successfully!
📋 New columns added:
   - predictions (JSON): Bazas pedidas por ronda
   - tricks (JSON): Bazas ganadas por ronda
```

### Paso 2: Verificar en DBeaver
1. Conecta a: `backend/cmd/server/data/gamestats.db`
2. Abre la tabla `pocha_games`
3. Deberías ver las columnas:
   - `predictions` (tipo: json)
   - `tricks` (tipo: json)

### Paso 3: Probar el frontend
1. Inicia el servidor: `cd backend/cmd/server && go run main.go`
2. Inicia el frontend: `cd frontend && npm run dev`
3. Crea un juego nuevo
4. Ingresa predicciones y bazas en la pantalla Live
5. Guarda y recarga la página
6. Las predicciones y bazas deberían estar guardadas ✅

---

## 📝 Resumen de Archivos Modificados

### Backend:
- ✅ `internal/models/models.go` - Añadidos campos Predictions y Tricks
- ✅ `internal/api/handlers.go` - Actualizado crear/actualizar juegos
- ✅ `cmd/server/main.go` - AutoMigrate funciona automáticamente

### Frontend:
- ✅ `src/ui/PochaLive.jsx` - Carga y guarda predictions/tricks
- ✅ `src/ui/NewPochaWizard.jsx` - Inicializa arrays vacíos

### Database:
- ✅ `gamestats.db` - Tabla `pocha_games` actualizada con 2 columnas nuevas

---

## 🚀 Para Empezar

**La migración ya está completa.** Solo necesitas:

1. **Reiniciar el servidor** (si estaba corriendo):
   ```bash
   cd backend/cmd/server
   go run main.go
   ```

2. **El frontend no necesita cambios** - ya está actualizado

3. **Crear un juego nuevo** y verás que ahora guarda:
   - 🎯 Predicciones
   - ✅ Bazas ganadas
   - 💰 Puntos (calculados automáticamente)

---

## 🔮 Próximas Mejoras Posibles

Con estos datos guardados, ahora puedes implementar:

- 📊 **Estadísticas avanzadas**: % de acierto en predicciones
- 🏆 **Rankings**: Mejor predictor, más bazas ganadas
- 📈 **Gráficos**: Predicción vs realidad por jugador
- 🎯 **Análisis**: Tendencias de predicción (conservador/agresivo)
- 📱 **Exportar**: CSV con todos los datos de la partida

---

**¡Base de datos actualizada con éxito!** 🎉

