# Conectar DBeaver a la base de datos SQLite

## Problema actual
El error "Public Key Retrieval is not allowed" indica que estás intentando conectarte como si fuera MySQL, pero la aplicación usa **SQLite** por defecto.

## Cómo conectar DBeaver a SQLite

### Opción 1: Nueva Conexión SQLite (Recomendado)

1. En DBeaver, haz clic en **"Nueva Conexión"** (ícono de enchufe con +)
2. Busca y selecciona **"SQLite"**
3. Haz clic en **"Siguiente"**
4. En "Path", ingresa la ruta completa a la base de datos:
   ```
   C:\Users\User\OneDrive\Documentos\GAMESTATS\backend\cmd\server\data\gamestats.db
   ```
5. Haz clic en **"Test Connection"** (DBeaver descargará el driver si es necesario)
6. Haz clic en **"Finish"**

### Opción 2: Desde el explorador de archivos

1. Abre el explorador de Windows
2. Navega a: `C:\Users\User\OneDrive\Documentos\GAMESTATS\backend\cmd\server\data\`
3. Arrastra el archivo `gamestats.db` directamente a DBeaver

## Ubicación de las bases de datos

Hay dos ubicaciones de base de datos en el proyecto:

- **`backend/cmd/server/data/gamestats.db`** ← Esta es la que usa el servidor cuando ejecutas desde `backend/cmd/server/`
- **`backend/data/gamestats.db`** ← Ubicación alternativa (no se usa si ejecutas desde cmd/server/)

## Verificar que estás conectado a la correcta

Una vez conectado, ejecuta:
```sql
SELECT * FROM players;
```

Deberías ver el jugador "Virumin" y cualquier otro jugador que hayas creado.

## Tablas en la base de datos

- `players` - Jugadores registrados
- `pocha_games` - Partidas de La Pocha
- `lobbies` - Salas de juego

## Nota sobre MySQL

Si en el futuro quieres usar MySQL en lugar de SQLite:

1. Crea un archivo `.env` en `backend/cmd/server/` con:
   ```
   DB_DIALECT=mysql
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=root
   DB_PASS=tupassword
   DB_NAME=gamestats
   ```

2. Asegúrate de tener MySQL corriendo (por ejemplo, en Docker)
3. Reinicia el servidor

