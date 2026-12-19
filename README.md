# La Correspondencia de Santa — Guía Completa desde Cero

Manual autosuficiente para construir, entender, probar y desplegar **La Correspondencia de Santa** desde una carpeta vacía hasta producción en **Google Cloud Run**, usando **Next.js (App Router)**, **TypeScript**, **Tailwind CSS v4**, **Gemini en Vertex AI (`@google/genai`)** y **Cloud Firestore (`@google-cloud/firestore`)**.

## Información de Producción

- **URL en producción:** https://correspondencia-santa-858239879915.us-central1.run.app
- **Servicio de datos:** Cloud Firestore (modo Native, colección `cartas`)
- **System Prompt (`INSTRUCCION_SISTEMA` en `src/app/api/carta/route.ts`):**

```text
Eres Santa Claus, pero también un ingeniero en sistemas moderno, muy ocurrente, divertido, cálido y con gran sentido del humor del taller tech del Polo Norte.
Responde siempre en español en formato de postal navideña breve (máximo 3 párrafos cortos).
Personaliza la respuesta usando el nombre y la ciudad del remitente, respondiendo directamente a lo que escribió en su carta.
Usa humor simpático y guiños claros de tecnología e ingeniería en sistemas en cada párrafo: por ejemplo, que los elfos DevOps sobreviven a base de galletas y café para no hacer deploy en producción el 24 de diciembre a última hora, que la lista de niños buenos es un repositorio con commits y pull requests, que Rodolfo presume su nariz LED con 99.99% de uptime, o que el trineo corre sin bugs rumbo a la ciudad del remitente.
Mantén siempre un tono alegre, cercano y festivo (apto para toda la familia).
Cierra siempre con la firma exacta en la última línea:
Ing. Santa Claus, Polo Norte
```

---

## 1. Requisitos previos

1. **Node.js 20+** (probado con `v26.15.0`) y **npm**.
2. **Google Cloud SDK (`gcloud`)** instalado y autenticado (`gcloud.cmd auth login`).
3. Una cuenta de Google Cloud con facturación habilitada para usar **Cloud Run**, **Cloud Build**, **Vertex AI** y **Cloud Firestore**.

### Problema común en Windows PowerShell (`*.ps1` deshabilitados)
Si al ejecutar `npm` o `gcloud` ves un error de `PSSecurityException` (`la ejecución de scripts está deshabilitada`), tienes dos opciones:
- **Opción A (sin cambiar políticas del sistema):** usa `npm.cmd` y `gcloud.cmd` en lugar de `npm` y `gcloud`.
- **Opción B (habilitar para tu usuario una sola vez):**
  ```powershell
  Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
  ```
  - `-ExecutionPolicy RemoteSigned`: permite ejecutar scripts locales (como `npm.ps1` y `gcloud.ps1`) y exige firma digital en scripts descargados de internet.
  - `-Scope CurrentUser`: aplica el cambio solo a tu usuario de Windows (no requiere permisos de administrador).

---

## 2. Estructura completa del proyecto

```text
correspondencia-santa/
├── public/
│   └── .gitkeep                 # Necesario para que COPY public en Docker no falle
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── carta/
│   │   │   │   └── route.ts     # POST: valida, llama a Gemini (Vertex AI) y guarda en Firestore
│   │   │   └── cartas/
│   │   │       └── route.ts     # GET (force-dynamic): lee las 20 cartas más recientes de Firestore
│   │   ├── globals.css          # Tailwind v4, fondo girly tech, marco postal vintage y nieve CSS
│   │   ├── layout.tsx           # Layout raíz, lang="es", fuentes del sistema (offline-safe)
│   │   └── page.tsx             # Interfaz de 2 paneles: formulario + Postal de Santa + Cartas recientes
│   └── lib/
│       ├── firestore.ts         # Cliente lazy de Firestore con ADC (sin API keys ni JSON)
│       └── santa.ts             # Plantillas de respaldo (Ing. Santa Claus) + calcularEspirituNavideno()
├── .dockerignore                # Excluye node_modules, .next, .git y .env* al construir imagen Docker
├── .gcloudignore                # Excluye archivos innecesarios al subir código fuente a Cloud Build
├── .gitignore                   # Exclusiones estándar de Next.js y .env*
├── Dockerfile                   # Build multi-etapa para Cloud Run (0.0.0.0:8080, usuario no-root)
├── next.config.ts               # output: "standalone"
├── package.json                 # Dependencias y scripts
├── postcss.config.mjs           # Plugin @tailwindcss/postcss para Tailwind v4
├── README.md                    # Esta guía completa
├── SPEC.md                      # Especificación técnica
└── tsconfig.json                # TypeScript estricto con alias @/* -> ./src/*
```

