export const MAX_CARTA_LENGTH = 500;
const MAX_CARTAS_EN_MEMORIA = 50;

export interface CartaInput {
  nombre: string;
  ciudad: string;
  carta: string;
}

export interface CartaRegistro extends CartaInput {
  id: string;
  respuesta: string;
  creadaEn: string;
}

export interface ValidacionCartaResult {
  ok: boolean;
  data?: CartaInput;
  error?: string;
  fieldErrors?: Partial<Record<keyof CartaInput, string>>;
}

type PlantillaSanta = (input: CartaInput) => string;

const PLANTILLAS_SANTA: readonly PlantillaSanta[] = [
  ({ nombre, ciudad }) =>
    `Querido/a ${nombre},

¡Jo, jo, jo! Muchas gracias por tu hermosa carta llegada hoy mismo desde ${ciudad}. Los elfos del taller de correo la recibieron entre risas y tazas de chocolate caliente, y no tardaron en traérmela junto a la chimenea.

Rodolfo ya está practicando sus mejores piruetas en la pista nevada y me aseguró que su nariz brillará con fuerza para guiar el trineo rumbo a ${ciudad} en Nochebuena. Sigue cultivando esa ilusión tan bonita.

Con todo mi cariño navideño,
Santa Claus`,

  ({ nombre, ciudad }) =>
    `Hola ${nombre}, desde el corazón del Polo Norte:

Gracias de corazón por tomarte el tiempo de escribirme esta carta tan especial desde ${ciudad}. Apenas aterrizó en nuestro buzón mágico, los elfos encuadernadores la guardaron en el Gran Libro de los Deseos.

El trineo ya huele a madera recién barnizada y canela, y nuestros fieles renos —con Rodolfo al frente— descansan listos para cruzar el cielo estrellado hacia ${ciudad}. Nunca dejes de creer en la magia de estas fechas.

Un abrazo abrigado junto al fuego,
Santa Claus`,

  ({ nombre, ciudad }) =>
    `Estimado/a ${nombre}:

¡Qué alegría tan grande leer tu carta enviada desde ${ciudad}! Te agradezco muchísimo tus palabras; en el taller se escuchó un coro de campanillas cuando los elfos la leyeron en voz alta durante el turno de empaque.

Mientras terminamos de revisar los últimos detalles del trineo, Rodolfo se acercó a la ventana a mirar los mapas del cielo para trazar la ruta más rápida hasta ${ciudad}. Deseo que tu hogar se llene de paz, abrazos y momentos inolvidables.

Con afecto festivo,
Santa Claus`,

  ({ nombre, ciudad }) =>
    `Querido/a ${nombre} en ${ciudad}:

Muchas gracias por tu carta llena de espíritu navideño. Aquí en el Polo Norte la nieve cae suave, pero tus palabras nos trajeron un calor enorme; hasta el elfo jefe de la oficina postal dejó escapar una sonrisa de oreja a oreja.

Esta noche ajustaré las riendas del trineo y repasaré con Rodolfo las luces del norte para que nada nos impida sobrevolar ${ciudad} con alegría. Cuida mucho a quienes quieres y disfruta cada instante de esta Navidad.

Hasta muy pronto bajo las estrellas,
Santa Claus`,

  ({ nombre, ciudad }) =>
    `¡Feliz Navidad anticipada, ${nombre}!

Acabo de abrir tu carta procedente de ${ciudad} y quiero darte las gracias por compartir tus deseos conmigo. Los elfos carpinteros y pasteleros hicieron una pausa para celebrar que el correo mágico volvió a unirnos a través de la distancia.

El trineo ya está casi listo junto al establo y Rodolfo revisa su brújula polar apuntando hacia ${ciudad}. Que la esperanza, la ternura y las risas compartidas iluminen tus días.

Con inmenso cariño desde el Polo Norte,
Santa Claus`,
];

const globalForSanta = globalThis as typeof globalThis & {
  __santaCartas?: CartaRegistro[];
};

