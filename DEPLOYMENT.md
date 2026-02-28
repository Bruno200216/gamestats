# Guía de despliegue a producción — GameStats

Esta guía explica cómo subir la aplicación GameStats a internet de forma clara y paso a paso.

---

## 1. Qué tipo de aplicación es

| Componente | Tecnología | Descripción |
|------------|------------|-------------|
| **Backend** | **Go 1.22** (Gin + GORM) | API REST en el puerto 8080. Soporta SQLite (por defecto) o MySQL vía variables de entorno. |
| **Frontend** | **React + Vite + Tailwind** | SPA que consume el backend. Build estático en `frontend/dist/`. |
| **Base de datos** | SQLite o MySQL | En desarrollo usas MySQL (según tu `.env`). En producción puedes usar SQLite (archivo) o MySQL gestionado. |

**Resumen:** Es una aplicación **fullstack separada**: backend Go (API) + frontend React (estático). No es un monolito: hay que desplegar **dos servicios** (o uno que sirva ambos).

---

## 2. Qué necesitas para subirla a producción

- **Backend:** Binario Go compilado (o imagen Docker) que escuche en un puerto (ej. `PORT` o 8080), con base de datos (SQLite en disco o MySQL en la nube).
- **Frontend:** Carpeta `frontend/dist/` generada con `npm run build`, servida por un CDN/hosting estático o por el mismo backend/nginx.
- **Configuración:** La URL del API en el frontend debe apuntar al backend en producción (ya está preparado con `VITE_API_URL`, ver más abajo).
- **CORS:** El backend ya envía `Access-Control-Allow-Origin: *`; en producción puedes restringirlo a tu dominio.
- **Secrets:** No subir `.env` al repo. Usar variables de entorno del proveedor (Railway, Render, Vercel, etc.).

---

## 3. Opciones de hosting (resumen)

| Opción | Backend Go | Frontend estático | Base de datos | Dificultad | Coste aprox. |
|--------|------------|-------------------|---------------|------------|--------------|
| **Railway** | ✅ Muy buena | ✅ Static site | SQLite o MySQL addon | Baja | Free tier luego ~5–20 €/mes |
| **Render** | ✅ Muy buena | ✅ Static Site | SQLite (ephemeral) o DB externa | Baja | Free tier (spin-down) |
| **Fly.io** | ✅ Muy buena | ✅ Con backend o separado | SQLite (volumen) o externa | Media | Free tier generoso |
| **Vercel** | ❌ No para Go largo | ✅ Ideal frontend | Solo externa | Solo frontend aquí | Free tier |
| **VPS (Hetzner, DigitalOcean)** | ✅ Total control | ✅ Nginx | SQLite o MySQL en el mismo VPS | Alta | 4–6 €/mes |
| **AWS / GCP** | ✅ Posible | ✅ S3/CloudFront, etc. | RDS/Cloud SQL, etc. | Muy alta | Variable |

---

## 4. Mejor opción según tu proyecto

**Recomendación: Railway (o Render como alternativa muy similar).**

Motivos:

1. **Backend Go:** Ambos soportan “Deploy from GitHub” y detectan Go (o usas un Dockerfile). No necesitas configurar un VPS.
2. **Frontend:** Puedes desplegar el frontend como **Static Site** en Railway/Render (build: `npm run build`, publish: `dist`). Una sola plataforma para backend + frontend.
3. **Base de datos:** En Railway puedes usar SQLite (persistente con volumen) o un MySQL/Postgres addon. En Render el free tier duerme el servicio; para SQLite persistente Fly.io o Railway son mejores.
4. **HTTPS y dominio:** Incluido. Solo añades tu dominio en el panel.
5. **Despliegue automático:** Conectas el repo y cada push a `main` despliega.

**Alternativa si quieres gastar 0 € y aceptas que el backend “duerma”:** Render (free tier). El frontend puede estar en Vercel (solo estático) y el backend en Render; la primera petición tras inactividad puede tardar ~30 s.

---

## 5. Paso a paso (Railway) — click a click

### 5.1 Cuenta y proyecto

