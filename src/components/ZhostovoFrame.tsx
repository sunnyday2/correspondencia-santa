import type { ReactNode } from "react";

function ZhostovoCornerFlower({
  position,
}: {
  position: "top-left" | "top-right" | "bottom-left" | "bottom-right";
}) {
  const transformClass = {
    "top-left": "top-1.5 left-1.5",
    "top-right": "top-1.5 right-1.5 -scale-x-100",
    "bottom-left": "bottom-1.5 left-1.5 -scale-y-100",
    "bottom-right": "bottom-1.5 right-1.5 -scale-x-100 -scale-y-100",
  }[position];

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 160 160"
      className={`pointer-events-none absolute z-30 w-18 h-18 sm:w-28 sm:h-28 lg:w-32 lg:h-32 ${transformClass}`}
      fill="none"
    >
      {/* Volutas doradas siguiendo la esquina del recuadro */}
      <path
        d="M12 136C12 96 26 70 48 56M136 12C96 12 70 26 56 48"
        stroke="#F2C14E"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M18 110C28 84 40 70 58 60M110 18C84 28 70 40 60 58"
        stroke="#F2C14E"
        strokeWidth="1.6"
        strokeLinecap="round"
      />

      {/* Hojas verdes de pino y laca con filete dorado */}
      <path
        d="M22 86C14 68 20 52 38 48C36 66 32 78 22 86Z"
        fill="#163828"
        stroke="#F2C14E"
        strokeWidth="1.4"
      />
      <path
        d="M86 22C68 14 52 20 48 38C66 36 78 32 86 22Z"
        fill="#163828"
        stroke="#F2C14E"
        strokeWidth="1.4"
      />
      <path
        d="M44 76C54 62 70 58 84 64C72 76 58 80 44 76Z"
        fill="#163828"
        stroke="#F2C14E"
        strokeWidth="1.2"
      />

      {/* Flor principal Zhostovo roja y oro en la esquina */}
      <g transform="translate(42 42)">
        <path
          d="M0-28C8-18 10-8 0 0C-10-8-8-18 0-28Z"
          fill="#C92A2A"
          stroke="#F2C14E"
          strokeWidth="1.3"
        />
        <path
          d="M28 0C18 8 8 10 0 0C8-10 18-8 28 0Z"
          fill="#C92A2A"
          stroke="#F2C14E"
          strokeWidth="1.3"
        />
        <path
          d="M0 28C-8 18-10 8 0 0C10 8 8 18 0 28Z"
          fill="#8B1A1A"
          stroke="#F2C14E"
          strokeWidth="1.3"
        />
        <path
          d="M-28 0C-18-8-8-10 0 0C-8 10-18 8-28 0Z"
          fill="#8B1A1A"
          stroke="#F2C14E"
          strokeWidth="1.3"
        />
        <path
          d="M20-20C18-7 10 0 0 0C0-10 7-18 20-20Z"
          fill="#E03E3E"
          stroke="#F2C14E"
          strokeWidth="1.2"
        />
        <path
          d="M-20-20C-7-18 0-10 0 0C-10 0-18-7-20-20Z"
          fill="#E03E3E"
          stroke="#F2C14E"
          strokeWidth="1.2"
        />
        <path
          d="M20 20C7 18 0 10 0 0C10 0 18 7 20 20Z"
          fill="#A81D1D"
          stroke="#F2C14E"
          strokeWidth="1.2"
        />
        <path
          d="M-20 20C-18 7-10 0 0 0C0 10-7 18-20 20Z"
          fill="#A81D1D"
          stroke="#F2C14E"
          strokeWidth="1.2"
        />
        <circle cx="0" cy="0" r="8.5" fill="#F2C14E" stroke="#8B1A1A" strokeWidth="1.4" />
        <circle cx="0" cy="0" r="3.5" fill="#8B1A1A" />
      </g>

      {/* Bayas rojas de serbal con destello dorado */}
      <circle cx="20" cy="118" r="4.5" fill="#D62828" stroke="#F2C14E" strokeWidth="1" />
      <circle cx="30" cy="108" r="3.5" fill="#D62828" stroke="#F2C14E" strokeWidth="0.9" />
      <circle cx="118" cy="20" r="4.5" fill="#D62828" stroke="#F2C14E" strokeWidth="1" />
      <circle cx="108" cy="30" r="3.5" fill="#D62828" stroke="#F2C14E" strokeWidth="0.9" />
      <circle cx="76" cy="48" r="3" fill="#F2C14E" />
      <circle cx="48" cy="76" r="3" fill="#F2C14E" />
    </svg>
  );
}

