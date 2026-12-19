# Plan de Implementación: La Correspondencia de Santa

Este plan describe la creación desde cero de la aplicación web **La Correspondencia de Santa** usando **Next.js (App Router)**, **TypeScript** y **Tailwind CSS**, lista para desplegarse en **Google Cloud Run**.

> [!NOTE]
> El directorio del proyecto (`correspondencia-santa`) está vacío actualmente. Además, `node` y `npm` no se encuentran en el `PATH` de la terminal actual, por lo que los archivos base de configuración del proyecto se crearán directamente y la verificación local de compilación dependerá de contar con Node.js o Docker.

---

## 1. Estructura de Archivos Propuesta

```text
correspondencia-santa/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── carta/
│   │   │       └── route.ts        # Endpoints POST y GET
│   │   ├── globals.css             # Estilos globales y Tailwind CSS
│   │   ├── layout.tsx              # Layout raíz, metadatos y tipografía
│   │   └── page.tsx                # Interfaz principal de dos paneles
│   └── lib/
│       ├── santa.ts                # Función generarRespuesta() y plantillas
│       └── store.ts                # Almacenamiento en memoria del servidor
├── .dockerignore
├── .gcloudignore
├── .gitignore
├── Dockerfile                      # Multi-etapa para Cloud Run (0.0.0.0:8080)
├── next.config.ts                  # output: 'standalone'
├── package.json
├── postcss.config.mjs
└── tsconfig.json
```

---

## 2. Configuración Base del Proyecto

- **`package.json`**: Dependencias mínimas de producción (`next`, `react`, `react-dom`) y desarrollo (`typescript`, `@types/node`, `@types/react`, `@types/react-dom`, `tailwindcss`, `@tailwindcss/postcss`). Scripts `dev`, `build` y `start`.
- **`tsconfig.json`**: Configuración estricta de TypeScript para Next.js App Router con alias `@/*` apuntando a `./src/*`.
- **`next.config.ts`**: Configuración con `output: 'standalone'` requerido para empaquetado ligero en Cloud Run.
- **`postcss.config.mjs`** y **`src/app/globals.css`**: Configuración de Tailwind CSS v4 y variables/estilos base con paleta navideña cálida.
- **`src/app/layout.tsx`**: Metadatos en español (`lang="es"`), fuentes de Google (`Fraunces` o `Playfair Display` para encabezados de postal y `Plus Jakarta Sans` / `Inter` para lectura clara) y fondo cálido.

---

## 3. Lógica de Santa y Almacenamiento (`src/lib/`)

### `src/lib/santa.ts`
- Definición del tipo `CartaInput` (`{ nombre: string; ciudad: string; carta: string }`) y `RespuestaSanta`.
- Función `generarRespuesta({ nombre, ciudad, carta }: CartaInput): string` (síncrona, limpia y fácil de reemplazar en el futuro por una llamada a un modelo de IA como Gemini).
- Incluirá **múltiples plantillas en español** cálidas y festivas (seleccionadas de forma determinista o aleatoria) que:
  - Se dirijan por su `nombre` y mencionen su `ciudad`.
  - Hagan referencia a los elfos, a Rodolfo o al trineo.
  - Agradezcan explícitamente la carta recibida.

### `src/lib/store.ts`
- Lista en memoria del servidor (anclada a `globalThis` para sobrevivir recargas en modo desarrollo) que almacena las cartas enviadas (`id`, `nombre`, `ciudad`, `carta`, `respuesta`, `fechaISO`) con un límite razonable de elementos recientes (p. ej. últimos 50 registros) ordenados del más reciente al más antiguo.

---

## 4. Backend API (`src/app/api/carta/route.ts`)

