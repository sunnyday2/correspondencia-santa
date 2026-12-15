"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { MAX_CARTA_LENGTH, type CartaInput, type CartaRegistro } from "@/lib/santa";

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
      "Querido Santa, este año quiero pedir mucha salud, unión y momentos felices alrededor de la mesa para toda mi familia.",
  },
  {
    id: "rodolfo",
    etiqueta: "Saludo a Rodolfo y elfos",
    texto:
      "¡Hola Santa! Mándales un abrazo enorme a Rodolfo y a todos los elfos del taller. Espero que el chocolate caliente no falte en el Polo Norte.",
  },
  {
    id: "proposito",
    etiqueta: "Un regalo con ilusión",
    texto:
      "Este año me esforcé mucho por ayudar en casa y aprender cosas nuevas. Me encantaría recibir un libro de aventuras o una sorpresa bajo el árbol.",
  },
  {
    id: "gratitud",
    etiqueta: "Agradecimiento navideño",
    texto:
      "Solo quería escribirte para agradecer por la magia de cada diciembre y desear que el trineo tenga un viaje seguro y lleno de estrellas.",
  },
];

function validarCampo(campo: FieldName, valor: string): string | undefined {
  const limpio = valor.trim();
  if (campo === "nombre" && !limpio) {
    return "Escribe tu nombre para que Santa sepa a quién responder.";
  }
  if (campo === "ciudad" && !limpio) {
    return "Indica tu ciudad para orientar el trineo.";
  }
  if (campo === "carta") {
    if (!limpio) {
      return "Escribe tu carta para Santa antes de enviarla.";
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
  const [postalActual, setPostalActual] = useState<CartaRegistro | null>(null);

  const [cartasRecientes, setCartasRecientes] = useState<CartaRegistro[]>([]);
  const [isLoadingRecientes, setIsLoadingRecientes] = useState(true);
  const [errorRecientes, setErrorRecientes] = useState<string | null>(null);

  const nombreRef = useRef<HTMLInputElement>(null);
  const ciudadRef = useRef<HTMLInputElement>(null);
  const cartaRef = useRef<HTMLTextAreaElement>(null);
  const tabPostalRef = useRef<HTMLButtonElement>(null);
  const tabRecientesRef = useRef<HTMLButtonElement>(null);

  async function cargarCartasRecientes() {
    try {
      setErrorRecientes(null);
      const res = await fetch("/api/carta", { cache: "no-store" });
      if (!res.ok) {
        throw new Error("No se pudieron cargar las cartas recientes.");
      }
      const data = (await res.json()) as { cartas?: CartaRegistro[] };
      setCartasRecientes(Array.isArray(data.cartas) ? data.cartas : []);
    } catch {
      setErrorRecientes("No pudimos consultar el buzón de cartas recientes en este momento.");
    } finally {
      setIsLoadingRecientes(false);
    }
  }

  useEffect(() => {
    void cargarCartasRecientes();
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
    setLiveAnnouncement("Los elfos están entregando tu carta al Polo Norte.");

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
        }),
      });

      const payload = (await res.json()) as {
        carta?: CartaRegistro;
        error?: string;
        fieldErrors?: FieldErrors;
      };

      if (!res.ok || !payload.carta) {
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

      const nuevaCarta = payload.carta;
      setPostalActual(nuevaCarta);
      setCartasRecientes((prev) => [
        nuevaCarta,
        ...prev.filter((item) => item.id !== nuevaCarta.id),
      ]);
      setCarta("");
      setTouched({});
      setFieldErrors({});
      setLiveAnnouncement(
        `¡Llegó una postal de Santa para ${nuevaCarta.nombre} en ${nuevaCarta.ciudad}!`,
      );
    } catch {
      setSubmitError(
        "No pudimos comunicarnos con el taller del Polo Norte. Revisa tu conexión e inténtalo otra vez.",
      );
      setLiveAnnouncement("Error de conexión al enviar la carta.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function manejarTecladoTabs(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      const siguiente: ActiveTab = activeTab === "postal" ? "recientes" : "postal";
      setActiveTab(siguiente);
      if (siguiente === "postal") tabPostalRef.current?.focus();
      else tabRecientesRef.current?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      setActiveTab("postal");
      tabPostalRef.current?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      setActiveTab("recientes");
      tabRecientesRef.current?.focus();
    }
  }

  const longitudCarta = carta.trim().length;
  const caracteresRestantes = MAX_CARTA_LENGTH - carta.length;

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
      {/* Región viva centralizada para anuncios accesibles sin ruido excesivo */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Panel izquierdo: Formulario de carta */}
        <section
          aria-labelledby={formHeadingId}
          className="lg:col-span-5 bg-[#fffdf8] rounded-2xl border border-[#e4d4be] shadow-[0_12px_34px_-14px_rgba(62,32,20,0.18)] overflow-hidden"
        >
          <div className="h-2.5 postal-trim" aria-hidden="true" />
          <div className="p-5 sm:p-7">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#195338]">
                  Envío urgente • Polo Norte
                </p>
                <h2
                  id={formHeadingId}
                  className="font-serif text-2xl font-bold text-[#1e2420] mt-1"
                >
                  Escribe tu carta
                </h2>
              </div>
              <span
                className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#a31c24]/10 text-[#a31c24] border border-[#a31c24]/25 shrink-0"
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

            <p className="text-sm text-[#524a44] mb-5">
              Completa tus datos y cuéntale tus deseos navideños a Santa. Los campos marcados con{" "}
              <span className="font-semibold text-[#a31c24]" aria-hidden="true">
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
                  className="block text-sm font-semibold text-[#1e2420] mb-1.5"
                >
                  Tu nombre{" "}
                  <span className="text-[#a31c24]" aria-hidden="true">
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
                  className={`w-full min-h-12 rounded-xl border bg-white px-3.5 py-2.5 text-base text-[#1e2420] placeholder:text-[#786f68] transition-colors ${
                    fieldErrors.nombre
                      ? "border-[#b42318] bg-[#fef3f2]"
                      : "border-[#c8b69e] hover:border-[#8f795e]"
                  }`}
                />
                {fieldErrors.nombre && (
                  <p
                    id="nombre-error"
                    className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-[#b42318]"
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
                  className="block text-sm font-semibold text-[#1e2420] mb-1.5"
                >
                  Tu ciudad{" "}
                  <span className="text-[#a31c24]" aria-hidden="true">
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
                  className={`w-full min-h-12 rounded-xl border bg-white px-3.5 py-2.5 text-base text-[#1e2420] placeholder:text-[#786f68] transition-colors ${
                    fieldErrors.ciudad
                      ? "border-[#b42318] bg-[#fef3f2]"
                      : "border-[#c8b69e] hover:border-[#8f795e]"
                  }`}
                />
                {fieldErrors.ciudad && (
                  <p
                    id="ciudad-error"
                    className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-[#b42318]"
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
                <p className="text-xs font-semibold uppercase tracking-wide text-[#524a44] mb-2">
                  Sugerencias rápidas para tu carta
                </p>
                <div className="flex flex-wrap gap-2">
                  {SUGERENCIAS_RAPIDAS.map((sugerencia) => (
                    <button
                      key={sugerencia.id}
                      type="button"
                      onClick={() => aplicarSugerencia(sugerencia.texto)}
                      className="min-h-10 rounded-full border border-[#d4c0a5] bg-[#fbf4e7] px-3.5 py-1.5 text-xs sm:text-sm font-medium text-[#3b2f28] hover:border-[#a31c24] hover:bg-[#a31c24]/10 hover:text-[#7f151b] active:scale-[0.99] transition-colors cursor-pointer"
                    >
                      + {sugerencia.etiqueta}
                    </button>
                  ))}
                </div>
              </div>

              {/* Campo: Tu carta para Santa */}
              <div>
                <div className="flex items-baseline justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="carta"
                    className="block text-sm font-semibold text-[#1e2420]"
                  >
                    Tu carta para Santa{" "}
                    <span className="text-[#a31c24]" aria-hidden="true">
                      *
                    </span>
                  </label>
                  <span
                    id="carta-contador"
                    className={`text-xs font-medium tabular-nums ${
                      caracteresRestantes <= 40
                        ? "text-[#a31c24] font-semibold"
                        : "text-[#524a44]"
                    }`}
                  >
                    {carta.length} / {MAX_CARTA_LENGTH}
                  </span>
                </div>
                <p id="carta-ayuda" className="text-xs text-[#524a44] mb-2">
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
                  placeholder="Querido Santa, este año quiero desearte..."
                  className={`w-full rounded-xl border bg-white px-3.5 py-3 text-base leading-relaxed text-[#1e2420] placeholder:text-[#786f68] resize-y min-h-36 transition-colors ${
                    fieldErrors.carta
                      ? "border-[#b42318] bg-[#fef3f2]"
                      : "border-[#c8b69e] hover:border-[#8f795e]"
                  }`}
                />
                {fieldErrors.carta && (
                  <p
                    id="carta-error"
                    className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-[#b42318]"
                  >
                    <span role="img" aria-label="Error" className="shrink-0">
                      ⚠️
                    </span>
                    <span>{fieldErrors.carta}</span>
                  </p>
                )}
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#b42318]/40 bg-[#fef3f2] px-4 py-3 text-sm font-medium text-[#8a1c13]"
                >
                  {submitError}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-12 rounded-xl bg-[#a31c24] hover:bg-[#84141b] disabled:bg-[#a31c24]/65 text-white font-semibold text-base px-5 py-3 shadow-sm transition-colors flex items-center justify-center gap-2.5 cursor-pointer disabled:cursor-wait"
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
                    ? "Enviando al Polo Norte..."
                    : "Enviar carta al Polo Norte"}
                </span>
              </button>

              {longitudCarta > 0 && !isSubmitting && (
                <p className="text-xs text-center text-[#524a44]">
                  Tu carta viajará directa al taller postal de Santa.
                </p>
              )}
            </form>
          </div>
        </section>

        {/* Panel derecho: Buzón postal navideño */}
        <section
          aria-labelledby={mailboxHeadingId}
          className="lg:col-span-7 bg-[#fffdf8] rounded-2xl border border-[#e4d4be] shadow-[0_12px_34px_-14px_rgba(62,32,20,0.18)] overflow-hidden"
        >
          <div className="bg-[#195338] text-white px-5 sm:px-7 pt-5 pb-0">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#f3dfb6]">
                  Oficina Central • Cabaña de Santa
                </p>
                <h2 id={mailboxHeadingId} className="font-serif text-2xl font-bold mt-0.5">
                  Buzón postal navideño
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-[#fdf4e3]">
                <span className="w-2 h-2 rounded-full bg-[#f3dfb6]" aria-hidden="true" />
                Servicio activo
              </span>
            </div>

            {/* Pestañas accesibles en una sola fila */}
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
                onClick={() => setActiveTab("postal")}
                onKeyDown={manejarTecladoTabs}
                className={`shrink-0 min-h-12 px-4 py-2.5 text-sm sm:text-base font-semibold rounded-t-xl transition-colors cursor-pointer ${
                  activeTab === "postal"
                    ? "bg-[#fffdf8] text-[#84141b]"
                    : "text-[#f2efe8] hover:bg-white/10"
                }`}
              >
                Postal de Santa
              </button>

              <button
                ref={tabRecientesRef}
                type="button"
                role="tab"
                id="tab-recientes"
                aria-selected={activeTab === "recientes"}
                tabIndex={activeTab === "recientes" ? 0 : -1}
                onClick={() => setActiveTab("recientes")}
                onKeyDown={manejarTecladoTabs}
                className={`shrink-0 min-h-12 px-4 py-2.5 text-sm sm:text-base font-semibold rounded-t-xl transition-colors inline-flex items-center gap-2 cursor-pointer ${
                  activeTab === "recientes"
                    ? "bg-[#fffdf8] text-[#195338]"
                    : "text-[#f2efe8] hover:bg-white/10"
                }`}
              >
                <span>Cartas recientes</span>
                <span
                  className={`inline-flex items-center justify-center min-w-6 h-6 px-1.5 rounded-full text-xs font-bold tabular-nums ${
                    activeTab === "recientes"
                      ? "bg-[#195338]/15 text-[#195338]"
                      : "bg-white/20 text-white"
                  }`}
                >
                  {cartasRecientes.length}
                </span>
              </button>
            </div>
          </div>

          <div className="p-5 sm:p-7">
            {/* Panel 1: Postal de Santa */}
            <div
              role="tabpanel"
              id="panel-postal"
              aria-labelledby="tab-postal"
              hidden={activeTab !== "postal"}
              tabIndex={activeTab === "postal" && !postalActual && !isSubmitting ? 0 : undefined}
            >
              {isSubmitting ? (
                <div className="rounded-2xl border-2 border-dashed border-[#d9c5a7] bg-[#fff8ec] p-6 sm:p-10 text-center space-y-4">
                  <div
                    className="mx-auto w-16 h-16 rounded-full bg-[#a31c24]/10 text-[#a31c24] flex items-center justify-center animate-bounce"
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
                  <p className="font-serif text-xl sm:text-2xl font-bold text-[#1e2420]">
                    Los elfos están entregando tu carta...
                  </p>
                  <p className="text-sm text-[#524a44] max-w-md mx-auto">
                    El trineo está cruzando la nevada rumbo a la cabaña de Santa. En unos
                    segundos tendrás tu postal de respuesta.
                  </p>
                  <div className="max-w-xs mx-auto pt-1">
                    <progress
                      className="elf-progress"
                      aria-label="Los elfos están entregando tu carta"
                    />
                  </div>
                </div>
              ) : postalActual ? (
                <article
                  aria-label={`Postal de Santa para ${postalActual.nombre}`}
                  className="rounded-2xl border border-[#d6be9c] shadow-sm overflow-hidden"
                >
                  <div className="h-2 postal-trim" aria-hidden="true" />
                  <div className="postcard-paper p-5 sm:p-7">
                    {/* Cabecera de postal: matasellos y estampilla */}
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#dcc7aa]">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#a31c24]">
                          Postal Oficial • Polo Norte
                        </p>
                        <p className="mt-1 text-base sm:text-lg font-semibold text-[#1e2420]">
                          Para: {postalActual.nombre}
                        </p>
                        <p className="text-sm text-[#524a44]">
                          Destino: {postalActual.ciudad} • {formatearFechaCorta(postalActual.creadaEn)}
                        </p>
                      </div>

                      {/* Estampilla festiva decorativa */}
                      <div
                        className="self-start sm:self-auto flex items-center gap-3"
                        aria-hidden="true"
                      >
                        <div className="w-16 h-16 rounded-full border-2 border-dashed border-[#a31c24]/60 flex flex-col items-center justify-center text-center rotate-[-8deg] bg-[#fffdf8]/80 px-1">
                          <span className="text-[9px] font-bold uppercase tracking-wider text-[#a31c24]">
                            Vía Trineo
                          </span>
                          <span className="text-[10px] font-serif font-bold text-[#195338]">
                            25 DIC
                          </span>
                        </div>
                        <div className="w-14 h-16 border-2 border-[#195338] bg-[#195338]/10 rounded-md p-1.5 flex flex-col items-center justify-between text-[#195338]">
                          <span className="text-lg leading-none">🎄</span>
                          <span className="text-[9px] font-bold uppercase tracking-wider">
                            Polo N.
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Mensaje de Santa */}
                    <div className="py-5">
                      <p className="font-serif text-base sm:text-[17px] leading-8 text-[#24201c] whitespace-pre-line">
                        {postalActual.respuesta}
                      </p>
                    </div>

                    {/* Pie de postal con referencia a la carta enviada */}
                    <div className="pt-4 border-t border-[#dcc7aa] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs text-[#524a44] italic line-clamp-2">
                        Tu mensaje: “{postalActual.carta}”
                      </p>
                      <button
                        type="button"
                        onClick={() => nombreRef.current?.focus()}
                        className="shrink-0 min-h-10 rounded-lg border border-[#c8b69e] bg-white px-3.5 py-2 text-xs font-semibold text-[#1e2420] hover:border-[#a31c24] hover:text-[#a31c24] transition-colors cursor-pointer"
                      >
                        Escribir otra carta
                      </button>
                    </div>
                  </div>
                </article>
              ) : (
                <div className="rounded-2xl border border-dashed border-[#d9c5a7] bg-[#fff8ec] p-6 sm:p-10 text-center space-y-3">
                  <div
                    className="mx-auto w-14 h-14 rounded-full bg-[#195338]/10 text-[#195338] flex items-center justify-center"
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
                  <h3 className="font-serif text-xl font-bold text-[#1e2420]">
                    Tu buzón está esperando tu primera carta
                  </h3>
                  <p className="text-sm sm:text-base text-[#524a44] max-w-md mx-auto leading-relaxed">
                    Escribe tu nombre, tu ciudad y tus deseos en el panel izquierdo. En cuanto la
                    envíes, los elfos traerán aquí tu postal firmada por Santa.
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
                <p className="text-sm text-[#524a44] py-6 text-center">
                  Revisando las sacas de correo del Polo Norte...
                </p>
              ) : errorRecientes ? (
                <div
                  role="alert"
                  className="rounded-xl border border-[#b42318]/40 bg-[#fef3f2] p-4 text-sm text-[#8a1c13] flex items-center justify-between gap-3"
                >
                  <span>{errorRecientes}</span>
                  <button
                    type="button"
                    onClick={() => void cargarCartasRecientes()}
                    className="shrink-0 min-h-10 rounded-lg border border-[#b42318]/40 bg-white px-3 py-1.5 font-semibold hover:bg-[#fef3f2] cursor-pointer"
                  >
                    Reintentar
                  </button>
                </div>
              ) : cartasRecientes.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#d9c5a7] bg-[#fff8ec] p-6 sm:p-10 text-center space-y-2">
                  <p className="font-serif text-lg font-bold text-[#1e2420]">
                    Aún no hay cartas en la saca de hoy
                  </p>
                  <p className="text-sm text-[#524a44]">
                    Cuando envíes una carta al Polo Norte aparecerá registrada en este historial.
                  </p>
                </div>
              ) : (
                <ul className="space-y-3.5">
                  {cartasRecientes.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-xl border border-[#e4d4be] bg-[#fffaf0] p-4 sm:p-5 transition-colors hover:border-[#c9ad85]"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                        <div>
                          <h3 className="font-semibold text-base text-[#1e2420]">
                            {item.nombre}{" "}
                            <span className="font-normal text-[#524a44]">
                              desde {item.ciudad}
                            </span>
                          </h3>
                          <p className="text-xs text-[#524a44]">
                            {formatearFechaCorta(item.creadaEn)}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setPostalActual(item);
                            setActiveTab("postal");
                          }}
                          className="min-h-10 rounded-lg border border-[#195338]/35 bg-[#195338]/10 px-3 py-1.5 text-xs font-semibold text-[#195338] hover:bg-[#195338] hover:text-white transition-colors cursor-pointer"
                        >
                          Ver postal de {item.nombre}
                        </button>
                      </div>

                      <p className="text-sm text-[#352f2a] leading-relaxed line-clamp-3">
                        “{item.carta}”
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
