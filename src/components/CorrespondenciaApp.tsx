"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { EstampillaSvg } from "@/components/EstampillaSvg";
import { PostalGarlandTrim } from "@/components/PostalGarlandTrim";
import { ESTAMPILLA_POR_DEFECTO, ESTAMPILLAS, type EstampillaId } from "@/lib/estampillas";
import { descargarPostalPdf } from "@/lib/postalPdf";
import { MAX_CARTA_LENGTH, type CartaInput, type CartaReciente } from "@/lib/santa";

type ActiveTab = "postal" | "recientes";
type FieldName = keyof CartaInput;
type FieldErrors = Partial<Record<FieldName, string>>;

interface SugerenciaRapida {
  id: string;
  etiqueta: string;
  texto: string;
}

const SUGERENCIAS_RAPIDAS: readonly SugerenciaRapida[] = [
  {
    id: "familia",
    etiqueta: "Deseo para mi familia",
    texto:
      "Querido Ded Moroz, este año quiero pedir mucha salud, unión y momentos felices alrededor de la mesa para toda mi familia.",
  },
  {
    id: "troika",
    etiqueta: "Saludo a Snegúrochka",
    texto:
      "¡Hola Ded Moroz! Mándales un saludo enorme a Snegúrochka y a los caballos de la troika en Veliki Ústiug. Espero que el samovar siga calientito.",
  },
  {
    id: "proposito",
    etiqueta: "Un regalo con ilusión",
    texto:
      "Este año me esforcé mucho por ayudar en casa y aprender cosas nuevas. Me encantaría recibir un libro de aventuras o una sorpresa bajo el árbol.",
  },
  {
    id: "gratitud",
    etiqueta: "Agradecimiento invernal",
    texto:
      "Solo quería escribirte para agradecer por la magia de cada invierno y desear que la troika tenga un viaje seguro bajo las estrellas.",
  },
];

function validarCampo(campo: FieldName, valor: string): string | undefined {
  const limpio = valor.trim();
  if (campo === "nombre" && !limpio) {
    return "Escribe tu nombre para que Ded Moroz sepa a quién responder.";
  }
  if (campo === "ciudad" && !limpio) {
    return "Indica tu ciudad para orientar la troika.";
  }
  if (campo === "carta") {
    if (!limpio) {
      return "Escribe tu carta para Ded Moroz antes de enviarla.";
    }
    if (limpio.length > MAX_CARTA_LENGTH) {
      return `Tu carta supera el límite de ${MAX_CARTA_LENGTH} caracteres.`;
    }
  }
  return undefined;
}

function formatearFechaCorta(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) {
    return "Hoy";
  }
  return new Intl.DateTimeFormat("es-ES", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(fecha);
}

const FIRMA_DED_MOROZ = "Ded Moroz, Veliki Ústiug";

function separarFirmaPostal(respuesta: string): { cuerpo: string; firma: string } {
  const limpio = respuesta.trim();
  if (limpio.endsWith(FIRMA_DED_MOROZ)) {
    const cuerpo = limpio.slice(0, limpio.length - FIRMA_DED_MOROZ.length).trimEnd();
    return { cuerpo, firma: FIRMA_DED_MOROZ };
  }
  return { cuerpo: limpio, firma: FIRMA_DED_MOROZ };
}

