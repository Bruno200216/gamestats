# Comprar dominio y conectarlo a Railway — Paso a paso

Guía práctica para comprar un .com barato y apuntarlo a tu despliegue en Railway.

---

## 1. Forma más barata y fiable: Cloudflare Registrar

- **Más barato:** Cloudflare vende dominios **al coste** (sin margen). Un .com suele salir por **~10–11 €/año** (aprox. 10,50 USD).
- **Fiable:** Empresa grande, DNS rápido, privacidad WHOIS incluida y renovación al mismo precio (no sube el segundo año).
- **Alternativas:** Namecheap y OVH suelen estar en 12–18 €/año el primer año; a veces ofertas el primer año y más caro al renovar.

**Recomendación:** Comprar el .com en **Cloudflare** (si el nombre está libre).

---

## 2. Coste aproximado: 10–15 €/año

- **Cloudflare:** ~10–11 €/año (precio al coste, estable).
- **Namecheap / OVH / otros:** 12–18 €/año (según ofertas).
- **Tu rango 10–15 €/año** es correcto; con Cloudflare sueles estar en la parte baja.

---

## 3. Qué registrador elegir y por qué

| Registrador   | .com aprox. | Ventajas                          | Inconvenientes              |
|---------------|-------------|-----------------------------------|-----------------------------|
| **Cloudflare**| ~10–11 €/año| Precio al coste, DNS bueno, CNAME en raíz (flattening), privacidad incluida | Solo gestionas DNS en Cloudflare |
| **Namecheap** | ~12–18 €/año| Ofertas primer año, interfaz clara | Renovación más cara |
| **OVH**       | ~10–14 €/año| Precio bajo, europeo              | Interfaz menos clara        |
| **Google Domains** | Ya no vende dominios nuevos (pasó a Squarespace) | — | — |

**Elegir Cloudflare** si quieres el mejor precio a largo plazo y DNS sencillo para Railway (CNAME en raíz sin problemas).

---

## 4. Crear cuenta y comprar el dominio (Cloudflare)

### 4.1 Crear cuenta

1. Entra en **https://dash.cloudflare.com**
2. **Sign Up** (arriba derecha).
3. Email + contraseña (o “Continue with Google”).
4. Verifica el email si te lo pide.

### 4.2 Registrar el dominio

1. En el panel de Cloudflare, menú izquierdo: **Domain Registration** (o **Registrar** → **Register domains**).  
   Enlace directo: **https://dash.cloudflare.com** → luego busca el apartado de dominios / “Register domains”.
2. En el **buscador de dominios** escribe el nombre que quieras (ej. `gamestats` o `migamestats`).
3. Pulsa **Search**.
4. En la lista de resultados, elige el **.com** y comprueba el **precio** (suele ser ~10,50 USD/año).
5. Clic en **Purchase** (o **Add to cart** y luego **Checkout**).
6. **Contact details:** rellena nombre, apellido, email, teléfono, dirección, ciudad, código postal, país. Son los datos del registrante (pueden estar ocultos con la privacidad de Cloudflare).
7. **Registration term:** elige **1 year** (o más si quieres).
8. Revisa **Total** y acepta términos.
9. **Payment:** introduce tarjeta (o el método que ofrezca Cloudflare).
10. **Complete purchase** / **Pagar**.
11. En unos segundos el dominio será tuyo y aparecerá en la lista de dominios de Cloudflare. El DNS ya se gestiona en Cloudflare (nameservers por defecto).

---

## 5. Configurar DNS para Railway

Tienes **dos servicios en Railway:** backend (API) y frontend (web). Puedes usar:

- **Opción A:** Un solo dominio para el frontend (ej. `www.tudominio.com`) y un subdominio para la API (ej. `api.tudominio.com`).
- **Opción B:** Solo el frontend con dominio (ej. `www.tudominio.com`); la API sigue en la URL que te dio Railway (ej. `https://xxx.up.railway.app`). En ese caso solo creas registros para el frontend.

En Railway necesitas **saber la URL que genera Railway** para cada servicio (por ejemplo `https://gamestats-frontend.up.railway.app` y `https://gamestats-backend.up.railway.app`). Esas URLs son a las que debe apuntar el dominio.

### 5.1 En Railway: obtener el valor del CNAME

1. Entra en **https://railway.app** → tu proyecto **GAMESTATS**.
2. **Servicio Backend** (API):
   - Abre el servicio.
   - Pestaña **Settings** → **Networking** (o **Domains**).
   - Si no tiene dominio: **Generate Domain** y anota la URL (ej. `gamestats-backend-production-xxxx.up.railway.app`).
   - Clic en **Custom Domain** → añade por ejemplo **`api.tudominio.com`** (sustituye `tudominio.com` por tu dominio).
   - Railway te mostrará algo como: “Add a CNAME record: `api` → `xxxx.up.railway.app`” (el valor puede ser solo el hostname sin `https://`).
