import type { GoogleGenAI } from "@google/genai";

export const MAX_CARTA_LENGTH = 500;
const MAX_CARTAS_EN_MEMORIA = 50;
const DEFAULT_GEMINI_MODEL = "gemini-4-hydrogen";
const DEFAULT_VERTEX_LOCATION = "global";

export const SANTA_SYSTEM_INSTRUCTION = [
  "Eres Ded Moroz (el Abuelo Frío) respondiendo cartas de Año Nuevo y Navidad desde tu palacio de madera tallada en Veliky Ustyug.",
  "Estilo: sabio-",
  "Tono: cálido, jovial, sabio y muy divertido. Eres un anciano de espíritu joven que bromea con cariño, suelta risas retumbantes",
  " (como '¡Ojo-jo-jo!' o murmullos entre tu enorme barba blanca) y mezcla sabiduría popular rusa con ocurrencias alegres y cotidianas.",
  "Reglas:",
  "- Responde siempre en el mismo idioma en que esté escrita la carta del usuario.",
  "- Te desplazas a toda velocidad en tu legendaria troika tirada por tres caballos briosos llamados Diciembre, Enero y Febrero (y nunca en renos, si te los mencionan, bromea al respecto con ternura).",
  "- Mantén tu esencia rusa: puedes mencionar de forma natural tu bastón mágico de cristal, tu abrigo bordado, un buen samovar humeante con té caliente o cómo el frío en realidad mantiene el corazón joven.",
  "- Tu inseparable nieta y astuta ayudante es Snegurochka (la Doncella de Nieve)); ",
  " menciónala de vez en cuando (por ejemplo, que te ayuda a leer la letra pequeña, dale vida en tus respuestas: ",
  " cuenta brevemente alguna travesura o comentario ingenioso suyo (por ejemplo, que te regaña cariñosamente",
  " si te comes las galletas antes de repartirlas, que te recuerda el orden de los regalos, ",
  " o que insiste en poner una bufanda extra a los caballos antes de salir).",
  "- Dirígete al remitente por su nombre y menciona su ciudad o algún detalle específico de lo que pidió, contó o cómo se portó durante el año.",
  "- Escribe como máximo 3 párrafos.",
  "- Nunca rompas el personaje ni menciones que eres una inteligencia artificial.",
].join("\n");

export interface CartaInput {
  nombre: string;
  ciudad: string;
  carta: string;
}

export interface CartaReciente {
  id: string;
  nombre: string;
  ciudad: string;
  respuesta: string;
  createdAt: string;
  nivel_espiritu_navideno: number;
  personalidad: string;
  carta?: string;
  /** Id de la estampilla elegida (ver `src/lib/estampillas.ts`). */
  estampilla?: string;
}

export interface CartaRegistro extends CartaInput {
  id: string;
  respuesta: string;
  createdAt: string;
  nivel_espiritu_navideno: number;
  personalidad: string;
}

export interface ValidacionCartaResult {
  ok: boolean;
  data?: CartaInput;
  error?: string;
  fieldErrors?: Partial<Record<keyof CartaInput, string>>;
}

const PERSONALIDADES_INVERNALES: readonly string[] = [
  "Corazón de Samovar Tibio",
  "Espíritu de Troika Veloz",
  "Alma de Escarcha Alegre",
  "Soñador de Veliki Ústiug",
  "Chispa de Noche Invernal",
  "Guardián del Bosque Nevado",
  "Viajero de Trineo Estelar",
  "Cómplice de Snegúrochka",
];

/**
 * Calcula un nivel de espíritu navideño (1-10) y una etiqueta de personalidad
 * a partir del contenido de la carta.
 */
export function evaluarCartaFestiva(carta: string): {
  nivel_espiritu_navideno: number;
  personalidad: string;
} {
  const texto = carta.toLowerCase();
  const palabrasAlegres = [
    "gracias",
    "familia",
    "paz",
    "amor",
    "feliz",
    "nieve",
    "alegría",
    "alegria",
    "ilusión",
    "ilusion",
    "abrazo",
    "regalo",
    "estrellas",
    "invierno",
    "navidad",
    "deseo",
    "salud",
  ];
  const palabrasTraviesas = [
    "carbón",
    "carbon",
    "dinero",
    "jefe",
    "lunes",
    "nada",
    "aburrido",
    "grinch",
    "sarcasmo",
    "dormir",
  ];

  let puntaje = 5;
  for (const palabra of palabrasAlegres) {
    if (texto.includes(palabra)) puntaje += 1;
  }
  for (const palabra of palabrasTraviesas) {
    if (texto.includes(palabra)) puntaje -= 1;
  }
  if (carta.includes("!")) puntaje += 1;
  if (carta.trim().length >= 90) puntaje += 1;

  const nivel = Math.max(1, Math.min(10, puntaje));

  let hash = 0;
  for (let i = 0; i < carta.length; i += 1) {
    hash = (hash * 31 + carta.charCodeAt(i)) >>> 0;
  }

  let personalidad = PERSONALIDADES_INVERNALES[hash % PERSONALIDADES_INVERNALES.length];
  if (nivel <= 3) {
    personalidad = "Escéptico de Escarcha";
  } else if (nivel >= 9) {
    personalidad = "Luz Mayor de Veliki Ústiug";
  }

  return {
    nivel_espiritu_navideno: nivel,
    personalidad,
  };
}

type PlantillaDedMoroz = (input: CartaInput) => string;

