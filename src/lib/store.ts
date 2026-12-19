export interface CartaRegistro {
  id: string;
  nombre: string;
  ciudad: string;
  carta: string;
  respuesta: string;
  creadaEn: string;
}

const MAX_CARTAS_RECIENTES = 50;

const globalStore = globalThis as typeof globalThis & {
  __cartasSanta?: CartaRegistro[];
};

function getStore(): CartaRegistro[] {
  if (!globalStore.__cartasSanta) {
    globalStore.__cartasSanta = [];
  }
  return globalStore.__cartasSanta;
}

export function guardarCarta(registro: CartaRegistro): CartaRegistro {
  const store = getStore();
  store.unshift(registro);
  if (store.length > MAX_CARTAS_RECIENTES) {
    store.length = MAX_CARTAS_RECIENTES;
  }
  return registro;
}

export function obtenerCartasRecientes(): CartaRegistro[] {
  return [...getStore()];
}
