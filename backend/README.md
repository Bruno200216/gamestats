## GAMESTATS Backend (Pocha)

Go + Gin + GORM + SQLite.

### Run

1. Install Go 1.22+
2. In a terminal:

```
cd backend
go mod tidy
go run ./cmd/server
```

Server will listen on http://localhost:8080

SQLite file will be created at `data/gamestats.db` (configurable with `DB_PATH`).

### MySQL (Docker) instead of SQLite

If you have a MySQL 8 container mapped as `3307:3306` (host:container), you can switch to MySQL by creating a `.env` file in `backend/` with:

```
DB_DIALECT=mysql
DB_HOST=127.0.0.1
DB_PORT=3307
DB_USER=root
DB_PASS=your_password
DB_NAME=gamestats
DB_PARAMS=charset=utf8mb4&parseTime=True&loc=Local
```

Then run the server as usual. The database `gamestats` will be auto-created if missing.

### API

- `GET /health`
- `GET /players`
- `POST /players` body: `{ "name": "Alice" }`
- `GET /games`
- `GET /games/:id`
- `POST /games`

Create game body example:

```json
{
  "player_ids": [1,2,3,4],
  "points": [[2,0,0,0,0,0],[0,2,0,0,0,0]],
  "final_position": [0,1,2,3]
}
```

Notes:
- `player_ids` must have 4–6 entries.
- `points` rows are rounds; each row will be normalized to 6 columns, padding with zeros.
- `final_position` is the finishing order by player index (0-based or 1-based accepted). Winner is derived from this.

### Ver la base de datos en DBeaver (MySQL contenedor)

1. Abrir DBeaver → New Connection → MySQL.
2. Parámetros:
   - Host: `127.0.0.1`
   - Port: `3307`
   - Database: `gamestats` (o el que definas en `DB_NAME`)
   - Username: `root`
   - Password: `your_password`
3. Test Connection → Finish.
4. En el árbol, expandir el esquema y ver tablas: `players`, `pocha_games`.



