import { NextResponse } from "next/server";
import {
  CARTAS_COLLECTION,
  type CartaPublica,
  getFirestore,
} from "@/lib/firestore";

// Evita que Next.js cachee la respuesta durante el build
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = getFirestore();
    const snapshot = await db
      .collection(CARTAS_COLLECTION)
      .orderBy("createdAt", "desc")
      .limit(20)
      .get();

    const cartas: CartaPublica[] = snapshot.docs.map((doc) => {
      const data = doc.data();
      const rawCreatedAt = data.createdAt as
        | { toDate?: () => Date }
        | undefined;

      return {
        id: doc.id,
        nombre: typeof data.nombre === "string" ? data.nombre : "Anónimo",
        ciudad: typeof data.ciudad === "string" ? data.ciudad : "",
        respuesta: typeof data.respuesta === "string" ? data.respuesta : "",
        nivel_espiritu_navideno:
          typeof data.nivel_espiritu_navideno === "number"
            ? data.nivel_espiritu_navideno
            : null,
        createdAt: rawCreatedAt?.toDate
          ? rawCreatedAt.toDate().toISOString()
          : null,
      };
    });

    return NextResponse.json({ cartas }, { status: 200 });
  } catch (error) {
    console.error("Error leyendo cartas recientes en Firestore:", error);
    return NextResponse.json(
      { error: "No pudimos abrir el buzón de cartas recientes." },
      { status: 500 }
    );
  }
}
