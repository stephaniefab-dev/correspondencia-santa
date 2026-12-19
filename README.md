# La Correspondencia de Santa

Aplicación web navideña construida con **Next.js (App Router)**, **TypeScript** y **Tailwind CSS**, desplegada en **Google Cloud Run**. Permite enviar cartas al Polo Norte, recibir una postal personalizada generada con **Gemini en Vertex AI (`@google/genai`)** y consultar las cartas recientes almacenadas en **Cloud Firestore**.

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

## Stack técnico

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4
- **IA:** `@google/genai` (Vertex AI, `gemini-3.8-flash`)
- **Base de datos:** `@google-cloud/firestore` (Application Default Credentials)
- **Despliegue:** Docker (`output: "standalone"`) en Google Cloud Run

## Ejecución local

```bash
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador.
