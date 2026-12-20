import Image from "next/image";
import { CorrespondenciaApp } from "@/components/CorrespondenciaApp";
import { RadioNavidena } from "@/components/RadioNavidena";
import { SnowfallBackdrop } from "@/components/SnowfallBackdrop";
import { ZhostovoFrame } from "@/components/ZhostovoFrame";

export default function HomePage() {
  return (
    <div className="relative flex-1 flex flex-col">
      <div className="relative z-10 flex-1">
        <ZhostovoFrame>
          {/* Header con título dorado y escena de Ded Moroz con caballos y trineo */}
          <header className="px-4 sm:px-10 pt-1 pb-6 sm:pb-8 text-center">
            <div className="max-w-4xl mx-auto">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#F2C14E]/50 bg-[#8B1A1A]/40 px-4 py-1.5 text-xs sm:text-sm font-semibold text-[#F2C14E] mb-3">
                <span aria-hidden="true">❄️</span>
                <span>Oficina Postal Oficial de Veliki Ústiug</span>
                <span aria-hidden="true">🎄</span>
              </div>

              <h1 className="font-serif italic text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight title-zhostovo-calligraphy">
                La Correspondencia de Ded Moroz
              </h1>

              <p className="mt-2.5 max-w-2xl mx-auto text-sm sm:text-base lg:text-lg text-[#EAE6DF]/90 leading-relaxed">
                Envía tu carta invernal directo a la residencia de Ded Moroz en Veliki Ústiug y
                recibe en tu buzón una postal llena de magia.
              </p>

              {/* Ilustración principal de Ded Moroz con la troika de tres caballos blancos (tamaño compacto y sin nieve abajo) */}
              <div className="relative mt-4 mx-auto max-w-sm sm:max-w-lg rounded-2xl overflow-hidden bg-[#0B0B0D]">
                <Image
                  src="/images/ded-moroz-troika-header.jpg"
                  alt="Ded Moroz viajando en su trineo rojo y dorado tirado por tres caballos blancos en Veliki Ústiug"
                  width={1344}
                  height={490}
                  sizes="(max-width: 640px) 384px, 512px"
                  preload={true}
                  className="w-full h-auto block object-contain"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-[#0B0B0D] to-transparent"
                />
              </div>
            </div>
          </header>

          <main className="relative z-10">
            <CorrespondenciaApp />
          </main>

          {/* Footer panorámico con la escena invernal nevada */}
          <footer className="relative mt-4 overflow-hidden border-t border-[#F2C14E]/30 bg-[#0B0B0D]">
            <div className="relative w-full h-36 sm:h-48 lg:h-56">
              <Image
                src="/images/nieve-footer.jpg"
                alt="Paisaje invernal nevado con pinos, bayas rojas y cielo estrellado"
                fill
                sizes="(max-width: 1280px) 100vw, 1200px"
                className="object-cover object-bottom"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#0B0B0D] via-[#0B0B0D]/60 to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0B0B0D]/90 via-[#0B0B0D]/55 to-transparent"
              />
              <div className="absolute inset-x-0 bottom-3 sm:bottom-4 px-4 flex justify-center">
                <p className="inline-flex items-center gap-2 rounded-full border border-[#F2C14E]/45 bg-[#0B0B0D]/80 px-4 py-1.5 text-xs sm:text-sm font-medium text-[#EAE6DF] shadow-md">
                  <span>Correo expreso en troika invernal • Veliki Ústiug</span>
                </p>
              </div>
            </div>
          </footer>
        </ZhostovoFrame>
      </div>

      <SnowfallBackdrop />
      <RadioNavidena />
    </div>
  );
}