1. Entra en [railway.app](https://railway.app) e inicia sesión con GitHub.
2. **New Project** → **Deploy from GitHub repo**.
3. Conecta GitHub si hace falta y elige el repositorio donde está **GAMESTATS** (si está en un monorepo, luego indicarás la raíz del backend/frontend).
4. Railway creará un primer “service” a partir del repo.

### 5.2 Desplegar el backend (Go)

1. En el proyecto, añade un **nuevo servicio**: **+ New** → **GitHub Repo** y selecciona el mismo repo (o usa el que ya creaste).
2. En **Settings** del servicio backend:
   - **Root Directory:** `backend` (si la raíz del repo es la carpeta que contiene `backend/` y `frontend/`).
   - **Build Command:** `go build -o server ./cmd/server`
   - **Start Command:** `./server`
   - **Watch Paths:** (opcional) `cmd/`, `internal/` para que solo un cambio en el backend dispare redeploy.
   - **Variables:** Añade las de entorno (ver 5.4). Importante: `PORT` — Railway inyecta `PORT`; tu app debe leerlo. En tu `main.go` ahora usas `:8080` fijo; hay que cambiarlo a `os.Getenv("PORT")` (ver sección “Ajuste en el backend” más abajo).
3. **Deploy.** Railway construirá y ejecutará el backend. Te dará una URL tipo `https://xxx.up.railway.app`.

El backend ya está preparado para leer la variable `PORT` que Railway inyecta (por defecto usa 8080 en local).

### 5.3 Desplegar el frontend (React estático)

1. En el mismo proyecto Railway, **+ New** → **Empty Service** (o “Static Site” si lo ofrecen).
2. Conecta el mismo repo otra vez. En **Settings** del servicio frontend:
   - **Root Directory:** `frontend`.
   - **Build Command:** `npm ci && npm run build`.
   - **Output Directory:** `dist`.
   - **Variables:** `VITE_API_URL=https://TU-URL-DEL-BACKEND.up.railway.app` (la URL que te dio Railway al backend, sin barra final).
3. Deploy. Te dará una URL para el frontend (ej. `https://yyy.up.railway.app`). Esa es la que usarás para abrir la app; el frontend llamará al backend usando `VITE_API_URL`.

### 5.4 Variables de entorno del backend (Railway)

En el servicio **backend** en Railway → **Variables**:

- Para **SQLite** (recomendado para empezar; en Railway conviene un volumen para que no se pierda):
  - `DB_DIALECT=sqlite`
  - `DB_PATH=/data/gamestats.db`  
  (y en el servicio backend añades un **Volume** montado en `/data` para persistencia).
- Para **MySQL** (si usas addon MySQL de Railway o uno externo):
  - `DB_DIALECT=mysql`
  - `DB_HOST=...`
  - `DB_PORT=3306`
  - `DB_USER=...`
  - `DB_PASS=...`
  - `DB_NAME=gamestats`
  - `DB_PARAMS=charset=utf8mb4&parseTime=True&loc=Local`

No subas `.env` al repositorio; usa solo las variables del panel.

---

## 6. Comprar dominio y conectarlo

1. **Comprar dominio:** En registradores como Namecheap, Cloudflare Registrar, Google Domains, OVH, etc. Compras el dominio (ej. `migamestats.com`).
2. **En Railway:** En el servicio (backend o frontend) → **Settings** → **Domains** → **Custom Domain**. Añades por ejemplo:
   - `api.migamestats.com` → servicio backend  
   - `migamestats.com` o `www.migamestats.com` → servicio frontend  
   Railway te mostrará qué registro DNS crear (CNAME o A).
3. **En el registrador:** En la zona DNS del dominio creas:
   - **CNAME** `api` → valor que te indique Railway para el backend (ej. `xxx.up.railway.app`).
   - **CNAME** `www` (o `@` si el registrador lo permite) → valor que te indique Railway para el frontend.
4. Esperas la propagación (minutos a horas). Railway suele asignar el certificado HTTPS automáticamente.
5. Actualizas en el servicio **frontend** la variable `VITE_API_URL=https://api.migamestats.com` y redespliegas (para que la SPA llame a tu dominio en producción).

---

## 7. HTTPS

- **Railway / Render / Fly.io / Vercel:** HTTPS viene incluido. Ellos gestionan el certificado (Let’s Encrypt u otro). Solo añades el dominio y, si hace falta, marcas “Force HTTPS”.
- **VPS propio:** Instalas Caddy o Nginx y usas Let’s Encrypt (Caddy lo hace automático con `caddy reverse-proxy` o con plugin; Nginx con Certbot). No hace falta comprar certificado.

---

## 8. Automatizar despliegues

- **Railway / Render / Vercel:** Con “Deploy from GitHub” cada **push a la rama principal** (normalmente `main`) dispara un nuevo build y despliegue. No hace falta hacer nada más.
- **Ramas:** En la configuración del servicio puedes elegir la rama (p. ej. `main` o `production`).
- **CI adicional (opcional):** Si quieres tests antes de desplegar, puedes usar GitHub Actions que corra tests y, si pasan, el propio Railway/Render ya habrá desplegado; o un workflow que solo apruebe el deploy tras tests.

Resumen: subes código a GitHub → el proveedor construye y despliega solo. No necesitas FTP ni SSH para subir la app.

---

## Cambio necesario en el frontend (API URL)

Para que en producción el frontend use la URL del backend, el proyecto ya usa una variable de entorno de Vite:

- **Variable:** `VITE_API_URL`
- **En desarrollo:** Si no la defines, se usa `http://localhost:8080`.
- **En producción (Railway/Render):** En el servicio del frontend defines `VITE_API_URL=https://tu-backend.up.railway.app` (o tu dominio custom `https://api.tudominio.com`).

El código del frontend usa un módulo `config` que lee `import.meta.env.VITE_API_URL` y hace fallback a `http://localhost:8080`. Todos los componentes que llaman al API deben importar `API` desde ese config (ya aplicado en los archivos que tenían `const API = 'http://localhost:8080'`).

---

## Resumen rápido

1. **Tipo de app:** Backend Go (API) + frontend React (estático).  
2. **Necesitas:** Backend escuchando en `PORT`, frontend build con `VITE_API_URL` apuntando al backend, BD (SQLite o MySQL).  
3. **Opciones:** Railway, Render, Fly.io, VPS, etc.  
4. **Recomendación:** Railway (o Render) para backend + frontend estático en un solo sitio.  
5. **Pasos:** Conectar repo → configurar build/start y `VITE_API_URL` → desplegar backend y frontend.  
6. **Dominio:** Comprar en registrador → añadir dominio en Railway → CNAME en DNS.  
7. **HTTPS:** Incluido en Railway/Render/Vercel/Fly.  
8. **Automatización:** Deploy automático en cada push a `main` al conectar GitHub.

Si quieres, el siguiente paso puede ser: te indico exactamente qué poner en **Build Command** y **Start Command** para tu estructura de carpetas concreta (por ejemplo si el repo se llama `GAMESTATS` y la raíz es la carpeta del proyecto), o preparar un `Dockerfile` para el backend para tener control total del entorno de build.
