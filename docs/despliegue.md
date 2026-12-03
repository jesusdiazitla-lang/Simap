# Despliegue gratuito de SIMAP

Guía para publicar SIMAP sin costo, pensada para el proyecto de clase. Sustituye a la tabla de
despliegue de `docs/contexto/02-arquitectura.md` §7, que suponía Railway (ya sin plan gratuito
permanente) y correr `schema.sql`, que va por detrás de las migraciones.

| Pieza | Servicio (plan gratuito) | Archivo del repo |
|---|---|---|
| Base de datos | Supabase Free | `backend/db/roles.sql` + migraciones Alembic |
| Backend | Render Free (Docker) | `render.yaml`, `backend/Dockerfile`, `backend/arranque.sh` |
| Frontend | Vercel Hobby | `frontend/` (Next.js) |
| Job diario de riesgo | GitHub Actions (cron) | `.github/workflows/job-diario.yml` |
| Redis | No hace falta | `REDIS_URL=memoria` (ya puesto en `render.yaml`): válido con una sola instancia |

**Limitaciones de los planes gratuitos.** Render duerme el backend tras unos 15 minutos sin
tráfico y la primera petición tarda 30–60 s en despertarlo: ábrelo un par de minutos antes de una
presentación. Supabase pausa el proyecto tras una semana sin uso; se reactiva desde su panel.
Sin Redis, un reinicio del backend olvida los contadores de intentos y la lista de sesiones
revocadas. Los límites de cada plan cambian: compruébalos en la página de precios al crear las
cuentas.

---

## 1. Base de datos (Supabase)

1. Crea un proyecto en <https://supabase.com> (región cercana, p. ej. `us-east-1`). Guarda la
   contraseña del usuario `postgres`.
2. En **SQL Editor**, ejecuta `backend/db/roles.sql` con dos cambios:
   - sustituye `DATABASE simap` por `DATABASE postgres` (en Supabase la base se llama `postgres`);
   - cambia las cuatro contraseñas `changeme*` por contraseñas largas y distintas. Anótalas.

   Crea los roles `simap_owner` (dueño de las tablas, para migrar), `app_user` (la API),
   `operador_user` (consola del operador) y `job_user` (job diario). Ninguno salta RLS.
3. En **Project Settings → Database → Connection string**, copia la del **Session pooler**
   (`aws-0-<region>.pooler.supabase.com:5432`). No uses la conexión directa: en el plan gratuito
   es solo IPv6 y Render y GitHub Actions no siempre la alcanzan. Tampoco el *Transaction pooler*
   (puerto 6543): rompe las sentencias preparadas de asyncpg.
4. Con esa cadena arma las cuatro URLs. El usuario va como `<rol>.<ref-del-proyecto>` y se añade
   `?ssl=require`:

   ```
   DATABASE_URL              = postgresql+asyncpg://app_user.<ref>:<clave>@aws-0-<region>.pooler.supabase.com:5432/postgres?ssl=require
   DATABASE_URL_MIGRACIONES  = postgresql+asyncpg://simap_owner.<ref>:<clave>@…/postgres?ssl=require
   DATABASE_URL_OPERADOR     = postgresql+asyncpg://operador_user.<ref>:<clave>@…/postgres?ssl=require
   DATABASE_URL_JOB          = postgresql+asyncpg://job_user.<ref>:<clave>@…/postgres?ssl=require
   ```

Las migraciones las aplica el backend al arrancar (paso 2). Si prefieres aplicarlas desde tu
equipo: `cd backend` y `DATABASE_URL_MIGRACIONES=… alembic upgrade head`.

## 2. Backend (Render)

1. En <https://render.com>, entra con GitHub y elige **New → Blueprint** sobre el repositorio.
   Render lee `render.yaml` y propone el servicio `simap-api` en plan Free.
2. Rellena las variables que pide (`sync: false`):
   - las cuatro `DATABASE_URL*` del paso 1;
   - `CORS_ORIGINS`: `["https://<tu-app>.vercel.app"]` (si aún no la tienes, pon un valor
     provisional y corrígelo tras el paso 3);
   - `APP_BASE_URL`: `https://<tu-app>.vercel.app` (las etiquetas QR apuntan aquí).

   `JWT_SECRET` lo genera Render. `MIGRAR_AL_ARRANCAR=true` hace que cada versión aplique sus
   migraciones antes de abrir el puerto.
3. Al terminar, comprueba `https://simap-api.onrender.com/api/v1/health` (el nombre exacto lo da
   Render).
4. Crea el primer operador **desde tu equipo** (la Shell de Render no está en el plan gratuito). El
   comando usa la URL de migraciones y pide la contraseña sin mostrarla:

   ```powershell
   cd backend
   $env:DATABASE_URL_MIGRACIONES = "postgresql+asyncpg://simap_owner.<ref>:<clave>@…/postgres?ssl=require"
   python -m app.cli crear-operador --nombre "Tu nombre" --correo tu@correo.com
   ```

   Con él entras a la consola y das de alta la primera empresa.

`FORWARDED_ALLOW_IPS` se queda en `127.0.0.1`: la API solo recibe tráfico de los rewrites de
Vercel, así que el límite de intentos por IP ve la del proxy para todos. Para una demo basta; el
límite por correo sigue funcionando.

## 3. Frontend (Vercel)

1. En <https://vercel.com>, entra con GitHub y elige **Add New → Project** sobre el repositorio.
2. **Root Directory:** `frontend`. El framework (Next.js) lo detecta solo.
3. Variable de entorno `API_ORIGEN` = la URL de Render, sin barra final
   (`https://simap-api.onrender.com`). El navegador nunca habla con la API directamente: pide
   `/api/...` a Vercel y Next lo reenvía, así la cookie de sesión es del mismo sitio.
4. Despliega. Si la URL final no es la que pusiste en Render, corrige `CORS_ORIGINS` y
   `APP_BASE_URL` allí.

## 4. Job diario (GitHub Actions)

En GitHub, **Settings → Secrets and variables → Actions → New repository secret**:

- `DATABASE_URL_JOB`: la URL de `job_user` del paso 1;
- `JWT_SECRET`: cualquier cadena de 32 caracteres o más (el job no firma sesiones).

El workflow corre cada día a las 06:00 UTC (02:00 en Santo Domingo). Para probarlo ya:
**Actions → job-diario → Run workflow**. En un repositorio privado consume minutos del plan
gratuito de Actions (2000 al mes); el job dura segundos.

## 5. Comprobación final

- Entra con el operador, da de alta una empresa y entra con su administrador: te pedirá cambiar
  la clave temporal.
- Registra un equipo, imprime su etiqueta y escanéala desde el teléfono: debe abrir la URL de
  Vercel.
- Lanza el job a mano y revisa el panel de riesgo.

## Plan B para la presentación

Si Render tarda en despertar o Supabase está pausado: `docker compose up` en tu equipo y un
**Cloudflare Tunnel** gratuito (`cloudflared tunnel --url http://localhost:3000`) dan una URL
pública https sin cuentas de hosting.
