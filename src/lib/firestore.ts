import { Firestore } from "@google-cloud/firestore";

export const CARTAS_COLLECTION = "cartas";

export interface CartaPublica {
  id: string;
  nombre: string;
  ciudad: string;
  respuesta: string;
  createdAt: string | null;
  nivel_espiritu_navideno?: number | null;
}

let dbInstance: Firestore | null = null;

/**
 * Inicializa Firestore de forma perezosa usando Application Default Credentials (ADC).
 * Solo se instancia en tiempo de ejecución en el servidor.
 */
export function getFirestore(): Firestore {
  if (!dbInstance) {
    dbInstance = new Firestore({
      projectId: process.env.GOOGLE_CLOUD_PROJECT || "gdp-event-nkbf6x",
    });
  }
  return dbInstance;
}
