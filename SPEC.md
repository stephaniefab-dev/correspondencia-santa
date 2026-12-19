# SPEC — La Correspondencia de Santa

## 1. Objetivo

**La Correspondencia de Santa** es una aplicación web navideña en español que permite a cualquier persona escribir una carta dirigida a Santa Claus, enviarla al "Polo Norte" y recibir de inmediato una respuesta personalizada en formato de postal, además de consultar las cartas enviadas recientemente en un buzón compartido.

La aplicación está diseñada con una arquitectura modular y lista para desplegarse como contenedor en **Google Cloud Run**.

---

## 2. Stack técnico

- **Framework**: Next.js 15 (App Router, salida `standalone`)
- **Lenguaje**: TypeScript (`strict: true`)
- **UI y estilos**: React 19 + Tailwind CSS v4 (`@tailwindcss/postcss`)
- **Backend / API**: Route Handlers de Next.js (`src/app/api/carta/route.ts`)
- **Contenedorización y despliegue**: Docker (multi-etapa sobre `node:20-alpine`, puerto `8080`, host `0.0.0.0`) y Google Cloud Run

---

## 3. Funcionalidades

### Formulario de envío (panel izquierdo)
- Tres campos obligatorios: **Tu nombre** (máximo 80 caracteres), **Tu ciudad** (máximo 80 caracteres) y **Tu carta para Santa** (máximo 500 caracteres con contador en vivo).
- **Chips de sugerencias rápidas** (*✨ Buen comportamiento*, *💻 Paz y buen Wi-Fi*, *🦌 Saludos a DevOps*, *🎀 Un gadget o sorpresa*) que insertan o complementan texto en la carta respetando el límite de 500 caracteres.
- Validación tanto en cliente como en servidor (`POST /api/carta`), mostrando mensajes de error claros si falta algún campo o se excede el límite de longitud.
- Botón **"Enviar carta al Polo Norte"** con estado deshabilitado durante el envío.

### Postal de Santa (panel derecho, pestaña "Postal de Santa")
- Al enviar el formulario se muestra el estado de carga animado: **"Los elfos están entregando tu carta..."**.
- Una vez recibida la respuesta, se despliega una **postal navideña** con marco clásico de sobre antiguo (franjas diagonales en frambuesa, crema y verde pino), papel interior con pátina suave, matasellos circular (`POLO NORTE • ★ 25 DIC ★ • DEPLOY OK`), estampilla dentada (`Tech Lab`) y líneas sutiles de papel de carta.
- El mensaje del **Ing. Santa Claus** y la firma **"Ing. Santa Claus, Polo Norte"** se muestran con tipografía manuscrita sobre el papel, acompañados por una cita con la carta enviada.

### Estética y ambiente visual (girly tech)
- Paleta **girly tech** en **frambuesa/rosa oscuro** (`#9d174d`, `#be185d`), **rosa empolvado** (`#fce7f3`, `#fbf0f4`), **verde pino** (`#0f5132`) y **dorado champán** (`#c0843d`) con retícula de puntos sutil y alto contraste (`#2a1829`).
- Etiquetas en tipografía monoespaciada (`NorthPoleOS v2.0`, `CTO Santa: online`, `POST`, `200 OK • Correo Aéreo Polo Norte`, `node: polo-norte-01`).
- Animación sutil de **nieve cayendo** (`❄` con sombra suave) en segundo plano (`pointer-events-none`), optimizada por GPU (`translate3d`), con menor cantidad de copos en celular y desactivada automáticamente si el dispositivo tiene `prefers-reduced-motion`.

### Cartas recientes (panel derecho, pestaña "Cartas recientes")
- Al cargar la página se consulta `GET /api/carta` para mostrar el historial de cartas almacenadas en el servidor.
- Cada nueva carta enviada se agrega al inicio de la lista sin recargar la página.
- Desde cada tarjeta de la lista es posible abrir su postal correspondiente mediante **"Ver postal de Santa →"**.

---

## 4. Estructura de archivos