3. **Servicio Frontend** (web):
   - Mismo proceso: **Settings** → **Networking** → **Custom Domain**.
   - Añade **`www.tudominio.com`** y, si quieres, **`tudominio.com`** (dominio raíz).
   - Anota el valor CNAME que te indique Railway (ej. `yyyy.up.railway.app`).

### 5.2 En Cloudflare: crear los registros DNS

1. En **Cloudflare Dashboard** → **Websites** → selecciona tu dominio (ej. `tudominio.com`).
2. Menú **DNS** → **Records**.
3. **Para el frontend (web):**
   - **Add record**
   - **Type:** `CNAME`
   - **Name:** `www` (para `www.tudominio.com`)
   - **Target:** el valor que te dio Railway para el frontend (ej. `gamestats-frontend-production-xxxx.up.railway.app`), **sin** `https://`.
   - **Proxy status:** **DNS only** (nube gris). Railway gestiona HTTPS; si pones “Proxied” (naranja) a veces hay conflictos.
   - **Save**.
4. **Para el dominio raíz** `tudominio.com` (opcional):
   - **Add record**
   - **Type:** `CNAME`
   - **Name:** `@` (representa la raíz)
   - **Target:** el **mismo** que para `www` (el del frontend).
   - **Proxy status:** **DNS only** (nube gris).
   - En Cloudflare el CNAME en `@` funciona por “CNAME flattening”.
   - **Save**.
5. **Para la API (backend):**
   - **Add record**
   - **Type:** `CNAME`
   - **Name:** `api` (para `api.tudominio.com`)
   - **Target:** el valor que te dio Railway para el backend (ej. `gamestats-backend-production-xxxx.up.railway.app`), **sin** `https://`.
   - **Proxy status:** **DNS only** (nube gris).
   - **Save**.

No hace falta crear registros **A** ni **AAAA** si usas CNAME como arriba. Cloudflare y Railway se encargan del resto.

---

## 6. Qué tipo de registro crear (resumen)

| Qué quieres | Nombre (ej.) | Tipo  | Target (ej.) |
|-------------|--------------|--------|---------------|
| `www.tudominio.com` → frontend | `www` | CNAME | `xxxx.up.railway.app` (URL del servicio frontend en Railway) |
| `tudominio.com` → frontend     | `@`   | CNAME | El mismo que `www` |
| `api.tudominio.com` → backend  | `api` | CNAME | `yyyy.up.railway.app` (URL del servicio backend en Railway) |

- **CNAME** es lo que Railway pide. En **Cloudflare** puedes usar CNAME en la raíz (`@`) gracias al flattening.
- No uses **A** ni **AAAA** a menos que Railway te dé IPs concretas (no es lo habitual).

---

## 7. Verificar que el dominio apunta correctamente

1. **Espera 5–15 minutos** (a veces hasta 1 hora) tras guardar los DNS.
2. **Desde tu PC (PowerShell):**
   ```powershell
   nslookup www.tudominio.com
   nslookup api.tudominio.com
   ```
   Deberías ver que la respuesta apunta a los dominios de Railway (ej. `xxxx.up.railway.app`).
3. **Web:** **https://dnschecker.org**  
   - Consulta `www.tudominio.com` y `api.tudominio.com` tipo **CNAME**.  
   - Debe verse el valor que pusiste (el hostname de Railway).
4. **En el navegador:**  
   - Abre **https://www.tudominio.com** → debe cargar la app (frontend).  
   - Abre **https://api.tudominio.com/health** → debe responder algo como `{"ok":true}`.

Si no ves cambios, espera un poco más y revisa en Cloudflare que los registros estén bien (nombre, tipo CNAME, target correcto, DNS only).

---

## 8. Comprobar que HTTPS funciona

- **Railway** genera certificados **HTTPS** (Let’s Encrypt) automáticamente para los dominios custom que añades.
- Tras configurar bien el CNAME, puede tardar **unos minutos (hasta ~1 h)** en que el certificado esté listo.
- **Comprobar:**  
  - Abre **https://www.tudominio.com** y **https://api.tudominio.com/health** en el navegador.  
  - El candado debe aparecer en verde (conexión HTTPS válida).  
  - Si ves “Waiting for DNS” o “Certificate not ready” en Railway, espera y vuelve a probar; no borres y vuelvas a añadir el dominio para no chocar con límites de Let’s Encrypt.

---

## Después de conectar el dominio

- **Frontend:** En Railway, en el servicio **frontend**, cambia la variable de entorno **`VITE_API_URL`** a **`https://api.tudominio.com`** (o la URL que uses para la API) y **redespliega** el frontend (para que el build use la nueva URL del API).
- Así la app en `www.tudominio.com` llamará a `api.tudominio.com` y todo quedará bajo tu dominio con HTTPS.

---

**Resumen:** Comprar el .com en Cloudflare (~10–11 €/año), crear en Cloudflare los CNAME que Railway te indique para `www`, `@` y `api`, verificar con `nslookup` o dnschecker.org y probar HTTPS en el navegador. Railway se encarga del certificado.