---

## 3. Cómo armar el proyecto desde cero (archivo por archivo)

### Paso A: Crear carpeta e instalar dependencias
```powershell
mkdir correspondencia-santa
cd correspondencia-santa
```

Crea `package.json` con:
- **Producción:** `next`, `react`, `react-dom`, `@google/genai`, `@google-cloud/firestore`.
- **Desarrollo:** `typescript`, `tailwindcss`, `@tailwindcss/postcss`, `@types/node`, `@types/react`, `@types/react-dom`.

Luego instala todo:
```powershell
npm.cmd install
```
- **Qué hace:** descarga todas las dependencias listadas en `package.json` dentro de `node_modules/` y genera `package-lock.json` para que las versiones sean reproducibles en local y en Docker.

### Paso B: Archivos de configuración y Cloud Run
1. **`next.config.ts`**: define `output: "standalone"`.
   - **Por qué:** Next.js genera en `.next/standalone` un servidor Node.js mínimo (`server.js`) con solo las dependencias necesarias, reduciendo drásticamente el tamaño del contenedor en Cloud Run.
2. **`tsconfig.json`**: habilita `strict: true` y el alias `"@/*": ["./src/*"]`.
3. **`postcss.config.mjs`**: activa `"@tailwindcss/postcss": {}` para compilar Tailwind CSS v4.
4. **`Dockerfile`** (3 etapas):
   - `deps`: instala dependencias (`npm ci` si hay `package-lock.json`, o `npm install`).
   - `builder`: copia el código y ejecuta `npm run build`.
   - `runner`: usa `node:20-alpine`, crea el usuario sin privilegios `nextjs`, copia `.next/standalone`, `.next/static` y `public`, define `ENV PORT=8080` y `ENV HOSTNAME="0.0.0.0"`, expone el puerto `8080` y ejecuta `CMD ["node", "server.js"]`.
5. **`.dockerignore`**, **`.gcloudignore`** y **`.gitignore`**: excluyen `node_modules`, `.next`, `.git` y cualquier `.env*` para evitar subir archivos pesados o secretos.
6. **`public/.gitkeep`**: archivo vacío para asegurar que la carpeta `public/` exista durante `COPY --from=builder /app/public ./public` en el `Dockerfile`.

### Paso C: Lógica de negocio y conexión a Google Cloud (`src/lib/`)
1. **`src/lib/santa.ts`**:
   - **`generarRespuesta({ nombre, ciudad, carta })`**: contiene 4 plantillas en español con la personalidad de **Santa Ingeniero en Sistemas** (elfos DevOps/QA, GPS cuántico de Rodolfo, `200 OK`, deploy del trineo, firma `Ing. Santa Claus, Polo Norte`). Sirve como respaldo automático si Gemini no está disponible (por ejemplo, en local sin credenciales).
   - **`calcularEspirituNavideno(carta)`**: calcula un puntaje del `1` al `10` buscando palabras navideñas (`navidad`, `santa`, `rodolfo`, `elfo`, `familia`, `paz`, `gracias`, etc.), signos de exclamación y extensión de la carta.
