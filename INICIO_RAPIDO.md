# 🚀 Inicio Rápido - GameStats

## Requisitos previos
- **Node.js** (v18 o superior) - para el frontend
- **Go** (v1.22 o superior) - para el backend
- **Git** (opcional)

---

## 📋 Inicio en 3 pasos

### 1️⃣ Backend (Go)

Abre una terminal en el proyecto y ejecuta:

```bash
cd backend/cmd/server
go run main.go
```

✅ **El servidor estará corriendo en http://localhost:8080**

Deberías ver:
```
[GIN-debug] Listening and serving HTTP on :8080
Server listening on :8080
```

**Alternativa (compilar primero):**
```bash
cd backend/cmd/server
go build -o server.exe
./server.exe
```

---

### 2️⃣ Frontend (React + Vite)

Abre **OTRA terminal** (deja el backend corriendo) y ejecuta:

```bash
cd frontend
npm install    # Solo la primera vez
npm run dev
```

✅ **El frontend estará en http://localhost:5173**

Verás algo como:
```
  VITE v5.4.2  ready in 500 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

---

### 3️⃣ Abrir la aplicación

Abre tu navegador en: **http://localhost:5173**

---

## 🔍 Verificación rápida

### Backend funcionando:
```bash
curl http://localhost:8080/health
# Debería devolver: {"ok":true}
```

### Ver jugadores:
```bash
curl http://localhost:8080/players
# Debería devolver un array JSON con los jugadores
```

---

## 📂 Ubicación de la base de datos

La base de datos SQLite se encuentra en:
```
backend/cmd/server/data/gamestats.db
```

Para conectarte con **DBeaver**, lee: [`backend/DBEAVER_SQLITE_CONFIG.md`](backend/DBEAVER_SQLITE_CONFIG.md)

---

## ⚙️ Configuración avanzada

### Variables de entorno (opcional)

Crea un archivo `.env` en `backend/cmd/server/` para personalizar:

```env
# Ubicación de la base de datos
DB_PATH=./data/gamestats.db

# Para usar MySQL en lugar de SQLite:
# DB_DIALECT=mysql
# DB_HOST=127.0.0.1
# DB_PORT=3306
# DB_USER=root
# DB_PASS=yourpassword
# DB_NAME=gamestats
```

---

## 🐛 Solución de problemas comunes

### ❌ "Los jugadores no aparecen en el frontend"

1. Verifica que el backend esté corriendo en el puerto 8080
2. Comprueba que el endpoint funcione: `curl http://localhost:8080/players`
3. Abre la consola del navegador (F12) y busca errores de red

### ❌ "Error de CORS"

El backend ya tiene CORS configurado para desarrollo. Si persiste:
- Verifica que el backend esté en `localhost:8080`
- Verifica que el frontend esté en `localhost:5173`

### ❌ "Puerto 8080 ya está en uso"

Mata el proceso anterior:
```bash
# En PowerShell
Get-Process -Name server -ErrorAction SilentlyContinue | Stop-Process -Force

# O busca y mata el proceso manualmente
netstat -ano | findstr :8080
taskkill /PID <número_del_proceso> /F
```

### ❌ "Puerto 5173 ya está en uso"

En el frontend, Vite usará automáticamente el siguiente puerto disponible (5174, 5175, etc.)

---

## 📊 Scripts útiles

### Verificar estado de las bases de datos:
```bash
cd backend
go run cmd/check_db/main.go
```

### Limpiar build del frontend:
```bash
cd frontend
rm -rf dist
npm run build
```

---

## 🎮 Flujo de trabajo típico

1. **Inicia el backend** → deja la terminal abierta
2. **Inicia el frontend** → deja la terminal abierta
3. **Desarrolla** → los cambios en React se recargan automáticamente
4. **Para cambios en Go** → detén el backend (Ctrl+C) y reinicia

---

## 📚 Estructura del proyecto

```
GAMESTATS/
├── backend/
│   ├── cmd/
│   │   ├── server/           ← Ejecuta desde aquí
│   │   │   ├── main.go
│   │   │   └── data/
│   │   │       └── gamestats.db  ← Base de datos SQLite
│   │   └── check_db/         ← Utilidad para verificar BD
│   ├── internal/
│   │   ├── api/              ← Endpoints HTTP
│   │   ├── db/               ← Configuración de base de datos
│   │   ├── models/           ← Modelos GORM
│   │   └── services/         ← Lógica de negocio
│   ├── go.mod
│   └── go.sum
├── frontend/
│   ├── src/
│   │   ├── ui/               ← Componentes React
│   │   ├── styles/
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
└── README.md
```

---

## 🎯 Próximos pasos

- Lee las reglas del juego La Pocha en el README principal
- Explora los componentes en `frontend/src/ui/`
- Revisa los endpoints en `backend/internal/api/handlers.go`
- Conecta DBeaver para explorar la base de datos

---

**¿Problemas?** Abre un issue o consulta la documentación en los archivos README de cada carpeta.

