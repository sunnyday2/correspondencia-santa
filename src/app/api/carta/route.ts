import { NextResponse } from "next/server";
import {
  generarRespuesta,
  guardarCarta,
  obtenerCartasRecientes,
  validarCartaInput,
} from "@/lib/santa";

export async function GET() {
  const cartas = obtenerCartasRecientes();
  return NextResponse.json(
    { cartas },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "No pudimos leer tu carta. Verifica que el formato enviado sea JSON válido." },
      { status: 400 },
    );
  }

  const validacion = validarCartaInput(body);
  if (!validacion.ok || !validacion.data) {
    return NextResponse.json(
      {
        error: validacion.error ?? "Los datos de la carta no son válidos.",
        fieldErrors: validacion.fieldErrors,
      },
      { status: 400 },
    );
  }

  const respuesta = await Promise.resolve(generarRespuesta(validacion.data));
  const cartaGuardada = guardarCarta(validacion.data, respuesta);

  return NextResponse.json(
    {
      carta: cartaGuardada,
      respuesta: cartaGuardada.respuesta,
    },
    { status: 201 },
  );
}
