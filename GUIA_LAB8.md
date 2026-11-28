# Laboratorio 8 — Conectar `test_ucen` (Django) con `test_ucen-Lab4` (React)

Guía paso a paso adaptada a **este** proyecto:

| Lado | Proyecto | Stack | Puerto local |
|---|---|---|---|
| Backend | `test_ucen` (este repo) | Django 6.1 + Django REST Framework + MySQL (`my.cnf`, puerto 3306) | `8000` |
| Frontend | `test_ucen-Lab4` | React 19 + Vite + TypeScript + react-router | `5173` |

**Tema común: álbumes de música.** El backend tiene 3 apps, cada una con su modelo `Album` y su CRUD. El frontend tiene 3 perfiles con vinilos hardcodeados. La idea es que cada perfil muestre los álbumes reales de "su" app:

| Perfil del frontend (`/perfil/:usuario`) | App Django | Endpoint | Campo del artista |
|---|---|---|---|
| `MCantuarias` | `msc_masi` | `/msc_masi/albumes/` | `artista` |
| `just_seb03` | `msc_seb` | `/msc_seb/albumes/` | `artista` |
| `Cris5604` | `msc_cristian` | `/msc_cristian/albumes/` | `Banda` ⚠️ |

> ⚠️ `msc_cristian` usa `Banda` en vez de `artista`. El componente de React de abajo ya contempla ambos nombres.

Cada paso indica el **commit** que corresponde hacer. El laboratorio exige **mínimo 6 commits pequeños** entre los pasos 2 y 4, así que no lo junten todo en uno.

---

## Paso 0 — Juntar backend y frontend en un mismo repo (recomendado)

La entrega pide **un** link a GitHub con backend y frontend. Lo más simple es copiar el frontend dentro de este repo, en una carpeta `frontend/` (sin `node_modules`):

```powershell
robocopy "C:\Users\m.cantuarias\Downloads\test_ucen-Lab4 (1)\test_ucen-Lab4" "C:\Users\m.cantuarias\Documents\GitHub\test_ucen\frontend" /E /XD node_modules dist
```

La estructura queda así:

```
test_ucen/
├── manage.py
├── requirements.txt
├── test_ucen/          ← settings.py, urls.py
├── msc_cristian/  msc_masi/  msc_seb/
└── frontend/           ← proyecto React (Vite)
    ├── package.json
    └── src/
```

**Commit:** `Agrego el frontend React del Lab4 en la carpeta frontend/`

> Si prefieren mantener dos repos separados, también sirve: solo entreguen los dos links. El resto de la guía es igual; donde diga `frontend/` lean "la raíz del repo del frontend".

---

## Paso 1 — Confirmar que ambos corren en local (8 min)

### Backend

1. Tener MySQL corriendo en el puerto **3306** con la base `test_ucen_db` (ver `test_ucen/my.cnf`).
2. En una terminal, desde la raíz del repo:

```powershell
.\venv\Scripts\Activate.ps1
```

```powershell
pip install -r requirements.txt
```

```powershell
python manage.py migrate
```

```powershell
python manage.py runserver
```

3. Abrir <http://localhost:8000/msc_masi/albumes/> y ver la interfaz de DRF con la lista (puede estar vacía).
4. Si no tienen usuario admin: `python manage.py createsuperuser` y carguen 2 o 3 álbumes desde <http://localhost:8000/admin/>.

### Frontend

En **otra** terminal:

```powershell
cd frontend
```

```powershell
npm install
```

```powershell
npm run dev
```

Abrir <http://localhost:5173> y entrar a un perfil (por ejemplo `/perfil/MCantuarias`).

✅ Saquen captura de ambos funcionando (sirve para el criterio 1 de la pauta).

---

## Paso 2 — Conectar frontend y backend (22 min)

### 2.1 Backend: habilitar CORS

Instalar el paquete y agregarlo a `requirements.txt`:

```powershell
pip install django-cors-headers
```

En `requirements.txt` agregar la línea:

```
django-cors-headers==4.9.0
```

> Usen la versión que les haya instalado `pip` (`pip show django-cors-headers`).

En `test_ucen/settings.py`:

```python
import os
from pathlib import Path

# ...

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'corsheaders',            # ← nuevo
    'rest_framework',
    'msc_cristian',
    'msc_masi',
    'msc_seb',
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'corsheaders.middleware.CorsMiddleware',   # ← nuevo, ANTES de CommonMiddleware
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

# Al final del archivo:
# Orígenes que pueden llamar a la API. En local, el frontend de Vite.
# En producción se sobreescribe con la variable de entorno (Paso 4).
CORS_ALLOWED_ORIGINS = os.environ.get(
    'CORS_ALLOWED_ORIGINS', 'http://localhost:5173'
).split(',')
```

**Commit:** `Agrego django-cors-headers y habilito CORS para el dominio del frontend`

### 2.2 Frontend: variable de entorno con la URL de la API

Crear `frontend/.env`:

```
VITE_API_URL=http://localhost:8000/
```

Crear también `frontend/.env.example` (este **sí** se sube, sirve de referencia para el grupo):

```
VITE_API_URL=http://localhost:8000/
```

Agregar al final de `frontend/.gitignore`:

```
# Variables de entorno
.env
```

Crear `frontend/src/config.ts` (un solo lugar donde se lee la variable; además facilita el test del Paso 3):

```ts
// URL base de la API Django. Siempre termina en "/".
export const API_URL: string = (
  import.meta.env.VITE_API_URL ?? 'http://localhost:8000/'
).replace(/\/?$/, '/')
```

> Las variables de Vite **deben** empezar con `VITE_` y se leen al arrancar/compilar: si cambian el `.env`, reinicien `npm run dev`.

**Commit:** `Agrego variable de entorno VITE_API_URL en el frontend`

### 2.3 Frontend: componente de listado con `fetch` + `useEffect` + `useState`

Crear `frontend/src/components/AlbumList.tsx`:

```tsx
import { useEffect, useState } from 'react'
import { API_URL } from '../config'

export interface Album {
  id: number
  album: string
  artista?: string   // msc_masi y msc_seb
  Banda?: string     // msc_cristian
  fecha_lanzamiento: string
  puntuacion: string
}

interface AlbumListProps {
  /** Nombre de la app Django: 'msc_masi', 'msc_seb' o 'msc_cristian' */
  endpoint: string
}

export default function AlbumList({ endpoint }: AlbumListProps) {
  const [albumes, setAlbumes] = useState<Album[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch(`${API_URL}${endpoint}/albumes/`)
      .then((res) => {
        if (!res.ok) throw new Error(`Error ${res.status}`)
        return res.json()
      })
      .then((data: Album[]) => setAlbumes(data))
      .catch((err: Error) => setError(err.message))
      .finally(() => setCargando(false))
  }, [endpoint])

  if (cargando) return <p className="album-list-msg">Cargando álbumes...</p>
  if (error) return <p className="album-list-msg">No se pudieron cargar los álbumes ({error})</p>
  if (albumes.length === 0) return <p className="album-list-msg">Aún no hay álbumes.</p>

  return (
    <ul className="album-list">
      {albumes.map((a) => (
        <li key={a.id} className="album-list-item">
          <strong>{a.album}</strong>
          <span> — {a.artista ?? a.Banda}</span>
          <span className="album-list-score"> ⭐ {a.puntuacion}</span>
        </li>
      ))}
    </ul>
  )
}
```

### 2.4 Usar el componente en la pantalla de perfil

En `frontend/src/pages/Profile.tsx`:

```tsx
import AlbumList from '../components/AlbumList'

// Qué app Django corresponde a cada perfil
const endpointMap: Record<string, string> = {
  'Cris5604': 'msc_cristian',
  'just_seb03': 'msc_seb',
  'MCantuarias': 'msc_masi',
}
```

Y dentro del `return`, por ejemplo justo antes del estante de vinilos:

```tsx
      {/* Álbumes reales desde la API de Django */}
      {usuario && endpointMap[usuario] && (
        <div className="api-albums dimmable">
          <h4 className="favorite-artist-title">Mis álbumes (API)</h4>
          <AlbumList endpoint={endpointMap[usuario]} />
        </div>
      )}
```

