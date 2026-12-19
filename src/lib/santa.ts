export interface CartaInput {
  nombre: string;
  ciudad: string;
  carta: string;
}

type PlantillaRespuesta = (datos: CartaInput) => string;

const PLANTILLAS_SANTA: PlantillaRespuesta[] = [
  ({ nombre, ciudad }) =>
    `¡Hola, ${nombre}! ✨\n\n` +
    `¡Gracias totales por tu carta desde ${ciudad}! Tu mensaje acaba de entrar por nuestra API del Polo Norte con latencia cero y pasó directo al tablero principal mientras yo me tomaba un chocolate caliente revisando los logs de Navidad.\n\n` +
    `Los elfos del equipo DevOps ya hicieron merge de tu petición en la rama principal, Rodolfo terminó de calibrar el GPS cuántico de su nariz roja y el trineo está listo para un deploy sin interrupciones rumbo a ${ciudad}.\n\n` +
    `Con mucho cariño y 99.99% de espíritu navideño,\nIng. Santa Claus, Polo Norte`,

  ({ nombre, ciudad }) =>
    `¡Qué gusto leerte, ${nombre}! 💻🎄\n\n` +
    `Muchas gracias por escribirme desde ${ciudad}. Tu carta llegó con status 200 OK a mi escritorio y nos alegró el sprint a todo el equipo del taller.\n\n` +
    `Aquí los elfos andan en modo full-stack: unos hacen QA de juguetes y otros optimizan la ruta aérea del trineo para evitar tormentas de nieve. Rodolfo ya tiene cargada la batería al 100% y prometió iluminar el cielo de ${ciudad} en la gran noche.\n\n` +
    `¡Feliz compilación de sueños y felices fiestas!\nIng. Santa Claus, Polo Norte`,

  ({ nombre, ciudad }) =>
    `Estimado/a ${nombre} (nodo ${ciudad}): ✨\n\n` +
    `¡Jo, jo, jo! Mil gracias por tu carta. La leí apenas terminó el stand-up diario del Polo Norte y déjame decirte que tu buena vibra ya quedó guardada con backup triple en nuestra nube de deseos.\n\n` +
    `Mientras los elfos automatizan la envoltura de regalos con lazos dorados, yo estoy afinando el algoritmo de entrega del trineo junto a Rodolfo para llegar puntual a ${ciudad}. Nunca pierdas esa curiosidad, esa chispa y las ganas de crear cosas increíbles.\n\n` +
    `Un abrazo en alta disponibilidad,\nIng. Santa Claus, Polo Norte`,

  ({ nombre, ciudad }) =>
    `¡Hey, ${nombre}! 🚀🎀\n\n` +
    `Gracias por enviarme tu carta desde ${ciudad}. Fue el mejor ticket del día en nuestra mesa de ayuda navideña: ¡cero bugs y pura magia!\n\n` +
    `Los elfos acaban de aprobar tu solicitud en producción y Rodolfo ya sincronizó la telemetría del trineo para volar directo hacia ${ciudad}. Sigue brillando, cuidando a quienes quieres y disfrutando cada pequeño logro del año.\n\n` +
    `Con afecto, café y código festivo,\nIng. Santa Claus, Polo Norte`,
];

/**
 * Genera una respuesta cálida, moderna y divertida de Santa Claus (Ing. en Sistemas)
 * a partir de los datos de la carta.
 *
 * Nota de arquitectura: esta función es el único punto de generación de respuestas.
 * Para integrar un modelo de IA en el futuro, basta con reemplazar su implementación
 * (convirtiéndola en async si es necesario) sin modificar el resto de la aplicación.
 */
export function generarRespuesta({ nombre, ciudad, carta }: CartaInput): string {
  const nombreLimpio = nombre.trim();
  const ciudadLimpia = ciudad.trim();
  const semilla =
    nombreLimpio.length +
    ciudadLimpia.length +
    carta.trim().length +
    Math.floor(Math.random() * PLANTILLAS_SANTA.length);

  const indice = semilla % PLANTILLAS_SANTA.length;
  return PLANTILLAS_SANTA[indice]({
    nombre: nombreLimpio,
    ciudad: ciudadLimpia,
    carta: carta.trim(),
  });
}

const PALABRAS_NAVIDENAS = [
  "navidad",
  "santa",
  "rodolfo",
  "elfo",
  "trineo",
  "familia",
  "paz",
  "amor",
  "alegria",
  "alegría",
  "gracias",
  "feliz",
  "estrella",
  "nieve",
  "magia",
];

/**
 * Calcula un puntaje divertido de espíritu navideño (del 1 al 10) a partir del texto de la carta.
 */
export function calcularEspirituNavideno(carta: string): number {
  const texto = carta.toLowerCase();
  let puntos = 6;

  for (const palabra of PALABRAS_NAVIDENAS) {
    if (texto.includes(palabra)) {
      puntos += 1;
    }
  }

  if (texto.includes("!") || texto.includes("¡")) {
    puntos += 1;
  }

  if (carta.trim().length >= 80) {
    puntos += 1;
  }

  return Math.max(1, Math.min(10, puntos));
}
