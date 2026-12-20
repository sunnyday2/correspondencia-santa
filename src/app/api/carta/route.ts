import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { esEstampillaId, ESTAMPILLA_POR_DEFECTO } from "@/lib/estampillas";
import { guardarCartaFirestore } from "@/lib/firestore";
import {
  evaluarCartaFestiva,
  generarRespuestaRespaldo,
  MAX_CARTA_LENGTH,
  SANTA_SYSTEM_INSTRUCTION,
} from "@/lib/santa";

const GEMINI_MODEL = "gemini-3.8-flash";
const VERTEX_PROJECT_ID = "gdp-event-rw37ue";
const VERTEX_LOCATION = "global";

const globalForRouteAI = globalThis as typeof globalThis & {
  __cartaVertexAI?: GoogleGenAI;
};

function getVertexAIClient(): GoogleGenAI {
  if (!globalForRouteAI.__cartaVertexAI) {
    globalForRouteAI.__cartaVertexAI = new GoogleGenAI({
      vertexai: true,
      project: VERTEX_PROJECT_ID,
      location: VERTEX_LOCATION,
    });
  }
  return globalForRouteAI.__cartaVertexAI;
}

export async function POST(req: Request) {
  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "No pudimos leer tu carta. Verifica que el formato enviado sea JSON válido." },
        { status: 400 },
      );
    }

    const record = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
    const nombreLimpio =
      typeof record.nombre === "string" && record.nombre.trim()
        ? record.nombre.trim()
        : "un amigo";
    const ciudadLimpia =
      typeof record.ciudad === "string" && record.ciudad.trim()
        ? record.ciudad.trim()
        : "algún lugar del mundo";
    const cartaLimpia = typeof record.carta === "string" ? record.carta.trim() : "";

    const estampilla = esEstampillaId(record.estampilla)
      ? record.estampilla
      : ESTAMPILLA_POR_DEFECTO;

    if (!cartaLimpia) {
      return NextResponse.json(
        { error: "Por favor escribe algo en tu carta antes de enviarla a Veliki Ústiug." },
        { status: 400 },
      );
    }

    if (cartaLimpia.length > MAX_CARTA_LENGTH) {
      return NextResponse.json(
        {
          error: `Tu carta no puede superar los ${MAX_CARTA_LENGTH} caracteres (actual: ${cartaLimpia.length}).`,
        },
        { status: 400 },
      );
    }

    let respuesta: string;
    try {
      const ai = getVertexAIClient();
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Carta de ${nombreLimpio} desde ${ciudadLimpia}:\n\n${cartaLimpia}`,
        config: {
          systemInstruction: SANTA_SYSTEM_INSTRUCTION,
        },
      });
      respuesta =
        response.text?.trim() ||
        generarRespuestaRespaldo({
          nombre: nombreLimpio,
          ciudad: ciudadLimpia,
          carta: cartaLimpia,
        });
    } catch (aiError) {
      console.error("Error generando respuesta con Gemini en Vertex AI (usando respaldo):", aiError);
      respuesta = generarRespuestaRespaldo({
        nombre: nombreLimpio,
        ciudad: ciudadLimpia,
        carta: cartaLimpia,
      });
    }

    const { nivel_espiritu_navideno, personalidad } = evaluarCartaFestiva(cartaLimpia);
    let cartaId: string = crypto.randomUUID();
    const createdAt = new Date().toISOString();

    try {
      const guardado = await guardarCartaFirestore({
        nombre: nombreLimpio,
        ciudad: ciudadLimpia,
        carta: cartaLimpia,
        respuesta,
        nivel_espiritu_navideno,
        personalidad,
        estampilla,
      });
      cartaId = guardado.id;
    } catch (firestoreError) {
      console.error("Error guardando la carta en Firestore:", firestoreError);
    }

    return NextResponse.json({
      respuesta,
      carta: {
        id: cartaId,
        nombre: nombreLimpio,
        ciudad: ciudadLimpia,
        carta: cartaLimpia,
        respuesta,
        createdAt,
        nivel_espiritu_navideno,
        personalidad,
        estampilla,
      },
    });
  } catch (error) {
    console.error("Error procesando la carta para Santa:", error);
    return NextResponse.json(
      {
        error:
          "El taller postal está preparando el trineo en este momento, intenta de nuevo en unos segundos.",
      },
      { status: 500 },
    );
  }
}