En `frontend/src/pages/Profile.css` (ajusten la posición a su diseño):

```css
.api-albums {
  position: absolute;
  bottom: 24px;
  right: 24px;
  z-index: 20;
  max-width: 340px;
  max-height: 35vh;
  overflow-y: auto;
  padding: 12px 16px;
  border-radius: 12px;
  background: rgba(0, 0, 0, 0.55);
  color: #fff;
}
.album-list { list-style: none; margin: 0; padding: 0; }
.album-list-item { padding: 4px 0; font-size: 0.9rem; }
.album-list-score { opacity: 0.7; }
.album-list-msg { font-size: 0.9rem; opacity: 0.8; }
```

**Commit:** `Conecto la pantalla de perfil al endpoint real de álbumes con fetch`

### 2.5 Comprobar que los datos son reales

1. Backend y frontend corriendo.
2. Ir a <http://localhost:5173/perfil/MCantuarias> → aparece la lista de `msc_masi`.
3. En <http://localhost:8000/admin/> agregar o editar un álbum de **Msc_Masi**.
4. Refrescar el frontend → el cambio aparece.

Si en la consola del navegador (F12) aparece un error de **CORS**, revisen que `corsheaders` esté en `INSTALLED_APPS`, que el middleware esté antes de `CommonMiddleware` y que el origen sea exactamente `http://localhost:5173` (sin `/` al final).

✅ Captura de la pantalla con datos reales en local.

---

## Paso 3 — Pruebas en ambos lados (22 min)

### 3.1 Backend: `TestCase` para `msc_masi`

Reemplazar `msc_masi/tests.py`:

```python
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from .models import Album


class AlbumModelTest(TestCase):
    def test_str_devuelve_nombre_del_album(self):
        album = Album.objects.create(
            album="Siames",
            artista="Siames",
            fecha_lanzamiento="2016-05-20",
            puntuacion=4.5,
        )
        self.assertEqual(str(album), "Siames")


class AlbumAPITest(TestCase):
    def setUp(self):
        self.client = APIClient()
        Album.objects.create(album="Anything", artista="Adrianne Lenker",
                             fecha_lanzamiento="2020-10-23", puntuacion=4.8)
        Album.objects.create(album="Selfless", artista="The Strokes",
                             fecha_lanzamiento="2020-04-10", puntuacion=4.6)

    def test_get_lista_devuelve_200_y_cantidad_correcta(self):
        response = self.client.get("/msc_masi/albumes/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 2)

    def test_post_crea_album(self):
        response = self.client.post("/msc_masi/albumes/", {
            "album": "Yours & mine",
            "artista": "Zimmer90",
            "fecha_lanzamiento": "2023-01-01",
            "puntuacion": "4.2",
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Album.objects.count(), 3)
```

Correr solo las pruebas de esta app:

```powershell
python manage.py test msc_masi
```

> Django crea una base de prueba temporal (`test_test_ucen_db`) en MySQL, así que el usuario de `my.cnf` necesita permiso para crear bases (con `root` no hay problema).
> `python manage.py test` sin argumentos corre también las pruebas de `msc_seb` y `msc_cristian`; si alguna de esas falla, revísenla aparte.

✅ Captura de la terminal con `OK`.

**Commit:** `Agrego pruebas con TestCase para el modelo y el endpoint de msc_masi`

### 3.2 Backend: prueba manual en Postman

1. Con `runserver` corriendo: **GET** `http://localhost:8000/msc_masi/albumes/` → Send → status `200` y el JSON.
2. (Opcional) **POST** a la misma URL con Body → raw → JSON:

```json
{ "album": "Postman test", "artista": "Grupo", "fecha_lanzamiento": "2026-11-27", "puntuacion": "4.0" }
```

✅ Captura de la respuesta en Postman.

### 3.3 Frontend: Jest + React Testing Library

Instalar dependencias (desde `frontend/`):

```powershell
npm install -D jest jest-environment-jsdom babel-jest @babel/preset-env @babel/preset-react @babel/preset-typescript @testing-library/react @testing-library/dom @testing-library/jest-dom @types/jest
```

Como el `package.json` tiene `"type": "module"`, los archivos de configuración van con extensión **`.cjs`**.