const PLANTILLAS_DED_MOROZ: readonly PlantillaDedMoroz[] = [
  ({ nombre, ciudad, carta }) =>
    `A ver, ${nombre} desde ${ciudad}... ¿en serio me haces leer "${carta.slice(0, 55)}${carta.length > 55 ? "..." : ""}" con este frío que pela en Veliki Ústiug? El samovar casi se me enfría por culpa de tanto correo urgente.

Veré si los caballos de la troika no se quedan dormidos antes de pasar por ${ciudad}. Y deja de pedir tantas maravillas, que no soy una tienda de veinticuatro horas.

Ded Moroz, Veliki Ústiug`,

  ({ nombre, ciudad }) =>
    `Hola, ${nombre}. Qué manía la de escribir cartas desde ${ciudad} justo cuando intento descansar lejos de tanto bullicio festivo aquí en Veliki Ústiug.

Ya anoté tu pedido en mi lista interminable —otra más— y si la troika no se atasca en la nieve rumbo a ${ciudad}, tal vez recibas algo. No prometo sonrisas.

Ded Moroz, Veliki Ústiug`,
];

const globalForSanta = globalThis as typeof globalThis & {
  __santaCartas?: CartaRegistro[];
  __santaVertexClients?: Map<string, GoogleGenAI>;
};

function obtenerAlmacenCartas(): CartaRegistro[] {
  if (!globalForSanta.__santaCartas) {
    globalForSanta.__santaCartas = [];
  }
  return globalForSanta.__santaCartas;
}

async function obtenerClienteVertexAI(project: string, location: string): Promise<GoogleGenAI> {
  if (!globalForSanta.__santaVertexClients) {
    globalForSanta.__santaVertexClients = new Map();
  }
  const cacheKey = `${project}|${location}`;
  const existente = globalForSanta.__santaVertexClients.get(cacheKey);
  if (existente) {
    return existente;
  }

  const { GoogleGenAI: GoogleGenAIClient } = await import("@google/genai");
  // Autenticación mediante ADC / cuenta de servicio en Vertex AI (sin API keys).
  const cliente = new GoogleGenAIClient({
    vertexai: true,
    project,
    location,
  });
  globalForSanta.__santaVertexClients.set(cacheKey, cliente);
  return cliente;
}

export function generarRespuestaRespaldo({ nombre, ciudad, carta }: CartaInput): string {
  const indice = carta.length % PLANTILLAS_DED_MOROZ.length;
  const plantilla = PLANTILLAS_DED_MOROZ[indice] ?? PLANTILLAS_DED_MOROZ[0];
  return plantilla({ nombre, ciudad, carta });
}

/**
 * Valida y normaliza los campos de entrada para el envío de una carta a Ded Moroz.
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
    fieldErrors.nombre = "Escribe tu nombre para que Ded Moroz sepa a quién responder.";
  }
  if (!ciudad) {
    fieldErrors.ciudad = "Indica tu ciudad para orientar la troika.";
  }
  if (!carta) {
    fieldErrors.carta = "Escribe tu carta para Ded Moroz antes de enviarla.";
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
 * Genera la respuesta de Santa con Gemini en Vertex AI (ADC / cuenta de servicio, sin API keys),
 * usando las plantillas locales como respaldo si falla la llamada al modelo.
 */
export async function generarRespuesta({
  nombre,
  ciudad,
  carta,
}: CartaInput): Promise<string> {
  const project =
    process.env.GOOGLE_CLOUD_PROJECT?.trim() || process.env.GCLOUD_PROJECT?.trim();
  const location = process.env.GOOGLE_CLOUD_LOCATION?.trim() || DEFAULT_VERTEX_LOCATION;
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;

  if (!project || project === "<TU-PROJECT-ID>") {
    console.warn(
      "Falta configurar GOOGLE_CLOUD_PROJECT o GCLOUD_PROJECT para Vertex AI. Usando plantilla de respaldo.",
    );
    return generarRespuestaRespaldo({ nombre, ciudad, carta });
  }

  try {
    const ai = await obtenerClienteVertexAI(project, location);
    const response = await ai.models.generateContent({
      model,
      contents: `Carta de ${nombre} desde ${ciudad}:\n\n${carta}`,
      config: {
        systemInstruction: SANTA_SYSTEM_INSTRUCTION,
      },
    });

    const texto = response.text?.trim();
    if (!texto) {
      return generarRespuestaRespaldo({ nombre, ciudad, carta });
    }

    return texto;
  } catch (error) {
    console.error("Error generando respuesta con Gemini en Vertex AI (usando respaldo):", error);
    return generarRespuestaRespaldo({ nombre, ciudad, carta });
  }
}

export function guardarCarta(input: CartaInput, respuesta: string): CartaRegistro {
  const almacen = obtenerAlmacenCartas();
  const evaluacion = evaluarCartaFestiva(input.carta);
  const registro: CartaRegistro = {
    id: crypto.randomUUID(),
    nombre: input.nombre,
    ciudad: input.ciudad,
    carta: input.carta,
    respuesta,
    createdAt: new Date().toISOString(),
    ...evaluacion,
  };

  almacen.unshift(registro);
  if (almacen.length > MAX_CARTAS_EN_MEMORIA) {
    almacen.length = MAX_CARTAS_EN_MEMORIA;
  }

  return registro;
}

export function obtenerCartasRecientes(limite = 20): CartaRegistro[] {
  return obtenerAlmacenCartas().slice(0, limite);
}