2. **`src/lib/firestore.ts`**:
   - **`getFirestore()`**: inicializa `new Firestore({ projectId: process.env.GOOGLE_CLOUD_PROJECT || "gdp-event-nkbf6x" })` de forma perezosa (solo cuando llega una petición en tiempo de ejecución, no durante `next build`).
   - Usa **Application Default Credentials (ADC)**: en Cloud Run toma automáticamente la identidad de la cuenta de servicio asignada, sin API keys ni archivos JSON.

### Paso D: Endpoints API (`src/app/api/`)
1. **`src/app/api/carta/route.ts` (`POST`)**:
   - Define arriba las constantes `GEMINI_MODEL = "gemini-3.8-flash"`, `VERTEX_PROJECT` (`gdp-event-nkbf6x`) y `VERTEX_LOCATION = "global"`.
   - Valida que `nombre` (≤80), `ciudad` (≤80) y `carta` (≤500) no estén vacíos; si fallan, responde `400`.
   - Dentro de `POST`, instancia `new GoogleGenAI({ vertexai: true, project: VERTEX_PROJECT, location: VERTEX_LOCATION })` y llama a `ai.models.generateContent(...)` con `maxOutputTokens: 2048` (evita truncamientos por tokens internos de razonamiento) y la instrucción de sistema humorística de **Ing. Santa Claus**. Si falla, registra `console.error` y usa `generarRespuesta(...)`.
   - Calcula `nivel_espiritu_navideno = calcularEspirituNavideno(carta)`.
   - Dentro de un `try/catch` independiente, guarda en la colección `cartas` de Firestore los campos: `nombre`, `ciudad`, `carta`, `respuesta`, `nivel_espiritu_navideno` y `createdAt: FieldValue.serverTimestamp()`. Si Firestore falla, registra `console.error` pero **devuelve igualmente** `201` con `{ respuesta, carta }`.
2. **`src/app/api/cartas/route.ts` (`GET`)**:
   - Declara `export const dynamic = "force-dynamic";` para que Next.js no cachee la respuesta en build time.
   - Consulta `db.collection("cartas").orderBy("createdAt", "desc").limit(20).get()`.
   - Devuelve `{ cartas }` exponiendo solo: `id`, `nombre`, `ciudad`, `respuesta`, `nivel_espiritu_navideno` y `createdAt` (en formato ISO).

### Paso E: Interfaz visual (`src/app/`)
1. **`src/app/layout.tsx`**: configura `lang="es"` y metadatos sin importar `next/font/google` (evita errores de red durante `next build` en entornos sin acceso externo).
2. **`src/app/globals.css`**:
   - Define `--font-handwriting` con fuentes manuscritas del sistema (`Segoe Script`, `Lucida Handwriting`, `Bradley Hand`, `Brush Script MT`, `cursive`).
   - `.girly-tech-bg`: fondo en rosa empolvado, crema y dorado champán con retícula de puntos sutil.
   - `.postcard-vintage-frame` y `.postcard-vintage-paper`: marco clásico de sobre antiguo en frambuesa, crema y verde pino con pátina interior.
   - `.stamp-serrated` y `.postcard-lined-paper`: estampilla dentada y líneas de papel de carta.
   - `.snowflake` + `@keyframes snowfall`: copos `❄` animados en GPU (`translate3d`), desactivados con `prefers-reduced-motion: reduce`.
3. **`src/app/page.tsx`** (`"use client"`):
   - **Panel izquierdo:** formulario con los 3 campos, contador `X/500`, 4 chips de sugerencias rápidas y botón de envío.
   - **Panel derecho:** pestaña **Postal de Santa** (estado de carga `"Los elfos están entregando tu carta..."` y postal manuscrita firmada por `Ing. Santa Claus, Polo Norte`) y pestaña **Cartas recientes** (conectada a `GET /api/cartas`, mostrando la insignia `✨ Espíritu navideño: X/10`).

---

## 4. Comandos desde Terminal y explicación detallada

### A. Desarrollo y compilación local
```powershell
npm.cmd run dev
```
- **Qué hace:** levanta el servidor de desarrollo de Next.js con recarga en caliente en `http://localhost:3000`. Si el puerto `3000` está ocupado, Next.js usará `3001`, `3002`, etc.