export function CorrespondenciaApp() {
  const formHeadingId = useId();
  const mailboxHeadingId = useId();

  const [nombre, setNombre] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [carta, setCarta] = useState("");
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({});
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>("postal");
  const [postalActual, setPostalActual] = useState<CartaReciente | null>(null);
  const [estampilla, setEstampilla] = useState<EstampillaId>(ESTAMPILLA_POR_DEFECTO);
  const [isGenerandoPdf, setIsGenerandoPdf] = useState(false);

  const [cartasRecientes, setCartasRecientes] = useState<CartaReciente[]>([]);
  const [isLoadingRecientes, setIsLoadingRecientes] = useState(true);
  const [errorRecientes, setErrorRecientes] = useState<string | null>(null);

  const nombreRef = useRef<HTMLInputElement>(null);
  const ciudadRef = useRef<HTMLInputElement>(null);
  const cartaRef = useRef<HTMLTextAreaElement>(null);
  const tabPostalRef = useRef<HTMLButtonElement>(null);
  const tabRecientesRef = useRef<HTMLButtonElement>(null);

  async function cargarCartasRecientes() {
    setIsLoadingRecientes(true);
    try {
      setErrorRecientes(null);
      const res = await fetch("/api/cartas", { cache: "no-store" });
      if (!res.ok) {
        throw new Error("No se pudieron cargar las cartas recientes.");
      }
      const data = (await res.json()) as { cartas?: CartaReciente[] };
      setCartasRecientes(Array.isArray(data.cartas) ? data.cartas : []);
    } catch {
      setErrorRecientes("No pudimos consultar el buzón de cartas recientes en este momento.");
    } finally {
      setIsLoadingRecientes(false);
    }
  }

  useEffect(() => {
    let cancelado = false;

    async function inicializarRecientes() {
      try {
        const res = await fetch("/api/cartas", { cache: "no-store" });
        if (!res.ok) {
          throw new Error("No se pudieron cargar las cartas recientes.");
        }
        const data = (await res.json()) as { cartas?: CartaReciente[] };
        if (!cancelado) {
          setCartasRecientes(Array.isArray(data.cartas) ? data.cartas : []);
          setErrorRecientes(null);
        }
      } catch {
        if (!cancelado) {
          setErrorRecientes(
            "No pudimos consultar el buzón de cartas recientes en este momento.",
          );
        }
      } finally {
        if (!cancelado) {
          setIsLoadingRecientes(false);
        }
      }
    }

    void inicializarRecientes();
    return () => {
      cancelado = true;
    };
  }, []);

  function actualizarErrorEnInput(campo: FieldName, nuevoValor: string) {
    if (!touched[campo] && !fieldErrors[campo]) return;
    const error = validarCampo(campo, nuevoValor);
    setFieldErrors((prev) => {
      if (!error && !prev[campo]) return prev;
      const next = { ...prev };
      if (error) next[campo] = error;
      else delete next[campo];
      return next;
    });
  }

  function manejarBlur(campo: FieldName, valor: string) {
    setTouched((prev) => ({ ...prev, [campo]: true }));
    const error = validarCampo(campo, valor);
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (error) next[campo] = error;
      else delete next[campo];
      return next;
    });
  }

  function aplicarSugerencia(textoSugerencia: string) {
    const actualTrim = carta.trim();
    const esSugerenciaPrevia = SUGERENCIAS_RAPIDAS.some((s) => s.texto === actualTrim);

    let siguienteCarta = textoSugerencia;
    if (actualTrim && !esSugerenciaPrevia) {
      const combinado = `${actualTrim} ${textoSugerencia}`;
      siguienteCarta =
        combinado.length <= MAX_CARTA_LENGTH ? combinado : textoSugerencia;
    }

    setCarta(siguienteCarta.slice(0, MAX_CARTA_LENGTH));
    setSubmitError(null);
    setFieldErrors((prev) => {
      if (!prev.carta) return prev;
      const next = { ...prev };
      delete next.carta;
      return next;
    });
    cartaRef.current?.focus();
  }

  function enfocarPrimerCampoInvalido(errores: FieldErrors) {
    if (errores.nombre) {
      nombreRef.current?.focus();
    } else if (errores.ciudad) {
      ciudadRef.current?.focus();
    } else if (errores.carta) {
      cartaRef.current?.focus();
    }
  }

  function descargarPdf() {
    if (!postalActual || isGenerandoPdf) return;
    setIsGenerandoPdf(true);
    try {
      descargarPostalPdf(postalActual);
      setLiveAnnouncement("PDF descargado");
    } catch (error) {
      console.error("Error generando el PDF de la postal:", error);
      setLiveAnnouncement("No se pudo crear el PDF. Inténtalo de nuevo.");
    } finally {
      setIsGenerandoPdf(false);
    }
  }

  async function manejarEnvio(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setSubmitError(null);
    const nuevosErrores: FieldErrors = {};
    const errorNombre = validarCampo("nombre", nombre);
    const errorCiudad = validarCampo("ciudad", ciudad);
    const errorCarta = validarCampo("carta", carta);

    if (errorNombre) nuevosErrores.nombre = errorNombre;
    if (errorCiudad) nuevosErrores.ciudad = errorCiudad;
    if (errorCarta) nuevosErrores.carta = errorCarta;

    setTouched({ nombre: true, ciudad: true, carta: true });
    setFieldErrors(nuevosErrores);

    if (Object.keys(nuevosErrores).length > 0) {
      enfocarPrimerCampoInvalido(nuevosErrores);
      return;
    }

    setIsSubmitting(true);
    setActiveTab("postal");
    setLiveAnnouncement("Los ayudantes del invierno están entregando tu carta a Veliki Ústiug.");

    try {
      const res = await fetch("/api/carta", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nombre: nombre.trim(),
          ciudad: ciudad.trim(),
          carta: carta.trim(),
          estampilla,
        }),
      });

      const payload = (await res.json()) as {
        carta?: CartaReciente;
        respuesta?: string;
        error?: string;
        fieldErrors?: FieldErrors;
      };

      const respuestaTexto = payload.carta?.respuesta ?? payload.respuesta;
      if (!res.ok || !respuestaTexto) {
        if (payload.fieldErrors) {
          setFieldErrors(payload.fieldErrors);
          enfocarPrimerCampoInvalido(payload.fieldErrors);
        }
        setSubmitError(
          payload.error ?? "Ocurrió un problema al enviar tu carta. Inténtalo nuevamente.",
        );
        setLiveAnnouncement("No se pudo enviar tu carta. Revisa el mensaje de error.");
        return;
      }

      const nuevaCarta: CartaReciente = payload.carta ?? {
        id: crypto.randomUUID(),
        nombre: nombre.trim(),
        ciudad: ciudad.trim(),
        carta: carta.trim(),
        respuesta: respuestaTexto,
        createdAt: new Date().toISOString(),
        nivel_espiritu_navideno: 7,
        personalidad: "Espíritu de Veliki Ústiug",
        estampilla,
      };
      setPostalActual(nuevaCarta);
      setCartasRecientes((prev) =>
        [nuevaCarta, ...prev.filter((item) => item.id !== nuevaCarta.id)].slice(0, 20),
      );
      setCarta("");
      setTouched({});
      setFieldErrors({});
      setLiveAnnouncement(
        `¡Llegó una postal de Ded Moroz para ${nuevaCarta.nombre} en ${nuevaCarta.ciudad}!`,
      );
    } catch {
      setSubmitError(
        "No pudimos comunicarnos con Veliki Ústiug. Revisa tu conexión e inténtalo otra vez.",
      );
      setLiveAnnouncement("Error de conexión al enviar la carta.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function seleccionarTab(tab: ActiveTab) {
    setActiveTab(tab);
    if (tab === "recientes") {
      void cargarCartasRecientes();
    }
  }

  function manejarTecladoTabs(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      const siguiente: ActiveTab = activeTab === "postal" ? "recientes" : "postal";
      seleccionarTab(siguiente);
      if (siguiente === "postal") tabPostalRef.current?.focus();
      else tabRecientesRef.current?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      seleccionarTab("postal");
      tabPostalRef.current?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      seleccionarTab("recientes");
      tabRecientesRef.current?.focus();
    }
  }

  const longitudCarta = carta.trim().length;
  const caracteresRestantes = MAX_CARTA_LENGTH - carta.length;

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
      {/* Región viva centralizada para anuncios accesibles */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Panel izquierdo: Formulario de carta */}
        <section
          aria-labelledby={formHeadingId}
          className="lg:col-span-5 bg-[#fffdf9] rounded-2xl border border-[#d4cdc1] shadow-[0_14px_36px_-16px_rgba(11,11,13,0.22)] overflow-hidden"
        >
          <PostalGarlandTrim />
          <div className="p-5 sm:p-7">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#163828]">
                  Envío urgente • Veliki Ústiug
                </p>
                <h2
                  id={formHeadingId}
                  className="font-serif text-2xl font-bold text-[#0B0B0D] mt-1"
                >
                  Escribe tu carta
                </h2>
              </div>
              <span
                className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#8B1A1A]/10 text-[#8B1A1A] border border-[#8B1A1A]/25 shrink-0"
                aria-hidden="true"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M4 6h16v12H4z" />
                  <path d="m4 7 8 6 8-6" />
                </svg>
              </span>
            </div>

            <p className="text-sm text-[#3e4451] mb-5">
              Completa tus datos y cuéntale tus deseos invernales a Ded Moroz. Los campos marcados
              con{" "}
              <span className="font-semibold text-[#8B1A1A]" aria-hidden="true">
                *
              </span>{" "}
              son obligatorios.
            </p>

            <form
              action="/api/carta"
              method="POST"
              onSubmit={manejarEnvio}
              aria-labelledby={formHeadingId}
              noValidate
              className="space-y-5"
            >
              {/* Campo: Tu nombre */}
              <div>
                <label
                  htmlFor="nombre"
                  className="block text-sm font-semibold text-[#0B0B0D] mb-1.5"
                >
                  Tu nombre{" "}
                  <span className="text-[#8B1A1A]" aria-hidden="true">
                    *
                  </span>
                </label>
                <input
                  ref={nombreRef}
                  id="nombre"
                  name="nombre"
                  type="text"
                  autoComplete="name"
                  enterKeyHint="next"
                  maxLength={80}
                  required
                  value={nombre}
                  onChange={(e) => {
                    setNombre(e.target.value);
                    actualizarErrorEnInput("nombre", e.target.value);
                  }}
                  onBlur={(e) => manejarBlur("nombre", e.target.value)}
                  aria-invalid={fieldErrors.nombre ? "true" : "false"}
                  aria-describedby={fieldErrors.nombre ? "nombre-error" : undefined}
                  placeholder="Ej. Sofía Martínez"
                  className={`w-full min-h-12 rounded-xl border bg-white px-3.5 py-2.5 text-base text-[#0B0B0D] placeholder:text-[#6e7480] transition-colors ${
                    fieldErrors.nombre
                      ? "border-[#8B1A1A] bg-[#fef2f2]"
                      : "border-[#c4bcb0] hover:border-[#1B365D]"
                  }`}
                />
                {fieldErrors.nombre && (
                  <p
                    id="nombre-error"
                    className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-[#8B1A1A]"
                  >
                    <span role="img" aria-label="Error" className="shrink-0">
                      ⚠️
                    </span>
                    <span>{fieldErrors.nombre}</span>
                  </p>
                )}
              </div>

              {/* Campo: Tu ciudad */}
              <div>
                <label
                  htmlFor="ciudad"
                  className="block text-sm font-semibold text-[#0B0B0D] mb-1.5"
                >
                  Tu ciudad{" "}
                  <span className="text-[#8B1A1A]" aria-hidden="true">
                    *
                  </span>
                </label>
                <input
                  ref={ciudadRef}
                  id="ciudad"
                  name="ciudad"
                  type="text"
                  autoComplete="address-level2"
                  enterKeyHint="next"
                  maxLength={80}
                  required
                  value={ciudad}
                  onChange={(e) => {
                    setCiudad(e.target.value);
                    actualizarErrorEnInput("ciudad", e.target.value);
                  }}
                  onBlur={(e) => manejarBlur("ciudad", e.target.value)}
                  aria-invalid={fieldErrors.ciudad ? "true" : "false"}
                  aria-describedby={fieldErrors.ciudad ? "ciudad-error" : undefined}
                  placeholder="Ej. Valdivia, Ciudad de México, Madrid..."
                  className={`w-full min-h-12 rounded-xl border bg-white px-3.5 py-2.5 text-base text-[#0B0B0D] placeholder:text-[#6e7480] transition-colors ${
                    fieldErrors.ciudad
                      ? "border-[#8B1A1A] bg-[#fef2f2]"
                      : "border-[#c4bcb0] hover:border-[#1B365D]"
                  }`}
                />
                {fieldErrors.ciudad && (
                  <p
                    id="ciudad-error"
                    className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-[#8B1A1A]"
                  >
                    <span role="img" aria-label="Error" className="shrink-0">
                      ⚠️
                    </span>
                    <span>{fieldErrors.ciudad}</span>
                  </p>
                )}
              </div>

              {/* Sugerencias rápidas */}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#1B365D] mb-2">
                  Sugerencias rápidas para tu carta
                </p>
                <div className="flex flex-wrap gap-2">
                  {SUGERENCIAS_RAPIDAS.map((sugerencia) => (
                    <button
                      key={sugerencia.id}
                      type="button"
                      onClick={() => aplicarSugerencia(sugerencia.texto)}
                      className="min-h-10 rounded-full border border-[#1B365D]/30 bg-[#EAE6DF]/70 px-3.5 py-1.5 text-xs sm:text-sm font-medium text-[#0B0B0D] hover:border-[#8B1A1A] hover:bg-[#8B1A1A]/10 hover:text-[#8B1A1A] active:scale-[0.99] transition-colors cursor-pointer"
                    >
                      + {sugerencia.etiqueta}
                    </button>
                  ))}
                </div>
              </div>

              {/* Campo: Tu carta para Ded Moroz */}
              <div>
                <div className="flex items-baseline justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="carta"
                    className="block text-sm font-semibold text-[#0B0B0D]"
                  >
                    Tu carta para Ded Moroz{" "}
                    <span className="text-[#8B1A1A]" aria-hidden="true">
                      *
                    </span>
                  </label>
                  <span
                    id="carta-contador"
                    className={`text-xs font-medium tabular-nums ${
                      caracteresRestantes <= 40
                        ? "text-[#8B1A1A] font-semibold"
                        : "text-[#3e4451]"
                    }`}
                  >
                    {carta.length} / {MAX_CARTA_LENGTH}
                  </span>
                </div>
                <p id="carta-ayuda" className="text-xs text-[#3e4451] mb-2">
                  Máximo {MAX_CARTA_LENGTH} caracteres. Cuéntale qué deseas o envíale un saludo.
                </p>
                <textarea
                  ref={cartaRef}
                  id="carta"
                  name="carta"
                  rows={5}
                  maxLength={MAX_CARTA_LENGTH}
                  required
                  value={carta}
                  onChange={(e) => {
                    setCarta(e.target.value);
                    actualizarErrorEnInput("carta", e.target.value);
                  }}
                  onBlur={(e) => manejarBlur("carta", e.target.value)}
                  aria-invalid={fieldErrors.carta ? "true" : "false"}
                  aria-describedby={
                    fieldErrors.carta ? "carta-ayuda carta-error" : "carta-ayuda"
                  }
                  placeholder="Querido Ded Moroz, este año quiero desearte..."
                  className={`w-full rounded-xl border bg-white px-3.5 py-3 text-base leading-relaxed text-[#0B0B0D] placeholder:text-[#6e7480] resize-y min-h-36 transition-colors ${
                    fieldErrors.carta
                      ? "border-[#8B1A1A] bg-[#fef2f2]"
                      : "border-[#c4bcb0] hover:border-[#1B365D]"
                  }`}
                />
                {fieldErrors.carta && (
                  <p
                    id="carta-error"
                    className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-[#8B1A1A]"
                  >
                    <span role="img" aria-label="Error" className="shrink-0">
                      ⚠️
                    </span>
                    <span>{fieldErrors.carta}</span>
                  </p>
                )}
              </div>

              <fieldset>
                <legend className="block text-sm font-semibold text-[#0B0B0D] mb-2">
                  Estampilla de tu carta
                </legend>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {ESTAMPILLAS.map((opcion) => (
                    <label
                      key={opcion.id}
                      className="relative flex min-h-24 cursor-pointer flex-col items-center gap-1.5 rounded-xl border border-[#c4bcb0] bg-white p-2 text-center transition-colors hover:border-[#1B365D] has-[:checked]:border-[#8B1A1A] has-[:checked]:bg-[#fef7f0] has-[:checked]:ring-2 has-[:checked]:ring-[#8B1A1A]/40 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#1B365D]"
                    >
                      <input
                        type="radio"
                        name="estampilla"
                        value={opcion.id}
                        checked={estampilla === opcion.id}
                        onChange={() => setEstampilla(opcion.id)}
                        className="sr-only"
                      />
                      <EstampillaSvg id={opcion.id} className="h-14 w-12 shadow-xs" />
                      <span className="text-xs font-semibold text-[#0B0B0D] leading-tight">
                        {opcion.nombre}
                      </span>
                      <span className="text-[10px] leading-tight text-[#3e4451]">
                        {opcion.descripcion}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              {submitError && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#8B1A1A]/40 bg-[#fef2f2] px-4 py-3 text-sm font-medium text-[#8B1A1A]"
                >
                  {submitError}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-12 rounded-xl bg-[#8B1A1A] hover:bg-[#6e1313] disabled:bg-[#8B1A1A]/65 text-white font-semibold text-base px-5 py-3 shadow-sm transition-colors flex items-center justify-center gap-2.5 cursor-pointer disabled:cursor-wait"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="w-5 h-5 shrink-0"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M22 2 11 13" />
                  <path d="m22 2-7 20-4-9-9-4Z" />
                </svg>
                <span>
                  {isSubmitting
                    ? "Enviando a Veliki Ústiug..."
                    : "Enviar carta a Veliki Ústiug"}
                </span>
              </button>

              {longitudCarta > 0 && !isSubmitting && (
                <p className="text-xs text-center text-[#3e4451]">
                  Tu carta viajará directa a la cabaña de Ded Moroz en Veliki Ústiug.
                </p>
              )}
            </form>
          </div>
        </section>

        {/* Panel derecho: Buzón postal navideño con estética laca Zhostovo */}
        <section
          aria-labelledby={mailboxHeadingId}
          className="lg:col-span-7 bg-[#fffdf9] rounded-2xl border border-[#d4cdc1] shadow-[0_14px_36px_-16px_rgba(11,11,13,0.22)] overflow-hidden"
        >
          <div
            style={{ backgroundColor: "#0B0B0D" }}
            className="zhostovo-header relative text-[#EAE6DF] px-5 sm:px-7 pt-5 pb-0 overflow-hidden"
          >
            {/* Motivo ornamental Zhostovo (laca negra #0B0B0D, amarillo #F2C14E y rojo #8B1A1A) */}
            <svg
              aria-hidden="true"
              viewBox="0 0 240 110"
              className="pointer-events-none absolute right-0 top-0 h-28 w-56 opacity-90"
              fill="none"
            >
              <path
                d="M28 16C78 8 122 30 166 10c24-10 44-4 64 12"
                stroke="#F2C14E"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M66 54c28 12 64 6 94-12"
                stroke="#F2C14E"
                strokeWidth="1.4"
                strokeDasharray="3 4"
                strokeLinecap="round"
              />
              {/* Flor principal Zhostovo roja y dorada */}
              <circle cx="176" cy="36" r="18" fill="#8B1A1A" stroke="#F2C14E" strokeWidth="1.6" />
              <circle cx="176" cy="36" r="11" fill="#C92A2A" />
              <circle cx="176" cy="36" r="5.5" fill="#F2C14E" />
              {/* Capullos amarillos y rojos */}
              <circle cx="144" cy="24" r="9.5" fill="#C92A2A" stroke="#F2C14E" strokeWidth="1.2" />
              <circle cx="144" cy="24" r="3.5" fill="#F2C14E" />
              <circle cx="206" cy="22" r="7" fill="#F2C14E" />
              <circle cx="206" cy="22" r="3" fill="#8B1A1A" />
              <circle cx="212" cy="50" r="6" fill="#C92A2A" stroke="#F2C14E" strokeWidth="1" />
              {/* Hojas de laca en verde bosque con filete dorado */}
              <path
                d="M124 42c14-12 28-14 40-4-12 10-26 12-40 4Z"
                fill="#163828"
                stroke="#F2C14E"
                strokeWidth="1.2"
              />
              <path
                d="M180 60c10-12 24-16 36-8-10 12-22 16-36 8Z"
                fill="#163828"
                stroke="#F2C14E"
                strokeWidth="1.2"
              />
            </svg>

            <div className="relative mb-5 pr-24 sm:pr-44">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#F2C14E]">
                Oficina Central • Residencia de Ded Moroz
              </p>
              <h2
                id={mailboxHeadingId}
                className="font-serif text-2xl font-bold text-[#EAE6DF] mt-0.5"
              >
                Buzón postal navideño
              </h2>
            </div>

            {/* Fila inferior: pestañas a la izquierda y estado "Veliki Ústiug activo" al nivel de "Cartas recientes" */}
            <div className="relative flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
              <div
                role="tablist"
                aria-label="Vistas del buzón postal navideño"
                className="flex items-stretch gap-2 overflow-x-auto"
              >
                <button
                  ref={tabPostalRef}
                  type="button"
                  role="tab"
                  id="tab-postal"
                  aria-selected={activeTab === "postal"}
                  tabIndex={activeTab === "postal" ? 0 : -1}
                  onClick={() => seleccionarTab("postal")}
                  onKeyDown={manejarTecladoTabs}
                  className={`shrink-0 min-h-12 px-4 py-2.5 text-sm sm:text-base font-semibold rounded-t-xl transition-colors cursor-pointer ${
                    activeTab === "postal"
                      ? "bg-[#fffdf9] text-[#8B1A1A]"
                      : "text-[#EAE6DF] hover:bg-white/10"
                  }`}
                >
                  Postal de Ded Moroz
                </button>

                <button
                  ref={tabRecientesRef}
                  type="button"
                  role="tab"
                  id="tab-recientes"
                  aria-selected={activeTab === "recientes"}
                  tabIndex={activeTab === "recientes" ? 0 : -1}
                  onClick={() => seleccionarTab("recientes")}
                  onKeyDown={manejarTecladoTabs}
                  className={`shrink-0 min-h-12 px-4 py-2.5 text-sm sm:text-base font-semibold rounded-t-xl transition-colors inline-flex items-center gap-2 cursor-pointer ${
                    activeTab === "recientes"
                      ? "bg-[#fffdf9] text-[#1B365D]"
                      : "text-[#EAE6DF] hover:bg-white/10"
                  }`}
                >
                  <span>Cartas recientes</span>
                  <span
                    className={`inline-flex items-center justify-center min-w-6 h-6 px-1.5 rounded-full text-xs font-bold tabular-nums ${
                      activeTab === "recientes"
                        ? "bg-[#1B365D]/15 text-[#1B365D]"
                        : "bg-[#F2C14E]/25 text-[#F2C14E]"
                    }`}
                  >
                    {cartasRecientes.length}
                  </span>
                </button>
              </div>

              <span className="mb-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#F2C14E]/60 bg-[#8B1A1A]/80 px-3 py-1 text-xs font-semibold text-[#EAE6DF] shrink-0">
                <span className="w-2 h-2 rounded-full bg-[#F2C14E]" aria-hidden="true" />
                Veliki Ústiug activo
              </span>
            </div>
          </div>

          <div className="p-5 sm:p-7">
            {/* Panel 1: Postal de Ded Moroz */}
            <div
              role="tabpanel"
              id="panel-postal"
              aria-labelledby="tab-postal"
              hidden={activeTab !== "postal"}
              tabIndex={activeTab === "postal" && !postalActual && !isSubmitting ? 0 : undefined}
            >
              {isSubmitting ? (
                <div className="rounded-2xl border-2 border-dashed border-[#1B365D]/35 bg-[#EAE6DF]/60 p-6 sm:p-10 text-center space-y-4">
                  <div
                    className="mx-auto w-16 h-16 rounded-full bg-[#8B1A1A]/10 text-[#8B1A1A] flex items-center justify-center animate-bounce"
                    aria-hidden="true"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="w-8 h-8"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M2 7h15l4 4v6H2z" />
                      <path d="M17 7v4h4" />
                      <circle cx="7" cy="17" r="2" />
                      <circle cx="16" cy="17" r="2" />
                    </svg>
                  </div>
                  <p className="font-serif text-xl sm:text-2xl font-bold text-[#0B0B0D]">
                    Los elfos están entregando tu carta...
                  </p>
                  <p className="text-sm text-[#3e4451] max-w-md mx-auto">
                    La troika está cruzando la nevada rumbo a la residencia de Ded Moroz en Veliki
                    Ústiug. En unos segundos tendrás tu postal de respuesta.
                  </p>
                  <div className="max-w-xs mx-auto pt-1">
                    <progress
                      className="elf-progress"
                      aria-label="Los elfos están entregando tu carta"
                    />
                  </div>
                </div>
              ) : postalActual ? (() => {
                const { cuerpo, firma } = separarFirmaPostal(postalActual.respuesta);
                return (
                  <article
                    aria-label={`Postal de Ded Moroz para ${postalActual.nombre}`}
                    className="postcard-stamp-frame rounded-sm shadow-[0_12px_28px_-10px_rgba(11,11,13,0.25)]"
                  >
                    <div className="border border-[#c7bfb2] bg-[#faf7f0] overflow-hidden">
                      <PostalGarlandTrim compact />
                      <div className="postcard-paper p-5 sm:p-7">
                        {/* Cabecera de postal: destinatario, matasellos y estampilla dentada */}
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b-2 border-dotted border-[#bfb5a4]">
                          <div className="space-y-1">
                            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#8B1A1A]">
                              <span>Correo Aéreo</span>
                              <span aria-hidden="true">•</span>
                              <span>Veliki Ústiug</span>
                            </p>
                            <p className="font-hand text-2xl sm:text-[26px] font-bold text-[#0B0B0D] leading-tight">
                              Para: {postalActual.nombre}
                            </p>
                            <p className="text-sm text-[#3e4451]">
                              Destino:{" "}
                              <span className="font-semibold text-[#0B0B0D]">
                                {postalActual.ciudad}
                              </span>{" "}
                              • {formatearFechaCorta(postalActual.createdAt)}
                            </p>
                            <div className="pt-1 flex flex-wrap gap-1.5">
                              <span className="inline-flex items-center rounded-full bg-[#163828]/10 border border-[#163828]/25 px-2.5 py-0.5 text-[11px] font-semibold text-[#163828]">
                                Espíritu {postalActual.nivel_espiritu_navideno}/10
                              </span>
                              <span className="inline-flex items-center rounded-full bg-[#1B365D]/10 border border-[#1B365D]/25 px-2.5 py-0.5 text-[11px] font-semibold text-[#1B365D]">
                                {postalActual.personalidad}
                              </span>
                            </div>
                          </div>

                          {/* Matasellos + Estampilla con borde dentado */}
                          <div
                            className="self-start sm:self-auto flex items-center gap-2 select-none"
                            aria-hidden="true"
                          >
                            <div className="relative flex items-center">
                              <div className="w-18 h-18 rounded-full border-2 border-[#1B365D]/70 flex flex-col items-center justify-center text-center -rotate-12 bg-[#faf7f0]/85 px-1 shadow-2xs">
                                <span className="text-[7px] font-bold uppercase tracking-wider text-[#1B365D]">
                                  Veliki Ústiug
                                </span>
                                <span className="my-0.5 w-11 border-t border-[#1B365D]/45" />
                                <span className="text-[9px] font-serif font-bold text-[#8B1A1A]">
                                  INVIERNO
                                </span>
                                <span className="text-[7px] uppercase tracking-widest text-[#163828]">
                                  Expreso
                                </span>
                              </div>
                            </div>

                            {/* Sello postal perforado */}
                            <div className="mini-stamp-perforated shadow-xs rotate-2">
                              <EstampillaSvg id={postalActual.estampilla} className="block w-14 h-16" />
                            </div>
                          </div>
                        </div>

                        {/* Mensaje manuscrito de Ded Moroz */}
                        <div className="py-5">
                          <p className="font-hand text-[22px] sm:text-[24px] leading-[2.15rem] text-[#0B0B0D] whitespace-pre-line">
                            {cuerpo}
                          </p>

                          {/* Firma manuscrita con sello de lacre */}
                          <div className="mt-5 flex items-center justify-between gap-4 flex-wrap">
                            <p className="font-hand text-[26px] sm:text-[30px] font-bold text-[#8B1A1A] leading-none">
                              {firma}
                            </p>
                            <div
                              aria-hidden="true"
                              className="w-11 h-11 rounded-full bg-[#8B1A1A] text-[#EAE6DF] border-2 border-[#0B0B0D]/40 shadow-inner flex items-center justify-center font-serif text-xs font-bold tracking-wider -rotate-6"
                            >
                              D.M.
                            </div>
                          </div>
                        </div>

                        {/* Pie de postal con referencia a la carta enviada */}
                        <div className="pt-4 border-t-2 border-dotted border-[#bfb5a4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <p className="text-xs text-[#3e4451] italic line-clamp-2">
                            {postalActual.carta
                              ? `Tu carta: “${postalActual.carta}”`
                              : "Postal archivada en el correo oficial de Veliki Ústiug."}
                          </p>
                          <div className="shrink-0 flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={descargarPdf}
                              disabled={isGenerandoPdf}
                              className="min-h-10 rounded-lg border border-[#8B1A1A] bg-[#8B1A1A] px-3.5 py-2 text-xs font-semibold text-[#EAE6DF] hover:bg-[#6f1414] disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer"
                            >
                              {isGenerandoPdf ? "Preparando PDF..." : "Descargar postal en PDF"}
                            </button>
                            <button
                              type="button"
                              onClick={() => nombreRef.current?.focus()}
                              className="min-h-10 rounded-lg border border-[#c4bcb0] bg-white px-3.5 py-2 text-xs font-semibold text-[#0B0B0D] hover:border-[#8B1A1A] hover:text-[#8B1A1A] transition-colors cursor-pointer"
                            >
                              Escribir otra carta
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })() : (
                <div className="rounded-2xl border border-dashed border-[#1B365D]/35 bg-[#EAE6DF]/60 p-6 sm:p-10 text-center space-y-3">
                  <div
                    className="mx-auto w-14 h-14 rounded-full bg-[#1B365D]/10 text-[#1B365D] flex items-center justify-center"
                    aria-hidden="true"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="w-7 h-7"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M22 12h-6l-2 3h-4l-2-3H2" />
                      <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
                    </svg>
                  </div>
                  <h3 className="font-serif text-xl font-bold text-[#0B0B0D]">
                    Tu buzón está esperando tu primera carta
                  </h3>
                  <p className="text-sm sm:text-base text-[#3e4451] max-w-md mx-auto leading-relaxed">
                    Escribe tu nombre, tu ciudad y tus deseos en el panel izquierdo. En cuanto la
                    envíes, llegará aquí tu postal firmada por Ded Moroz desde Veliki Ústiug.
                  </p>
                </div>
              )}
            </div>

            {/* Panel 2: Cartas recientes */}
            <div
              role="tabpanel"
              id="panel-recientes"
              aria-labelledby="tab-recientes"
              hidden={activeTab !== "recientes"}
              tabIndex={activeTab === "recientes" && cartasRecientes.length === 0 ? 0 : undefined}
            >
              {isLoadingRecientes ? (
                <p className="text-sm text-[#3e4451] py-6 text-center">
                  Revisando las sacas de correo de Veliki Ústiug...
                </p>
              ) : errorRecientes ? (
                <div
                  role="alert"
                  className="rounded-xl border border-[#8B1A1A]/40 bg-[#fef2f2] p-4 text-sm text-[#8B1A1A] flex items-center justify-between gap-3"
                >
                  <span>{errorRecientes}</span>
                  <button
                    type="button"
                    onClick={() => void cargarCartasRecientes()}
                    className="shrink-0 min-h-10 rounded-lg border border-[#8B1A1A]/40 bg-white px-3 py-1.5 font-semibold hover:bg-[#fef2f2] cursor-pointer"
                  >
                    Reintentar
                  </button>
                </div>
              ) : cartasRecientes.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#1B365D]/35 bg-[#EAE6DF]/60 p-6 sm:p-10 text-center space-y-2">
                  <p className="font-serif text-lg font-bold text-[#0B0B0D]">
                    Aún no hay cartas en la saca de hoy
                  </p>
                  <p className="text-sm text-[#3e4451]">
                    Cuando envíes una carta a Veliki Ústiug aparecerá registrada en este historial.
                  </p>
                </div>
              ) : (
                <ul className="space-y-3.5">
                  {cartasRecientes.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-xl border border-[#d4cdc1] bg-[#faf7f0] p-4 sm:p-5 transition-colors hover:border-[#1B365D]/50"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2 mb-2.5">
                        <div>
                          <h3 className="font-semibold text-base text-[#0B0B0D]">
                            {item.nombre}{" "}
                            <span className="font-normal text-[#3e4451]">
                              desde {item.ciudad}
                            </span>
                          </h3>
                          <p className="text-xs text-[#3e4451]">
                            {formatearFechaCorta(item.createdAt)}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setPostalActual(item);
                            setActiveTab("postal");
                          }}
                          className="min-h-10 rounded-lg border border-[#1B365D]/35 bg-[#1B365D]/10 px-3 py-1.5 text-xs font-semibold text-[#1B365D] hover:bg-[#1B365D] hover:text-white transition-colors cursor-pointer"
                        >
                          Ver postal de {item.nombre}
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 mb-2.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#163828] px-2.5 py-0.5 text-xs font-semibold text-[#EAE6DF]">
                          <span aria-hidden="true">★</span>
                          Espíritu navideño: {item.nivel_espiritu_navideno}/10
                        </span>
                        <span className="inline-flex items-center rounded-full border border-[#8B1A1A]/30 bg-[#8B1A1A]/10 px-2.5 py-0.5 text-xs font-semibold text-[#8B1A1A]">
                          {item.personalidad}
                        </span>
                      </div>

                      <p className="text-sm text-[#0B0B0D]/85 leading-relaxed line-clamp-3">
                        “{item.respuesta}”
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
