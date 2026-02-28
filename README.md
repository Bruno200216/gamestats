## GAMESTATS – Pocha

Aplicación para registrar partidas de La Pocha y generar estadísticas.

### Reglas (resumen)
- Jugadores: 4, 5 o 6.
- Baraja: española de 40; con 6 jugadores se usan 48.
- Rondas: suben 1→máximo (todas), se reparten tantas rondas completas como jugadores al máximo, y luego bajan hasta 1.
- Puntuación:
  - Aciertas tu predicción → 5 puntos + 2 por cada baza realizada.
  - Fallas → −1 por cada diferencia entre lo predicho y lo hecho.

### Estructura de datos
- `players`: `id`, `name`, `total_games`, `win_rate_pct`.
- `pocha_games`: `id`, `num_players`, `players_csv`, `points` (JSON con matriz [rondas][6]), `final_pos_csv`, `winner_player_id`.

### Desarrollo
- Backend: Go + Gin + GORM (SQLite o MySQL).
- Frontend: React + Vite.

Ver `backend/README.md` y `frontend/README.md` para instrucciones de ejecución.