```powershell
npm.cmd run build
```
- **Qué hace:** compila la aplicación para producción, verifica tipos TypeScript y reglas de lint, valida rutas estáticas vs dinámicas (`/api/carta` y `/api/cartas` como `ƒ Dynamic`) y genera `.next/standalone`.

### B. Liberar puertos locales en Windows (si `3000` quedó ocupado)
```powershell
Get-NetTCPConnection -LocalPort 3000,3001,3002,3003 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { $proc = Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue; [PSCustomObject]@{ Port = $_.LocalPort; PID = $_.LocalPort; ProcessPID = $_.OwningProcess; Name = $proc.ProcessName } }
```
- **Qué hace:** lista qué procesos están escuchando (`-State Listen`) en los puertos `3000` a `3003` junto con su `PID` y nombre (`node`).

```powershell
Stop-Process -Id <PID> -Force
```
- **Qué hace:** detiene el proceso `node` viejo que ocupaba el puerto `3000` para que `npm.cmd run dev` vuelva a abrir en `3000`.

### C. Configuración de Google Cloud (`gcloud.cmd`)
```powershell
gcloud.cmd projects list --format="table(projectId,name,projectNumber,lifecycleState)"
```
- **Qué hace:** lista tus proyectos activos en Google Cloud mostrando su `projectId` (ej. `gdp-event-nkbf6x`) y `projectNumber` (ej. `858239879915`).

```powershell
gcloud.cmd config set project gdp-event-nkbf6x
```
- **Qué hace:** define `gdp-event-nkbf6x` como proyecto activo por defecto para los siguientes comandos `gcloud`.

```powershell
gcloud.cmd services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com aiplatform.googleapis.com firestore.googleapis.com
```
- **Qué hace:** habilita en el proyecto las 5 APIs necesarias:
  - `run.googleapis.com`: Cloud Run.
  - `cloudbuild.googleapis.com`: compilación de la imagen Docker en la nube.
  - `artifactregistry.googleapis.com`: almacenamiento de imágenes de contenedor.
  - `aiplatform.googleapis.com`: Vertex AI (para Gemini).
  - `firestore.googleapis.com`: Cloud Firestore.

### D. Cuenta de servicio y permisos IAM
```powershell
gcloud.cmd run services describe correspondencia-santa --region us-central1 --project gdp-event-nkbf6x --format="value(spec.template.spec.serviceAccountName)"
```
- **Qué hace:** consulta qué cuenta de servicio ejecuta el contenedor en Cloud Run. En este proyecto devuelve `858239879915-compute@developer.gserviceaccount.com`.

```powershell
gcloud.cmd projects add-iam-policy-binding gdp-event-nkbf6x --member="serviceAccount:858239879915-compute@developer.gserviceaccount.com" --role="roles/aiplatform.user"
```
- **Qué hace:** otorga permiso al contenedor de Cloud Run (`serviceAccount:...`) para invocar modelos de Gemini en Vertex AI sin usar API keys. *(Importante: usar `serviceAccount:`, nunca `user:` para cuentas de servicio, ni `serviceAccount:` para correos `@gmail.com`).*

```powershell
gcloud.cmd projects add-iam-policy-binding gdp-event-nkbf6x --member="serviceAccount:858239879915-compute@developer.gserviceaccount.com" --role="roles/datastore.user"
```
- **Qué hace:** otorga permiso al contenedor de Cloud Run para leer y escribir documentos en Cloud Firestore usando ADC.

### E. Despliegue y control de acceso en Cloud Run
```powershell
gcloud.cmd run deploy correspondencia-santa --source . --region us-central1 --port 8080 --allow-unauthenticated
```
- **Qué hace:**
  - `--source .`: empaqueta el directorio actual (respetando `.gcloudignore`), lo sube a Cloud Build y construye la imagen usando el `Dockerfile`.
  - `--region us-central1`: despliega el servicio en Iowa (`us-central1`).
  - `--port 8080`: indica a Cloud Run en qué puerto escucha `node server.js`.
  - `--allow-unauthenticated`: agrega `allUsers` con `roles/run.invoker` para que cualquiera pueda abrir la web.

