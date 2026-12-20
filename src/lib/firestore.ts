import { esEstampillaId, ESTAMPILLA_POR_DEFECTO } from "@/lib/estampillas";
import { FieldValue, Firestore, Timestamp } from "@google-cloud/firestore";

const COLLECTION_CARTAS = "cartas";
const DEFAULT_PROJECT_ID = "gdp-event-rs2hjy";

export interface GuardarCartaFirestoreInput {
  nombre: string;
  ciudad: string;
  carta: string;
  respuesta: string;
  nivel_espiritu_navideno: number;
  personalidad: string;
  estampilla: string;
}

export interface CartaFirestoreItem {
  id: string;
  nombre: string;
  ciudad: string;
  respuesta: string;
  createdAt: string;
  nivel_espiritu_navideno: number;
  personalidad: string;
  estampilla: string;
}

const globalForFirestore = globalThis as typeof globalThis & {
  __santaFirestore?: Firestore;
};

/**
 * Devuelve una instancia singleton de Firestore autenticada mediante ADC.
 * Se inicializa de forma perezosa en tiempo de ejecución para evitar fallos en build.
 */
function getFirestoreClient(): Firestore {
  if (!globalForFirestore.__santaFirestore) {
    const projectId = process.env.GOOGLE_CLOUD_PROJECT;
    globalForFirestore.__santaFirestore = new Firestore({
      projectId: projectId && projectId !== "<TU-PROJECT-ID>" ? projectId : DEFAULT_PROJECT_ID,
    });
  }
  return globalForFirestore.__santaFirestore;
}

function normalizarTimestamp(valor: unknown): string {
  if (valor instanceof Timestamp) {
    return valor.toDate().toISOString();
  }
  if (valor instanceof Date) {
    return valor.toISOString();
  }
  if (
    valor &&
    typeof valor === "object" &&
    "toDate" in valor &&
    typeof (valor as { toDate: unknown }).toDate === "function"
  ) {
    return (valor as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof valor === "string" && !Number.isNaN(Date.parse(valor))) {
    return new Date(valor).toISOString();
  }
  return new Date(0).toISOString();
}

/**
 * Guarda una carta y la respuesta de Ded Moroz en la colección `cartas` de Firestore.
 */
export async function guardarCartaFirestore({
  nombre,
  ciudad,
  carta,
  respuesta,
  nivel_espiritu_navideno,
  personalidad,
  estampilla,
}: GuardarCartaFirestoreInput): Promise<{ id: string }> {
  const db = getFirestoreClient();
  const docRef = await db.collection(COLLECTION_CARTAS).add({
    nombre,
    ciudad,
    carta,
    respuesta,
    nivel_espiritu_navideno,
    personalidad,
    estampilla,
    createdAt: FieldValue.serverTimestamp(),
  });

  return { id: docRef.id };
}

/**
 * Obtiene las cartas más recientes ordenadas por `createdAt` descendente,
 * proyectando id, nombre, ciudad, respuesta, createdAt y los campos festivos.
 */
export async function obtenerCartasRecientesFirestore(
  limite = 20,
): Promise<CartaFirestoreItem[]> {
  const db = getFirestoreClient();
  const snapshot = await db
    .collection(COLLECTION_CARTAS)
    .orderBy("createdAt", "desc")
    .limit(limite)
    .select(
      "nombre",
      "ciudad",
      "respuesta",
      "createdAt",
      "nivel_espiritu_navideno",
      "personalidad",
      "estampilla",
    )
    .get();

  return snapshot.docs.map((doc) => {
    const data = doc.data();
    const nivelRaw = data.nivel_espiritu_navideno;
    const nivel =
      typeof nivelRaw === "number" && Number.isFinite(nivelRaw)
        ? Math.max(1, Math.min(10, Math.round(nivelRaw)))
        : 7;

    return {
      id: doc.id,
      nombre: typeof data.nombre === "string" ? data.nombre : "Amigo/a",
      ciudad: typeof data.ciudad === "string" ? data.ciudad : "Algún lugar del mundo",
      respuesta: typeof data.respuesta === "string" ? data.respuesta : "",
      createdAt: normalizarTimestamp(data.createdAt),
      nivel_espiritu_navideno: nivel,
      personalidad:
        typeof data.personalidad === "string" && data.personalidad.trim()
          ? data.personalidad
          : "Espíritu de Veliki Ústiug",
      estampilla: esEstampillaId(data.estampilla) ? data.estampilla : ESTAMPILLA_POR_DEFECTO,
    };
  });
}
