# Desplegar GAMESTATS en Railway — Paso a paso

Objetivo: tener la app online hoy, sin arquitectura avanzada.

---

## 1. Subir el repo a GitHub

### 1.1 Si aún no tienes repositorio en GitHub

1. Entra en [github.com](https://github.com) e inicia sesión.
2. Clic en **+** (arriba derecha) → **New repository**.
3. Nombre: por ejemplo `gamestats`.
4. **No** marques "Add a README" (ya tienes código).
5. Clic en **Create repository**.

### 1.2 Subir tu código desde tu PC

Abre **PowerShell** o **Terminal** en la carpeta del proyecto (donde están `backend` y `frontend`):

```powershell
cd "c:\Users\User\OneDrive\Documentos\GAMESTATS"
```

Si **todavía no** has inicializado git:

```powershell
git init
git add .
git commit -m "Initial commit - GAMESTATS"
```

Conecta tu repo de GitHub (sustituye `TU_USUARIO` y `gamestats` por tu usuario y nombre del repo):

```powershell
git remote add origin https://github.com/TU_USUARIO/gamestats.git
git branch -M main
git push -u origin main
```

Si te pide usuario/contraseña: en GitHub usa un **Personal Access Token** como contraseña (Settings → Developer settings → Personal access tokens).

---

## 2. Crear el proyecto en Railway

1. Entra en [railway.app](https://railway.app).
2. **Login** con GitHub (autoriza Railway).
3. **New Project**.
4. Elige **Deploy from GitHub repo**.
5. Selecciona el repositorio **gamestats** (o el nombre que hayas usado).
6. Railway creará un primer servicio. Lo usaremos para el **backend**; el frontend lo añadiremos después.

---

## 3. Configurar el backend

1. En el proyecto, clic en el **servicio** que se ha creado (el único por ahora).
2. Ve a **Settings** (o la pestaña de configuración).
3. Configura:

   | Campo | Valor |
   |------|--------|
   | **Root Directory** | `backend` |
   | **Build Command** | `go build -o server ./cmd/server` |
   | **Start Command** | `./server` |

4. **Variables** (Variables o Environment):
   - Clic en **Variables** / **+ New Variable**.
   - Añade:
     - `DB_DIALECT` = `sqlite`
     - `DB_PATH` = `data/gamestats.db`  
     (En Railway el disco es efímero por defecto; la BD se pierde al redesplegar. Para persistencia más adelante puedes usar un Volume; por ahora sirve para probar.)

5. **Generate Domain**: en la pestaña **Settings** busca **Networking** o **Generate Domain** y genera un dominio público. Te dará una URL tipo `https://gamestats-production-xxxx.up.railway.app`. **Cópiala** (la necesitas para el frontend).

6. Espera a que el **deploy termine** (icono verde). Si falla, revisa los **Logs**.

---

## 4. Configurar el frontend

1. En el **mismo proyecto** Railway, clic en **+ New**.
2. Elige **GitHub Repo** y selecciona **el mismo repositorio** (gamestats).
3. Se crea un segundo servicio. Clic en él.
4. En **Settings**:

   | Campo | Valor |
   |------|--------|
   | **Root Directory** | `frontend` |
   | **Build Command** | `npm ci && npm run build` |
   | **Output Directory** | `dist` |

5. **Variables**:
   - **+ New Variable**
   - Nombre: `VITE_API_URL`
   - Valor: la URL del **backend** que copiaste antes, **sin** barra final.  
     Ejemplo: `https://gamestats-production-xxxx.up.railway.app`

6. **Generate Domain** para este servicio (frontend). Te dará otra URL (para la web que abrirán los usuarios).

7. Guarda y espera el **deploy**.

---

## 5. Conectar ambos

- El frontend ya está conectado al backend porque en el **build** del frontend usaste `VITE_API_URL` con la URL del backend.
- Si más tarde **cambias el dominio del backend** (o lo regeneras), tendrás que:
  1. Actualizar la variable `VITE_API_URL` en el servicio **frontend** con la nueva URL del backend.
  2. Hacer **Redeploy** del frontend (en el servicio frontend: **Deploy** → **Redeploy** o push a GitHub).

No hace falta tocar CORS: el backend ya envía `Access-Control-Allow-Origin: *`.

---

## 6. Comprobar que funciona

1. **Backend:** Abre en el navegador la URL del backend + `/health`.  
   Ejemplo: `https://gamestats-production-xxxx.up.railway.app/health`  
   Debe responder algo como: `{"ok":true}`

2. **Frontend:** Abre la URL del **frontend** (la del segundo servicio).  
   Deberías ver la app GAMESTATS. Prueba:
   - Ver jugadores, partidas o lobbies (todo eso llama al backend).
   - Si ves datos o puedes crear algo, backend y frontend están bien conectados.

3. **Si el frontend da error de red o no carga datos:**
   - Comprueba que `VITE_API_URL` sea exactamente la URL del backend (https, sin barra final).
   - Comprueba que el backend responda en `/health`.
   - Vuelve a desplegar el frontend después de cambiar `VITE_API_URL` (el valor se mete en el build).

---

## Resumen rápido

| Paso | Dónde | Qué hacer |
|-----|--------|-----------|
| 1 | GitHub | Crear repo y hacer `git push` |
| 2 | Railway | New Project → Deploy from GitHub (repo gamestats) |
| 3 | Servicio 1 (backend) | Root: `backend`, Build: `go build -o server ./cmd/server`, Start: `./server`, Variables: `DB_DIALECT=sqlite`, `DB_PATH=data/gamestats.db`, Generate Domain |
| 4 | Servicio 2 (frontend) | + New → mismo repo. Root: `frontend`, Build: `npm ci && npm run build`, Output: `dist`, Variable: `VITE_API_URL=<url-backend>`, Generate Domain |
| 5 | - | Frontend usa `VITE_API_URL` en el build; si cambias la URL del backend, actualiza la variable y redeploy frontend |
| 6 | Navegador | Probar `/health` en el backend y abrir la URL del frontend para usar la app |

Cuando quieras mejorar (persistencia de SQLite, dominio propio, etc.) se puede hacer sobre esta base.