function obtenerAlmacenCartas(): CartaRegistro[] {
  if (!globalForSanta.__santaCartas) {
    globalForSanta.__santaCartas = [];
  }
  return globalForSanta.__santaCartas;
}

function seleccionarIndicePlantilla(input: CartaInput): number {
  const semilla = `${input.nombre}|${input.ciudad}|${input.carta}|${Date.now()}`;
  let hash = 0;
  for (let i = 0; i < semilla.length; i += 1) {
    hash = (hash * 31 + semilla.charCodeAt(i)) >>> 0;
  }
  return hash % PLANTILLAS_SANTA.length;
}

/**
 * Valida y normaliza los campos de entrada para el envío de una carta a Santa.
 */
export function validarCartaInput(raw: unknown): ValidacionCartaResult {
  if (!raw || typeof raw !== "object") {
    return {
      ok: false,
      error: "El cuerpo de la solicitud debe ser un objeto JSON válido.",
    };
  }

  const record = raw as Record<string, unknown>;
  const nombre = typeof record.nombre === "string" ? record.nombre.trim() : "";
  const ciudad = typeof record.ciudad === "string" ? record.ciudad.trim() : "";
  const carta = typeof record.carta === "string" ? record.carta.trim() : "";

  const fieldErrors: Partial<Record<keyof CartaInput, string>> = {};

  if (!nombre) {
    fieldErrors.nombre = "Escribe tu nombre para que Santa sepa a quién responder.";
  }
  if (!ciudad) {
    fieldErrors.ciudad = "Indica tu ciudad para orientar el trineo.";
  }
  if (!carta) {
    fieldErrors.carta = "Escribe tu carta para Santa antes de enviarla.";
  } else if (carta.length > MAX_CARTA_LENGTH) {
    fieldErrors.carta = `Tu carta no puede superar los ${MAX_CARTA_LENGTH} caracteres (actual: ${carta.length}).`;
  }

  if (Object.keys(fieldErrors).length > 0) {
    const firstError =
      fieldErrors.nombre ?? fieldErrors.ciudad ?? fieldErrors.carta ?? "Revisa los campos del formulario.";
    return {
      ok: false,
      error: firstError,
      fieldErrors,
    };
  }

  return {
    ok: true,
    data: { nombre, ciudad, carta },
  };
}

/**
 * Genera una respuesta cálida y festiva de Santa Claus a partir de plantillas en español.
 *
 * Diseñada como punto único de extensión para reemplazarla fácilmente en el futuro
 * por una llamada a un modelo de IA manteniendo el contrato `{ nombre, ciudad, carta }`.
 */
export function generarRespuesta({ nombre, ciudad, carta }: CartaInput): string {
  const indice = seleccionarIndicePlantilla({ nombre, ciudad, carta });
  const plantilla = PLANTILLAS_SANTA[indice] ?? PLANTILLAS_SANTA[0];
  return plantilla({ nombre, ciudad, carta });
}

/**
 * Guarda una carta y su respuesta en la lista en memoria del servidor.
 */
export function guardarCarta(input: CartaInput, respuesta: string): CartaRegistro {
  const almacen = obtenerAlmacenCartas();
  const registro: CartaRegistro = {
    id: crypto.randomUUID(),
    nombre: input.nombre,
    ciudad: input.ciudad,
    carta: input.carta,
    respuesta,
    creadaEn: new Date().toISOString(),
  };

  almacen.unshift(registro);
  if (almacen.length > MAX_CARTAS_EN_MEMORIA) {
    almacen.length = MAX_CARTAS_EN_MEMORIA;
  }

  return registro;
}

/**
 * Devuelve las cartas recientes almacenadas en memoria, ordenadas de más nueva a más antigua.
 */
export function obtenerCartasRecientes(limite = 20): CartaRegistro[] {
  return obtenerAlmacenCartas().slice(0, limite);
}
