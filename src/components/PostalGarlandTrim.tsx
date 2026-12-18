"use client";

interface MicroLed {
  id: number;
  color: string;
  glow: string;
  delay: string;
  duration: string;
}

const MICRO_LEDS: readonly MicroLed[] = [
  { id: 1, color: "#FFE066", glow: "rgb(255 224 102 / 0.95)", delay: "0s", duration: "2.2s" },
  { id: 2, color: "#FF3B5C", glow: "rgb(255 59 92 / 0.95)", delay: "-0.7s", duration: "2.7s" },
  { id: 3, color: "#2EE6A6", glow: "rgb(46 230 166 / 0.95)", delay: "-1.4s", duration: "2.4s" },
  { id: 4, color: "#4CC9F0", glow: "rgb(76 201 240 / 0.95)", delay: "-0.4s", duration: "2.9s" },
  { id: 5, color: "#FF9F1C", glow: "rgb(255 159 28 / 0.95)", delay: "-1.9s", duration: "2.3s" },
  { id: 6, color: "#FFE066", glow: "rgb(255 224 102 / 0.95)", delay: "-1.1s", duration: "2.6s" },
  { id: 7, color: "#FF3B5C", glow: "rgb(255 59 92 / 0.95)", delay: "-2.2s", duration: "2.5s" },
  { id: 8, color: "#2EE6A6", glow: "rgb(46 230 166 / 0.95)", delay: "-0.9s", duration: "2.8s" },
  { id: 9, color: "#4CC9F0", glow: "rgb(76 201 240 / 0.95)", delay: "-1.7s", duration: "2.4s" },
  { id: 10, color: "#FF9F1C", glow: "rgb(255 159 28 / 0.95)", delay: "-0.3s", duration: "2.3s" },
  { id: 11, color: "#FFE066", glow: "rgb(255 224 102 / 0.95)", delay: "-1.5s", duration: "2.7s" },
  { id: 12, color: "#FF3B5C", glow: "rgb(255 59 92 / 0.95)", delay: "-0.8s", duration: "2.5s" },
];

export function PostalGarlandTrim({ compact = false }: { compact?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={`relative w-full postal-trim overflow-visible ${compact ? "h-5" : "h-6"}`}
    >
      {/* Cable ondulado de la guirnalda sobre la franja roja, blanca y verde */}
      <svg
        viewBox="0 0 600 24"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full"
        fill="none"
      >
        <path
          d="M0 10 Q 50 18, 100 10 T 200 10 T 300 10 T 400 10 T 500 10 T 600 10"
          stroke="#0B0B0D"
          strokeWidth="2"
          strokeOpacity="0.72"
        />
      </svg>

      {/* Luces micro-LED de colores brillando */}
      <div className="relative h-full flex items-center justify-around px-3">
        {MICRO_LEDS.map((led, index) => (
          <span
            key={led.id}
            style={{
              backgroundColor: led.color,
              boxShadow: `0 0 6px 2px ${led.glow}, 0 0 14px 4px ${led.glow}`,
              animationDelay: led.delay,
              animationDuration: led.duration,
            }}
            className={`microled-bulb ${
              index % 2 === 1 ? "translate-y-[3px]" : "-translate-y-[1px]"
            } ${index >= 8 ? "hidden sm:inline-block" : "inline-block"}`}
          />
        ))}
      </div>
    </div>
  );
}