`frontend/babel.config.cjs` (solo lo usa Jest; Vite no lo lee):

```js
module.exports = {
  presets: [
    ['@babel/preset-env', { targets: { node: 'current' } }],
    ['@babel/preset-react', { runtime: 'automatic' }],
    '@babel/preset-typescript',
  ],
}
```

`frontend/jest.config.cjs`:

```js
module.exports = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['@testing-library/jest-dom'],
  moduleNameMapper: {
    '\\.(css)$': '<rootDir>/test/styleMock.cjs',
    '\\.(jpg|jpeg|png|svg)$': '<rootDir>/test/fileMock.cjs',
  },
}
```

`frontend/test/styleMock.cjs`:

```js
module.exports = {}
```

`frontend/test/fileMock.cjs`:

```js
module.exports = 'test-file-stub'
```

En `frontend/package.json`, dentro de `"scripts"`:

```json
"test": "jest"
```

Excluir los tests del build de TypeScript (si no, `npm run build` falla en Vercel porque no conoce `jest`). En `frontend/tsconfig.app.json`, después de `"include": ["src"]`:

```json
  "include": ["src"],
  "exclude": ["src/**/*.test.tsx"]
```

Crear la prueba `frontend/src/components/AlbumList.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import AlbumList from './AlbumList'

// config.ts usa import.meta.env (propio de Vite) y Jest no lo entiende:
// lo reemplazamos por un valor fijo.
jest.mock('../config', () => ({ API_URL: 'http://api.test/' }))

const albumesFalsos = [
  { id: 1, album: 'Anything', artista: 'Adrianne Lenker', fecha_lanzamiento: '2020-10-23', puntuacion: '4.8' },
  { id: 2, album: 'Definitely Maybe', Banda: 'Oasis', fecha_lanzamiento: '1994-08-29', puntuacion: '5.0' },
]

beforeEach(() => {
  globalThis.fetch = jest.fn(() =>
    Promise.resolve({ ok: true, json: () => Promise.resolve(albumesFalsos) }),
  ) as jest.Mock
})

test('renderiza sin errores y muestra el estado de carga', () => {
  render(<AlbumList endpoint="msc_masi" />)
  expect(screen.getByText(/cargando álbumes/i)).toBeInTheDocument()
})

test('muestra los álbumes traídos de la API', async () => {
  render(<AlbumList endpoint="msc_masi" />)

  expect(await screen.findByText('Anything')).toBeInTheDocument()
  expect(screen.getByText(/Oasis/)).toBeInTheDocument()  // campo "Banda"
  expect(globalThis.fetch).toHaveBeenCalledWith('http://api.test/msc_masi/albumes/')
})

test('muestra un mensaje si la API falla', async () => {
  globalThis.fetch = jest.fn(() => Promise.resolve({ ok: false, status: 500 })) as jest.Mock
  render(<AlbumList endpoint="msc_masi" />)
  expect(await screen.findByText(/no se pudieron cargar/i)).toBeInTheDocument()
})
```

Correr:

```powershell
npm test
```

✅ Captura de la terminal con los tests en verde (`Tests: 3 passed`).

**Commit:** `Agrego pruebas con Jest y React Testing Library para AlbumList`

---

## Paso 4 — Desplegar (20 min)

### Problema a resolver antes: la base de datos

Localmente usan **MySQL**; Render (gratis) ofrece **PostgreSQL**. La solución: si existe la variable `DATABASE_URL` se usa Postgres; si no, se sigue usando `my.cnf` en local. Nada cambia para el grupo en sus computadores.

### 4.1 Preparar el backend para producción

```powershell
pip install gunicorn whitenoise dj-database-url "psycopg[binary]"
```

```powershell
pip freeze > requirements.txt
```

> Revisen que en `requirements.txt` queden `django-cors-headers`, `gunicorn`, `whitenoise`, `dj-database-url` y `psycopg`. Si `pip freeze` agrega cosas raras de su máquina, borren esas líneas a mano.

Cambios en `test_ucen/settings.py`:

