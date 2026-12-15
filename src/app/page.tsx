import { CorrespondenciaApp } from "@/components/CorrespondenciaApp";

export default function HomePage() {
  return (
    <div className="flex-1 flex flex-col">
      <header className="pt-8 pb-6 sm:pt-10 sm:pb-8 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#d9c09c] bg-[#fffaf0] px-4 py-1.5 text-xs sm:text-sm font-semibold text-[#84141b] shadow-xs mb-4">
            <span aria-hidden="true">❄️</span>
            <span>Oficina Postal Oficial del Polo Norte</span>
            <span aria-hidden="true">🎄</span>
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#1e2420]">
            La Correspondencia de Santa
          </h1>

          <p className="mt-3 max-w-2xl mx-auto text-base sm:text-lg text-[#4c433c] leading-relaxed">
            Envía tu carta navideña directo al taller de Santa Claus y recibe en tu buzón una
            postal llena de magia invernal.
          </p>
        </div>
      </header>

      <main className="flex-1">
        <CorrespondenciaApp />
      </main>

      <footer className="py-6 px-4 text-center text-xs sm:text-sm text-[#524a44] border-t border-[#e7d8c5]/80 bg-[#fffdf8]/60">
        Correo expreso con trineo y renos • Temporada Navideña
      </footer>
    </div>
  );
}