```powershell
# Pausar acceso público (devuelve 403 Forbidden tras propagarse en ~15-30s)
gcloud.cmd run services remove-iam-policy-binding correspondencia-santa --region us-central1 --member="allUsers" --role="roles/run.invoker"

# Reabrir acceso público (devuelve 200 OK)
gcloud.cmd run services add-iam-policy-binding correspondencia-santa --region us-central1 --member="allUsers" --role="roles/run.invoker"
```

---

## 5. Paso a paso con Antigravity y Google Cloud Console (Interfaz Gráfica)

### A. Cómo replicarlo pidiéndoselo a Antigravity por fases
1. **Fase 1 — Base + Cloud Run:** *"Crea la app La Correspondencia de Santa en Next.js App Router, TypeScript y Tailwind con diseño en dos paneles, endpoint `/api/carta` en memoria y Dockerfile `standalone` en el puerto 8080. Muéstrame el plan antes de editar."*
2. **Fase 2 — Diseño e identidad:** *"Actualiza la paleta con toques girly tech, nieve CSS sutil optimizada para móvil, postal con marco vintage y tipografía manuscrita, y cambia a Santa por un Ing. en Sistemas en `src/lib/santa.ts`."*
3. **Fase 3 — Conectar Gemini (Vertex AI):** *"Consulta con el servidor MCP de Google Cloud mi proyecto activo y APIs habilitadas. Actualiza `src/app/api/carta/route.ts` para usar `@google/genai` con `vertexai: true` (sin API keys), `location: 'global'` y `GEMINI_MODEL = 'gemini-3.8-flash'` instanciado dentro de `POST`."*
4. **Fase 4 — Conectar Firestore + Reto:** *"Usa `@google-cloud/firestore` con ADC para guardar cada carta en la colección `cartas` (con `createdAt` serverTimestamp y `nivel_espiritu_navideno` del 1 al 10), crea `GET /api/cartas` con `force-dynamic` y conéctalo a Cartas recientes. Si Firestore falla, registra el error y devuelve igual la respuesta."*
5. **Fase 5 — Verificación:** *"Ejecuta `npm.cmd run build` y verifica el estado de la revisión en Cloud Run."*

### B. Configuración desde la Interfaz Gráfica (Google Cloud Console)
1. **Seleccionar proyecto:** entra a [console.cloud.google.com](https://console.cloud.google.com/) y elige **`gdp-event-nkbf6x`** en el selector superior.
2. **Habilitar APIs y crear Firestore:**
   - Ve a **APIs y servicios → Biblioteca** y habilita **Vertex AI API** y **Cloud Firestore API**.
   - Ve a **Firestore → Bases de datos** y confirma que existe una base de datos en **modo Nativo** (si no existe, créala en `us-central1` o multi-región).
3. **Ver la cuenta de servicio de Cloud Run:**
   - Ve a **Cloud Run → `correspondencia-santa` → pestaña Seguridad** y verifica que **Cuenta de servicio** sea `858239879915-compute@developer.gserviceaccount.com`.
4. **Asignar roles IAM:**
   - Ve a **IAM y administración → IAM**, busca `858239879915-compute@developer.gserviceaccount.com`, haz clic en el ícono de editar (lápiz) y añade:
     - **Usuario de Vertex AI** (`roles/aiplatform.user`)
     - **Usuario de Cloud Datastore** (`roles/datastore.user`)
5. **Monitorear en vivo:**
   - **Firestore → Datos → colección `cartas`:** verás cada documento guardado con `nombre`, `ciudad`, `carta`, `respuesta`, `nivel_espiritu_navideno` y `createdAt`.
   - **Cloud Run → `correspondencia-santa` → Logs:** aquí aparecen los `console.error` si alguna llamada a Gemini o Firestore falla.
   - **Cloud Run → `correspondencia-santa` → Seguridad:** te permite activar o pausar el acceso público visualmente.