```python
import os
from pathlib import Path

import dj_database_url

BASE_DIR = Path(__file__).resolve().parent.parent

SECRET_KEY = os.environ.get(
    'SECRET_KEY',
    'django-insecure-0c1xt-5#thuubn0ue1j^q+m@qun+pn73^a^#b^#-223n54a8zn',  # solo local
)

# En Render se define DEBUG=False
DEBUG = os.environ.get('DEBUG', 'True') == 'True'

ALLOWED_HOSTS = os.environ.get('ALLOWED_HOSTS', 'localhost,127.0.0.1').split(',')
# Render define esta variable automáticamente con el dominio xxx.onrender.com
RENDER_EXTERNAL_HOSTNAME = os.environ.get('RENDER_EXTERNAL_HOSTNAME')
if RENDER_EXTERNAL_HOSTNAME:
    ALLOWED_HOSTS.append(RENDER_EXTERNAL_HOSTNAME)

# ... INSTALLED_APPS igual que en el Paso 2 ...

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',   # ← nuevo (archivos estáticos)
    'django.contrib.sessions.middleware.SessionMiddleware',
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

# Base de datos: Postgres en Render, MySQL en local
if os.environ.get('DATABASE_URL'):
    DATABASES = {'default': dj_database_url.config(conn_max_age=600)}
else:
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.mysql",
            "OPTIONS": {
                "read_default_file": str(BASE_DIR / "test_ucen" / "my.cnf"),
            },
        }
    }

# Archivos estáticos (admin y DRF se ven con estilos en Render)
STATIC_URL = 'static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'
STORAGES = {
    'default': {'BACKEND': 'django.core.files.storage.FileSystemStorage'},
    'staticfiles': {'BACKEND': 'whitenoise.storage.CompressedManifestStaticFilesStorage'},
}

CORS_ALLOWED_ORIGINS = os.environ.get(
    'CORS_ALLOWED_ORIGINS', 'http://localhost:5173'
).split(',')

# Para poder usar el admin por HTTPS en Render
CSRF_TRUSTED_ORIGINS = [f'https://{h}' for h in ALLOWED_HOSTS if h not in ('localhost', '127.0.0.1')]
```

Agregar `staticfiles/` al `.gitignore` de la raíz.

Probar que en local todo sigue funcionando (`python manage.py runserver` y `python manage.py test msc_masi`).

**Commit:** `Preparo settings para producción: variables de entorno, whitenoise y Postgres`

### 4.2 Desplegar el backend en Render

1. Subir todo a GitHub (`git push`).
2. En <https://render.com> → **New → PostgreSQL** (plan Free). Cuando esté creada, copiar la **Internal Database URL**.
3. **New → Web Service** → conectar el repo `test_ucen`.
   - **Root Directory:** (vacío, la raíz del repo)
   - **Runtime:** Python 3
   - **Build Command:**
     ```
     pip install -r requirements.txt && python manage.py collectstatic --no-input && python manage.py migrate
     ```
   - **Start Command:**
     ```
     gunicorn test_ucen.wsgi
     ```
   - **Instance type:** Free
4. **Environment variables:**

| Key | Value |
|---|---|
| `PYTHON_VERSION` | la misma que usan en local (`python --version`, Django 6 necesita 3.12+) |
| `DATABASE_URL` | la Internal Database URL de Postgres |
| `SECRET_KEY` | una clave larga y aleatoria (distinta a la del repo) |
| `DEBUG` | `False` |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173` (por ahora; se actualiza en 4.4) |

5. **Create Web Service** y esperar el deploy. Probar `https://<su-backend>.onrender.com/msc_masi/albumes/`.

**Cargar datos en producción:** la base de Render parte vacía (salvo `msc_seb`, que tiene una migración con datos iniciales). Opciones:
- Abrir `https://<su-backend>.onrender.com/msc_masi/albumes/` y usar el formulario de DRF (abajo de la página) para hacer POST de algunos álbumes.
- O crear un superusuario agregando las variables `DJANGO_SUPERUSER_USERNAME`, `DJANGO_SUPERUSER_EMAIL`, `DJANGO_SUPERUSER_PASSWORD` y sumando al final del Build Command: `&& (python manage.py createsuperuser --noinput || true)`. Después entran al `/admin/`.