function ZhostovoTopCrest() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 260 64"
      className="pointer-events-none mx-auto w-48 sm:w-64 h-12 sm:h-16"
      fill="none"
    >
      <path
        d="M24 34C64 46 96 42 120 28M236 34C196 46 164 42 140 28"
        stroke="#F2C14E"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M78 30C92 18 106 16 118 26C106 34 92 36 78 30Z"
        fill="#163828"
        stroke="#F2C14E"
        strokeWidth="1.2"
      />
      <path
        d="M182 30C168 18 154 16 142 26C154 34 168 36 182 30Z"
        fill="#163828"
        stroke="#F2C14E"
        strokeWidth="1.2"
      />
      <g transform="translate(130 28)">
        <path
          d="M0-20C6-12 7-5 0 0C-7-5-6-12 0-20Z"
          fill="#E03E3E"
          stroke="#F2C14E"
          strokeWidth="1.2"
        />
        <path
          d="M18-4C12 4 6 6 0 0C4-8 10-10 18-4Z"
          fill="#C92A2A"
          stroke="#F2C14E"
          strokeWidth="1.2"
        />
        <path
          d="M-18-4C-10-10-4-8 0 0C-6 6-12 4-18-4Z"
          fill="#C92A2A"
          stroke="#F2C14E"
          strokeWidth="1.2"
        />
        <path
          d="M12 16C4 14 0 8 0 0C8 2 12 8 12 16Z"
          fill="#8B1A1A"
          stroke="#F2C14E"
          strokeWidth="1.1"
        />
        <path
          d="M-12 16C-12 8-8 2 0 0C0 8-4 14-12 16Z"
          fill="#8B1A1A"
          stroke="#F2C14E"
          strokeWidth="1.1"
        />
        <circle cx="0" cy="0" r="6" fill="#F2C14E" stroke="#8B1A1A" strokeWidth="1.2" />
      </g>
      <circle cx="54" cy="36" r="3.2" fill="#D62828" stroke="#F2C14E" strokeWidth="0.9" />
      <circle cx="64" cy="40" r="2.6" fill="#D62828" stroke="#F2C14E" strokeWidth="0.8" />
      <circle cx="206" cy="36" r="3.2" fill="#D62828" stroke="#F2C14E" strokeWidth="0.9" />
      <circle cx="196" cy="40" r="2.6" fill="#D62828" stroke="#F2C14E" strokeWidth="0.8" />
    </svg>
  );
}

export function ZhostovoFrame({ children }: { children: ReactNode }) {
  return (
    <div className="w-full max-w-7xl mx-auto px-2.5 sm:px-6 py-4 sm:py-8">
      <div className="relative rounded-[28px] border-2 border-[#F2C14E] bg-[#0B0B0D]/95 p-1.5 sm:p-2.5 shadow-[0_24px_70px_-12px_rgba(0,0,0,0.78)]">
        {/* Segundo marco interior rojo y oro estilo placa Zhostovo */}
        <div className="relative rounded-[22px] border border-[#8B1A1A] ring-1 ring-[#F2C14E]/60 bg-[#0B0B0D] overflow-hidden">
          <ZhostovoCornerFlower position="top-left" />
          <ZhostovoCornerFlower position="top-right" />
          <ZhostovoCornerFlower position="bottom-left" />
          <ZhostovoCornerFlower position="bottom-right" />

          <div className="relative z-10">
            <div className="pt-2">
              <ZhostovoTopCrest />
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