```text
correspondencia-santa/
├── public/
│   └── .gitkeep                 # Marcador para carpeta de archivos estáticos en Docker
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── carta/
│   │   │       └── route.ts     # Endpoints GET y POST /api/carta con validaciones
│   │   ├── globals.css          # Tailwind CSS v4, papel antiguo, marco vintage y nieve CSS
│   │   ├── layout.tsx           # Layout raíz, idioma "es" y metadatos
│   │   └── page.tsx             # Interfaz principal de dos paneles (formulario + buzón)
│   └── lib/
│       ├── santa.ts             # Función generarRespuesta({ nombre, ciudad, carta })
│       └── store.ts             # Lista en memoria del servidor (máx. 50 cartas recientes)
├── .dockerignore                # Excluye node_modules, .next, .git y .env*
├── .gcloudignore                # Excluye archivos innecesarios al desplegar en GCP
├── .gitignore                   # Exclusiones estándar de Next.js y .env*
├── Dockerfile                   # Build multi-etapa para Cloud Run (0.0.0.0:8080)
├── next.config.ts               # Configuración con output: "standalone"
├── package.json                 # Dependencias y scripts (dev, build, start, lint)
├── postcss.config.mjs           # Plugin @tailwindcss/postcss
├── SPEC.md                      # Especificación técnica del proyecto
└── tsconfig.json                # Configuración TypeScript con alias @/*
```

---

## 5. Cómo correr en local

### Requisitos previos
- Node.js (probado con v26.15.0; compatible con Node 20+)
- npm

> **Nota para Windows PowerShell**: si la política de ejecución bloquea `npm.ps1`, utiliza `npm.cmd` en lugar de `npm`.

### Pasos
1. Instalar dependencias:
   ```powershell
   npm.cmd install
   ```
2. Iniciar el servidor de desarrollo:
   ```powershell
   npm.cmd run dev
   ```
3. Abrir en el navegador: `http://localhost:3000`.

### Compilar y probar el build de producción (`standalone`)
```powershell
npm.cmd run build
$env:PORT = "8080"
$env:HOSTNAME = "0.0.0.0"
node .next/standalone/server.js
```

---

## 6. Cómo desplegar en Cloud Run

El proyecto incluye `output: "standalone"` en `next.config.ts`, un `Dockerfile` multi-etapa configurado para escuchar en `0.0.0.0:8080` con usuario no-root (`nextjs`), y `.dockerignore` / `.gcloudignore`.

### Despliegue directo desde el código fuente
Con Google Cloud SDK (`gcloud`) autenticado y con proyecto/región configurados:

```powershell
gcloud run deploy correspondencia-santa `
  --source . `
  --port 8080 `
  --allow-unauthenticated
```

*(Si prefieres especificar región explícitamente, agrega `--region us-central1` o la región de tu preferencia).*

---

## 7. Decisiones tomadas

- **IA con Gemini en Vertex AI (`@google/genai`) y respaldo local**: `POST /api/carta` usa `GoogleGenAI` con `vertexai: true`, `project: "gdp-event-nkbf6x"`, `location: "global"`, `GEMINI_MODEL = "gemini-3.8-flash"` y `maxOutputTokens: 2048` (para evitar truncamiento por tokens de razonamiento), con la personalidad humorística de **Ing. Santa Claus**. Si Vertex AI falla, registra el error y usa las plantillas de respaldo de `src/lib/santa.ts`.
- **Persistencia permanente en Cloud Firestore (`@google-cloud/firestore`)**: Cada carta se guarda con `ADC` en la colección `cartas` incluyendo `nivel_espiritu_navideno` (1–10) y `createdAt: FieldValue.serverTimestamp()`. `GET /api/cartas` (`force-dynamic`) devuelve las 20 más recientes para la pestaña **Cartas recientes**. Si Firestore falla al guardar, el error se registra en logs pero el usuario recibe igual la respuesta de Santa.
- **Fuentes del sistema (incluyendo manuscrita) en lugar de Google Fonts**: Se configuraron pilas de fuentes locales/del sistema en `src/app/layout.tsx` y `src/app/globals.css` (incluida `--font-handwriting` para la postal) para que `next build` compile sin requerir acceso a internet en tiempo de compilación.
- **Nieve en CSS puro**: Se implementó la nieve cayendo únicamente con CSS y `will-change: transform` en lugar de librerías de partículas en JavaScript o `<canvas>`, cuidando el rendimiento en dispositivos móviles y la legibilidad del contenido.
- **Salida `standalone` en Next.js**: Reduce el tamaño de la imagen final en Docker al empaquetar únicamente lo necesario para ejecutar `node server.js`.

---

## 8. Pendientes

- **Moderación y control de abuso**: Agregar filtrado básico de contenido y limitación de tasa (*rate limiting*) para proteger el endpoint público en Cloud Run.
- **Pruebas automatizadas**: Añadir pruebas unitarias/E2E para la validación del formulario, `calcularEspirituNavideno()` y las rutas `/api/carta` y `/api/cartas`.
