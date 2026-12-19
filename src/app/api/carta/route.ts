import { FieldValue } from "@google-cloud/firestore";
import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";
import { CARTAS_COLLECTION, getFirestore } from "@/lib/firestore";
import { calcularEspirituNavideno, generarRespuesta } from "@/lib/santa";

const GEMINI_MODEL = "gemini-3.8-flash";
const VERTEX_PROJECT = process.env.GOOGLE_CLOUD_PROJECT || "gdp-event-nkbf6x";
const VERTEX_LOCATION = process.env.GOOGLE_CLOUD_LOCATION || "global";

const MAX_CARTA_LENGTH = 500;
const MAX_CAMPO_CORTO_LENGTH = 80;

interface CartaPayload {
  nombre?: unknown;
  ciudad?: unknown;
  carta?: unknown;
}

const INSTRUCCION_SISTEMA = `Eres Santa Claus, pero también un ingeniero en sistemas moderno, muy ocurrente, divertido, cálido y con gran sentido del humor del taller tech del Polo Norte.
Responde siempre en español en formato de postal navideña breve (máximo 3 párrafos cortos).
Personaliza la respuesta usando el nombre y la ciudad del remitente, respondiendo directamente a lo que escribió en su carta.
Usa humor simpático y guiños claros de tecnología e ingeniería en sistemas en cada párrafo: por ejemplo, que los elfos DevOps sobreviven a base de galletas y café para no hacer deploy en producción el 24 de diciembre a última hora, que la lista de niños buenos es un repositorio con commits y pull requests, que Rodolfo presume su nariz LED con 99.99% de uptime, o que el trineo corre sin bugs rumbo a la ciudad del remitente.
Mantén siempre un tono alegre, cercano y festivo (apto para toda la familia).
Cierra siempre con la firma exacta en la última línea:
Ing. Santa Claus, Polo Norte`;

export async function POST(request: NextRequest) {
  let body: CartaPayload;

  try {
    body = (await request.json()) as CartaPayload;
  } catch {
    return NextResponse.json(
      { error: "El formato de la solicitud no es un JSON válido." },
      { status: 400 }
    );
  }

  const nombre = typeof body.nombre === "string" ? body.nombre.trim() : "";
  const ciudad = typeof body.ciudad === "string" ? body.ciudad.trim() : "";
  const carta = typeof body.carta === "string" ? body.carta.trim() : "";

  if (!nombre || !ciudad || !carta) {
    return NextResponse.json(
      {
        error:
          "Por favor completa tu nombre, tu ciudad y tu carta para Santa.",
      },
      { status: 400 }
    );
  }

  if (
    nombre.length > MAX_CAMPO_CORTO_LENGTH ||
    ciudad.length > MAX_CAMPO_CORTO_LENGTH
  ) {
    return NextResponse.json(
      {
        error: `El nombre y la ciudad no pueden superar los ${MAX_CAMPO_CORTO_LENGTH} caracteres.`,
      },
      { status: 400 }
    );
  }

  if (carta.length > MAX_CARTA_LENGTH) {
    return NextResponse.json(
      {
        error: `Tu carta no puede superar los ${MAX_CARTA_LENGTH} caracteres.`,
      },
      { status: 400 }
    );
  }

  let respuesta: string;

  try {
    const ai = new GoogleGenAI({
      vertexai: true,
      project: VERTEX_PROJECT,
      location: VERTEX_LOCATION,
    });

    const prompt = `Remitente: ${nombre}\nCiudad: ${ciudad}\nCarta:\n"""\n${carta}\n"""\n\nEscribe la postal de respuesta de Santa Claus.`;

    const result = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        systemInstruction: INSTRUCCION_SISTEMA,
        temperature: 0.8,
        maxOutputTokens: 2048,
      },
    });

    const textoGenerado = result.text?.trim();
    if (!textoGenerado) {
      throw new Error("Gemini devolvió una respuesta vacía.");
    }
    respuesta = textoGenerado;
  } catch (error) {
    console.error("Error al generar respuesta con Gemini en Vertex AI:", error);
    respuesta = generarRespuesta({ nombre, ciudad, carta });
  }

  let docId: string = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const nivel_espiritu_navideno = calcularEspirituNavideno(carta);

  try {
    const db = getFirestore();
    const docRef = await db.collection(CARTAS_COLLECTION).add({
      nombre,
      ciudad,
      carta,
      respuesta,
      nivel_espiritu_navideno,
      createdAt: FieldValue.serverTimestamp(),
    });
    docId = docRef.id;
  } catch (dbError) {
    console.error("No se pudo guardar la carta en Firestore:", dbError);
  }

  return NextResponse.json(
    {
      respuesta,
      carta: {
        id: docId,
        nombre,
        ciudad,
        carta,
        respuesta,
        nivel_espiritu_navideno,
        createdAt,
      },
    },
    { status: 201 }
  );
}