- **`POST /api/carta`**:
  - Parsea el cuerpo JSON (`nombre`, `ciudad`, `carta`).
  - Valida que los 3 campos sean cadenas de texto no vacías tras aplicar `.trim()`.
  - Valida que `carta` no exceda los **500 caracteres** (y límites razonables para nombre/ciudad). Si falla, responde `400 Bad Request` con un mensaje descriptivo en español.
  - Invoca `generarRespuesta({ nombre, ciudad, carta })`.
  - Guarda el registro en la lista en memoria y responde `201 Created` con el registro completo (incluyendo la respuesta de Santa).
- **`GET /api/carta`**:
  - Devuelve `200 OK` con `{ cartas: [...] }` conteniendo las cartas recientes para la pestaña **"Cartas recientes"**.

---

## 5. Interfaz Principal (`src/app/page.tsx`)

Diseño responsivo en **dos paneles** (`grid-cols-1 lg:grid-cols-12`):

- **Panel izquierdo — Formulario de Carta**:
  - Campos:
    1. `"Tu nombre"`
    2. `"Tu ciudad"`
    3. `"Tu carta para Santa"` (textarea con contador en vivo `X / 500` caracteres).
  - **Chips de sugerencias rápidas**: Botones tipo chip con ideas navideñas (ej. *"Pedir paz y alegría para mi familia"*, *"Contar cómo me porté este año"*, *"Preguntar por Rodolfo y los elfos"*) que rellenan o complementan el campo de la carta.
  - Botón principal **"Enviar carta al Polo Norte"** con estado deshabilitado durante el envío y manejo claro de errores de validación.

- **Panel derecho — Buzón Postal Navideño**:
  - Dos pestañas accesibles: **"Postal de Santa"** y **"Cartas recientes"**.
  - En **"Postal de Santa"**:
    - Estado inicial acogedor invitando a escribir la primera carta.
    - Estado de carga animado al enviar: **"Los elfos están entregando tu carta..."**.
    - Tarjeta en formato de **postal navideña** (borde tipo correo aéreo / sello del Polo Norte, saludo personalizado, cuerpo de la respuesta y firma de Santa Claus).
  - En **"Cartas recientes"**:
    - Carga inicial vía `GET /api/carta` y actualización automática al enviar una carta.
    - Lista legible con nombre, ciudad, fecha relativa/corta, extracto de la carta y vista rápida o desplegable de la respuesta de Santa.

- **Estética y Accesibilidad**:
  - Paleta cálida de alto contraste (crema/pergamino `#FDF8F0`, rojo navideño `#9B1C1C`, verde pino `#14532D`, acentos dorados `#B45309`, texto oscuro `#1F2937`).
  - Totalmente adaptable a pantallas móviles.

---

## 6. Configuración para Google Cloud Run

- **`Dockerfile`** (multi-etapa):
  1. `deps`: Instala dependencias con `npm ci` (o `npm install` si no hay lockfile).
  2. `builder`: Copia el código y ejecuta `npm run build` generando `.next/standalone`.
  3. `runner`: Imagen `node:20-alpine` con usuario sin privilegios (`nextjs`), copia `.next/standalone`, `.next/static` y `public` (si aplica), expone `8080`, define `ENV PORT=8080` y `ENV HOSTNAME="0.0.0.0"`, y arranca con `CMD ["node", "server.js"]`.
- **`.dockerignore` y `.gcloudignore`**: Excluyen `node_modules`, `.next`, `.git`, `.env*`, logs y archivos de prueba/IDE.
- **`.gitignore`**: Estándar de Next.js excluyendo `node_modules`, `.next`, `out`, `.env*`, etc.

---

## 7. Verificación Posterior a la Implementación

Una vez que apruebes este plan y creemos los archivos:
1. Si `node`/`npm` o `docker` están disponibles en el sistema, ejecutaremos `npm install`, `npm run build` y pruebas de los endpoints `POST` y `GET` en `/api/carta`.
2. Si no están en el `PATH` actual, te dejaré los comandos exactos para validar localmente y desplegar en Google Cloud Run (`gcloud run deploy`).