> El plan Free de Render "duerme" el servicio tras un rato sin uso: la primera petición puede tardar ~1 minuto. Es normal.

**Commit:** `Configuro el despliegue del backend en Render` (si agregaron algo, por ejemplo un `render.yaml` o el `.gitignore`)

### 4.3 Desplegar el frontend en Vercel

Como el frontend usa `BrowserRouter`, Vercel necesita redirigir todas las rutas a `index.html` (si no, `/perfil/MCantuarias` da 404 al refrescar). Crear `frontend/vercel.json`:

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

Probar antes que compile:

```powershell
npm run build
```

Subir a GitHub y en <https://vercel.com> → **Add New → Project** → importar el repo:
- **Root Directory:** `frontend`
- **Framework Preset:** Vite (lo detecta solo)
- **Environment Variables:** `VITE_API_URL` = `https://<su-backend>.onrender.com/`
- **Deploy**

> Vite "congela" la variable en el build: si la cambian en Vercel, tienen que hacer **Redeploy**.

**Commit:** `Configuro el despliegue del frontend en Vercel apuntando al backend desplegado`

### 4.4 Cerrar el círculo: CORS con el dominio real

1. Copiar la URL de Vercel, por ejemplo `https://test-ucen.vercel.app`.
2. En Render → Environment → editar:
   ```
   CORS_ALLOWED_ORIGINS=http://localhost:5173,https://test-ucen.vercel.app
   ```
   (sin `/` al final, separados por coma, sin espacios). Guardar → Render redespliega solo.
3. Abrir `https://test-ucen.vercel.app/perfil/MCantuarias` → deben verse los álbumes del backend desplegado.

✅ Captura de la pantalla desplegada con datos reales + anotar ambas URLs públicas.

### Problemas típicos

| Síntoma | Causa probable |
|---|---|
| Error CORS en la consola del navegador | Falta el dominio de Vercel en `CORS_ALLOWED_ORIGINS`, o tiene `/` final |
| `Bad Request (400)` en Render | `ALLOWED_HOSTS` sin el dominio (revisen que `RENDER_EXTERNAL_HOSTNAME` exista) |
| El front llama a `localhost:8000` en producción | `VITE_API_URL` no está en Vercel o no se hizo Redeploy |
| `Mixed Content` | `VITE_API_URL` con `http://` en vez de `https://` |
| Admin sin estilos en Render | Falta `collectstatic` en el Build Command o el middleware de whitenoise |
| 404 al refrescar una ruta en Vercel | Falta `vercel.json` |
| `npm run build` falla por `jest`/`expect` | Falta el `exclude` de los tests en `tsconfig.app.json` |

---

## Paso 5 — Reflexión y entrega (8 min)

Documento Word `Evidencia_Laboratorio8_NombreDelGrupo` con:

- [ ] Captura del frontend con datos reales **en local**
- [ ] Captura del frontend con datos reales **desplegado**
- [ ] Captura de `python manage.py test msc_masi` en OK
- [ ] Captura de Postman con la respuesta del GET
- [ ] Captura de `npm test` en verde
- [ ] URL pública del backend (Render) y del frontend (Vercel)
- [ ] Reflexión grupal (3–4 líneas): qué fue lo más difícil (conectar, probar o desplegar) y por qué

Subir a Aula Digital antes de las 23:59: link del repo, las dos URLs y el Word.

---

## Resumen de commits sugeridos

1. `Agrego el frontend React del Lab4 en la carpeta frontend/`
2. `Agrego django-cors-headers y habilito CORS para el dominio del frontend`
3. `Agrego variable de entorno VITE_API_URL en el frontend`
4. `Conecto la pantalla de perfil al endpoint real de álbumes con fetch`
5. `Agrego pruebas con TestCase para el modelo y el endpoint de msc_masi`
6. `Agrego pruebas con Jest y React Testing Library para AlbumList`
7. `Preparo settings para producción: variables de entorno, whitenoise y Postgres`
8. `Configuro el despliegue del frontend en Vercel apuntando al backend desplegado`

> Consejo: repartan los commits entre los integrantes (cada uno desde su cuenta) para que se vea el trabajo grupal en el historial.
