"use client";

import { useEffect, useId, useRef, useState } from "react";
import { EMISORAS } from "@/lib/radio";

type Estado = "apagada" | "reproduciendo" | "no-disponible";

/**
 * Radio navideña: botón con icono de audífonos para escuchar o apagar y una lista
 * de emisoras (radio group) para elegir la pista. Nunca se reproduce sola.
 */
export function RadioNavidena() {
  const listaId = useId();
  const audioRef = useRef<HTMLAudioElement>(null);
  const [abierta, setAbierta] = useState(false);
  const [emisoraId, setEmisoraId] = useState(EMISORAS[0].id);
  const [estado, setEstado] = useState<Estado>("apagada");
  const [anuncio, setAnuncio] = useState("");

  const emisora = EMISORAS.find((e) => e.id === emisoraId) ?? EMISORAS[0];
  const sonando = estado === "reproduciendo";

  async function reproducir(id: string) {
    const audio = audioRef.current;
    const destino = EMISORAS.find((e) => e.id === id);
    if (!audio || !destino) return;
    if (destino.youtubeId) {
      // Canción con derechos: la reproduce el reproductor incrustado de YouTube.
      audio.pause();
      setEstado("reproduciendo");
      setAnuncio(`Reproduciendo ${destino.titulo}, ${destino.artista}`);
      return;
    }
    if (!destino.src) {
      audio.pause();
      setEstado("no-disponible");
      setAnuncio(`Pista no disponible: ${destino.titulo}`);
      return;
    }
    if (!audio.src.endsWith(destino.src)) {
      audio.src = destino.src;
    }
    try {
      await audio.play();
      setEstado("reproduciendo");
      setAnuncio(`Reproduciendo ${destino.titulo}, ${destino.artista}`);
    } catch {
      // El evento `error` del <audio> ya marca la pista como no disponible.
      if (audio.error) {
        setEstado("no-disponible");
        setAnuncio(`Pista no disponible: ${destino.titulo}`);
      } else {
        setEstado("apagada");
      }
    }
  }

  function apagar() {
    audioRef.current?.pause();
    setEstado("apagada");
    setAnuncio("Música apagada");
  }

  function alternar() {
    if (estado === "reproduciendo") {
      apagar();
    } else {
      void reproducir(emisoraId);
    }
  }

  function elegir(id: string) {
    setEmisoraId(id);
    void reproducir(id);
  }

  useEffect(() => {
    const audio = audioRef.current;
    return () => audio?.pause();
  }, []);

  return (
    <div className="fixed bottom-4 left-4 z-40 flex max-w-[calc(100vw-2rem)] flex-col items-start gap-2">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {anuncio}
      </div>

      {sonando && emisora.youtubeId && (
        <div className="w-72 max-w-full overflow-hidden rounded-xl border border-[#F2C14E]/50 bg-[#0B0B0D] shadow-lg">
          <iframe
            key={emisora.youtubeId}
            title={`${emisora.titulo} - ${emisora.artista} (reproductor de YouTube)`}
            src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(emisora.youtubeId)}?autoplay=1&loop=1&playlist=${encodeURIComponent(emisora.youtubeId)}&rel=0&playsinline=1`}
            allow="autoplay; encrypted-media; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            className="block aspect-video w-full"
          />
        </div>
      )}

      <audio
        ref={audioRef}
        loop
        preload="none"
        onError={() => {
          setEstado("no-disponible");
          setAnuncio(`Pista no disponible: ${emisora.titulo}`);
        }}
      />

      {abierta && (
        <div
          id={listaId}
          className="w-72 max-w-full rounded-2xl border border-[#F2C14E]/50 bg-[#0B0B0D]/95 p-3 text-[#EAE6DF] shadow-lg backdrop-blur-xs"
        >
          <fieldset>
            <legend className="mb-2 text-xs font-bold uppercase tracking-wider text-[#F2C14E]">
              Radio navideña
            </legend>
            <ul className="space-y-1">
              {EMISORAS.map((item) => (
                <li key={item.id}>
                  <label className="flex min-h-10 cursor-pointer items-start gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-[#F2C14E]/10 has-[:checked]:bg-[#8B1A1A]/40 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#F2C14E]">
                    <input
                      type="radio"
                      name="emisora"
                      value={item.id}
                      checked={item.id === emisoraId}
                      onChange={() => elegir(item.id)}
                      className="mt-1 accent-[#F2C14E]"
                    />
                    <span>
                      <span className="block font-semibold leading-tight">{item.titulo}</span>
                      <span className="block text-xs text-[#EAE6DF]/70">{item.artista}</span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
          {estado === "no-disponible" && (
            <p className="mt-2 text-xs text-[#FFB4A8]">
              Pista no disponible. Prueba con otra emisora.
            </p>
          )}
        </div>
      )}

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={alternar}
          aria-pressed={sonando}
          aria-label={sonando ? "Apagar música" : "Escuchar música"}
          title={sonando ? "Apagar música" : "Escuchar música"}
          className={`flex h-11 w-11 items-center justify-center rounded-full border shadow-lg transition-colors cursor-pointer ${
            sonando
              ? "border-[#2EE6A6]/70 bg-[#163828] text-[#2EE6A6]"
              : "border-[#F2C14E]/50 bg-[#0B0B0D]/95 text-[#EAE6DF] hover:border-[#F2C14E] hover:text-[#F2C14E]"
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            className="h-6 w-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 14v-2a9 9 0 0 1 18 0v2" />
            <path d="M21 16a2 2 0 0 1-2 2h-1a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h3z" />
            <path d="M3 16a2 2 0 0 0 2 2h1a1 1 0 0 0 1-1v-3a1 1 0 0 0-1-1H3z" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => setAbierta((v) => !v)}
          aria-expanded={abierta}
          aria-controls={listaId}
          className="min-h-10 max-w-52 truncate rounded-full border border-[#F2C14E]/50 bg-[#0B0B0D]/95 px-3.5 py-1.5 text-xs font-semibold text-[#EAE6DF] shadow-lg hover:border-[#F2C14E] hover:text-[#F2C14E] transition-colors cursor-pointer"
        >
          <span aria-hidden="true">📻 </span>
          <span>{abierta ? "Cerrar lista" : emisora.titulo}</span>
        </button>
      </div>
    </div>
  );
}
