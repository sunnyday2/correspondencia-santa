"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from "react";

interface RegaloVariant {
  boxColor: string;
  lidColor: string;
  ribbonColor: string;
}

type FallingElement =
  | {
      id: number;
      kind: "gift";
      left: string;
      size: number;
      duration: string;
      delay: string;
      direction: "left" | "right";
      variant: RegaloVariant;
      desktopOnly?: boolean;
    }
  | {
      id: number;
      kind: "snowflake";
      left: string;
      size: number;
      duration: string;
      delay: string;
      direction: "left" | "right";
      crystal?: boolean;
      desktopOnly?: boolean;
    };

interface ConfettiPiece {
  id: number;
  tx: string;
  ty: string;
  rot: string;
  color: string;
  width: number;
  height: number;
  round: boolean;
  delay: string;
}

interface PopBurst {
  id: number;
  x: number;
  y: number;
  tint: string;
  confetti: ConfettiPiece[];
}

const VARIANTES_REGALO: readonly RegaloVariant[] = [
  { boxColor: "#C92A2A", lidColor: "#E03E3E", ribbonColor: "#F2C14E" },
  { boxColor: "#1F5E3F", lidColor: "#2B7A53", ribbonColor: "#F2C14E" },
  { boxColor: "#F5F1E8", lidColor: "#FFFFFF", ribbonColor: "#8B1A1A" },
];

const CONFETTI_COLORS: readonly string[] = [
  "#FFE066",
  "#FF3B5C",
  "#2EE6A6",
  "#4CC9F0",
  "#FF9F1C",
  "#F2C14E",
  "#C77DFF",
  "#FFFFFF",
];

// Combinación ligera de cajitas de regalo y copos de nieve (10 en celular, 18 desde sm)
const ELEMENTOS_CAYENDO: readonly FallingElement[] = [
  { id: 1, kind: "gift", left: "6%", size: 28, duration: "15s", delay: "-2s", direction: "right", variant: VARIANTES_REGALO[0] },
  { id: 2, kind: "snowflake", left: "11%", size: 17, duration: "12s", delay: "-5s", direction: "left", crystal: true },
  { id: 3, kind: "gift", left: "17%", size: 26, duration: "17s", delay: "-11s", direction: "left", variant: VARIANTES_REGALO[2], desktopOnly: true },
  { id: 4, kind: "snowflake", left: "23%", size: 14, duration: "14s", delay: "-1s", direction: "right", desktopOnly: true },
  { id: 5, kind: "gift", left: "28%", size: 30, duration: "16s", delay: "-6s", direction: "right", variant: VARIANTES_REGALO[1] },
  { id: 6, kind: "snowflake", left: "34%", size: 18, duration: "13s", delay: "-9s", direction: "left", crystal: true },
  { id: 7, kind: "gift", left: "40%", size: 26, duration: "18s", delay: "-14s", direction: "left", variant: VARIANTES_REGALO[0], desktopOnly: true },
  { id: 8, kind: "snowflake", left: "46%", size: 16, duration: "15s", delay: "-4s", direction: "right", crystal: true },
  { id: 9, kind: "gift", left: "53%", size: 30, duration: "14s", delay: "-8s", direction: "right", variant: VARIANTES_REGALO[2] },
  { id: 10, kind: "snowflake", left: "59%", size: 14, duration: "16s", delay: "-12s", direction: "left", desktopOnly: true },
  { id: 11, kind: "gift", left: "65%", size: 26, duration: "19s", delay: "-5s", direction: "left", variant: VARIANTES_REGALO[1], desktopOnly: true },
  { id: 12, kind: "snowflake", left: "71%", size: 18, duration: "12s", delay: "-7s", direction: "right", crystal: true },
  { id: 13, kind: "gift", left: "77%", size: 28, duration: "16s", delay: "-10s", direction: "right", variant: VARIANTES_REGALO[0] },
  { id: 14, kind: "snowflake", left: "83%", size: 14, duration: "15s", delay: "-3s", direction: "left", desktopOnly: true },
  { id: 15, kind: "gift", left: "88%", size: 30, duration: "17s", delay: "-13s", direction: "left", variant: VARIANTES_REGALO[2] },
  { id: 16, kind: "snowflake", left: "93%", size: 17, duration: "13s", delay: "-6s", direction: "right", crystal: true },
  { id: 17, kind: "gift", left: "14%", size: 24, duration: "18s", delay: "-15s", direction: "right", variant: VARIANTES_REGALO[1], desktopOnly: true },
  { id: 18, kind: "snowflake", left: "50%", size: 15, duration: "17s", delay: "-10s", direction: "left", desktopOnly: true },
];

function createConfettiPieces(burstId: number, count = 16): ConfettiPiece[] {
  return Array.from({ length: count }, (_, index) => {
    const baseAngle = (Math.PI * 2 * index) / count;
    const jitter = ((burstId * 13 + index * 29) % 100) / 100 - 0.5;
    const angle = baseAngle + jitter * 0.45;
    const distance = 46 + ((burstId * 17 + index * 23) % 52);
    const tx = Math.cos(angle) * distance;
    // Ligeramente hacia arriba al inicio y luego cae con efecto festivo
    const ty = Math.sin(angle) * distance + 18;
    const rot = (((burstId + index) % 2 === 0 ? 1 : -1) * (140 + ((index * 47) % 220)));
    const isRound = index % 3 === 0;

    return {
      id: index,
      tx: `${tx.toFixed(1)}px`,
      ty: `${ty.toFixed(1)}px`,
      rot: `${rot}deg`,
      color: CONFETTI_COLORS[(burstId + index) % CONFETTI_COLORS.length],
      width: isRound ? 7 : 6 + (index % 4),
      height: isRound ? 7 : 10 + (index % 4),
      round: isRound,
      delay: `${(index % 4) * 20}ms`,
    };
  });
}

export function SnowfallBackdrop() {
  const [paused, setPaused] = useState(false);
  const [isWideScreen, setIsWideScreen] = useState(false);
  const [poppedIds, setPoppedIds] = useState<number[]>([]);
  const [bursts, setBursts] = useState<PopBurst[]>([]);
  const [round, setRound] = useState(0);
  const [announcement, setAnnouncement] = useState("");
  const nextBurstIdRef = useRef(1);
  const burstTimersRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 640px)");
    const syncViewport = () => setIsWideScreen(mediaQuery.matches);
    syncViewport();
    mediaQuery.addEventListener("change", syncViewport);
    return () => mediaQuery.removeEventListener("change", syncViewport);
  }, []);

  useEffect(() => {
    const timers = burstTimersRef.current;
    return () => {
      for (const timerId of timers) {
        window.clearTimeout(timerId);
      }
      timers.clear();
    };
  }, []);

  const visibleElements = useMemo(
    () =>
      ELEMENTOS_CAYENDO.filter((elemento) => isWideScreen || !elemento.desktopOnly),
    [isWideScreen],
  );

  const poppedSet = useMemo(() => new Set(poppedIds), [poppedIds]);
  const activeElements = useMemo(
    () => visibleElements.filter((elemento) => !poppedSet.has(elemento.id)),
    [visibleElements, poppedSet],
  );

  const totalCount = visibleElements.length;
  const remainingCount = activeElements.length;
  const poppedCount = totalCount - remainingCount;

  const handlePop = useCallback(
    (elemento: FallingElement, event: MouseEvent<HTMLButtonElement>) => {
      if (paused || poppedSet.has(elemento.id)) return;

      const rect = event.currentTarget.getBoundingClientRect();
      const x = event.clientX > 0 ? event.clientX : rect.left + rect.width / 2;
      const y = event.clientY > 0 ? event.clientY : rect.top + rect.height / 2;
      const burstId = nextBurstIdRef.current++;
      const tint =
        elemento.kind === "gift" ? elemento.variant.ribbonColor : "#4CC9F0";

      const nextPopped = [...poppedIds, elemento.id];
      const nextRemaining = visibleElements.filter(
        (item) => !nextPopped.includes(item.id),
      ).length;

      setPoppedIds(nextPopped);
      if (nextRemaining === 0) {
        setAnnouncement("¡Todas las burbujas explotadas! Quedan 0 en pantalla.");
      }

      setBursts((prev) => [
        ...prev,
        {
          id: burstId,
          x,
          y,
          tint,
          confetti: createConfettiPieces(burstId),
        },
      ]);

      const timerId = window.setTimeout(() => {
        burstTimersRef.current.delete(timerId);
        setBursts((prev) => prev.filter((burst) => burst.id !== burstId));
      }, 950);
      burstTimersRef.current.add(timerId);
    },
    [paused, poppedIds, poppedSet, visibleElements],
  );

  const handleResetGame = useCallback(() => {
    setPoppedIds([]);
    setRound((prev) => prev + 1);
    if (paused) {
      setPaused(false);
    }
    setAnnouncement(`Juego reiniciado. ${totalCount} burbujas listas.`);
  }, [paused, totalCount]);

  return (
    <>
      {/* Región viva discreta para hitos del mini-juego */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {/* Capa de cajitas y copos envueltos en burbuja de jabón */}
      <div
        className={`fixed inset-0 z-20 pointer-events-none overflow-hidden ${
          paused ? "snow-paused" : ""
        }`}
      >
        {activeElements.map((elemento) => {
          const bubbleDiameter = Math.max(44, elemento.size + 16);
          const style: CSSProperties = {
            left: elemento.left,
            width: `${bubbleDiameter}px`,
            height: `${bubbleDiameter}px`,
            animationDuration: elemento.duration,
            animationDelay: elemento.delay,
          };

          const label =
            elemento.kind === "gift"
              ? "Explotar burbuja de cajita de regalo"
              : "Explotar burbuja de copo de nieve";

          return (
            <button
              key={`${round}-${elemento.id}`}
              type="button"
              onClick={(event) => handlePop(elemento, event)}
              aria-label={label}
              disabled={paused}
              style={style}
              className={`snowflake bubble-orb ${
                elemento.direction === "right"
                  ? "snowflake-right"
                  : "snowflake-left"
              }`}
            >
              <span
                aria-hidden="true"
                className="flex items-center justify-center pointer-events-none"
                style={{ width: `${elemento.size}px`, height: `${elemento.size}px` }}
              >
                {elemento.kind === "gift" ? (
                  <svg
                    viewBox="0 0 28 28"
                    className="w-full h-full drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
                    fill="none"
                  >
                    {/* Moño de cinta arriba */}
                    <path
                      d="M14 7C11.5 3.5 8 4 8 6.3 8 8 11 8.2 14 7.5 17 8.2 20 8 20 6.3 20 4 16.5 3.5 14 7Z"
                      fill={elemento.variant.ribbonColor}
                    />
                    {/* Tapa de la caja */}
                    <rect
                      x="3"
                      y="7.5"
                      width="22"
                      height="5"
                      rx="1.5"
                      fill={elemento.variant.lidColor}
                      stroke="#0B0B0D"
                      strokeOpacity="0.45"
                      strokeWidth="0.9"
                    />
                    {/* Cuerpo de la caja */}
                    <rect
                      x="4.5"
                      y="12.5"
                      width="19"
                      height="13"
                      rx="1.5"
                      fill={elemento.variant.boxColor}
                      stroke="#0B0B0D"
                      strokeOpacity="0.45"
                      strokeWidth="0.9"
                    />
                    {/* Cinta vertical y horizontal */}
                    <rect
                      x="12.2"
                      y="7.5"
                      width="3.6"
                      height="18"
                      fill={elemento.variant.ribbonColor}
                    />
                    <rect
                      x="4.5"
                      y="17.2"
                      width="19"
                      height="3.2"
                      fill={elemento.variant.ribbonColor}
                    />
                  </svg>
                ) : elemento.crystal ? (
                  <svg
                    viewBox="0 0 24 24"
                    className="w-full h-full text-[#EAE6DF] drop-shadow-[0_1px_4px_rgba(11,11,13,0.75)]"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  >
                    <path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93 4.93 19.07" />
                  </svg>
                ) : (
                  <span className="block w-full h-full rounded-full bg-[#EAE6DF] shadow-[0_0_6px_rgba(255,255,255,0.65)]" />
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* Capa de explosiones de burbuja de jabón y confeti multicolor */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-30 pointer-events-none overflow-hidden"
      >
        {bursts.map((burst) => (
          <div
            key={burst.id}
            style={{ left: `${burst.x}px`, top: `${burst.y}px` }}
            className="fixed -translate-x-1/2 -translate-y-1/2"
          >
            <span
              className="bubble-pop-ring"
              style={{ "--burst-tint": burst.tint } as CSSProperties}
            />
            <span className="bubble-pop-flash" />
            {burst.confetti.map((piece) => (
              <span
                key={piece.id}
                className="confetti-particle"
                style={
                  {
                    width: `${piece.width}px`,
                    height: `${piece.height}px`,
                    backgroundColor: piece.color,
                    borderRadius: piece.round ? "9999px" : "2px",
                    animationDelay: piece.delay,
                    "--tx": piece.tx,
                    "--ty": piece.ty,
                    "--rot": piece.rot,
                  } as CSSProperties
                }
              />
            ))}
          </div>
        ))}
      </div>

      {/* HUD del mini-juego y control accesible para pausar/reanudar (WCAG 2.2.2) */}
      <div className="fixed bottom-4 right-4 z-40 flex max-w-[calc(100vw-2rem)] flex-wrap items-center justify-end gap-2">
        <div
          className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold shadow-lg backdrop-blur-xs transition-colors ${
            remainingCount === 0
              ? "border-[#2EE6A6]/70 bg-[#0B0B0D]/95 text-[#2EE6A6]"
              : "border-[#F2C14E]/50 bg-[#0B0B0D]/95 text-[#EAE6DF]"
          }`}
        >
          <span aria-hidden="true">
            {remainingCount === 0 ? "🎉" : "🫧"}
          </span>
          {remainingCount === 0 ? (
            <span>¡0 restantes! Todas explotadas</span>
          ) : (
            <span className="tabular-nums">
              Burbujas: <strong className="text-[#F2C14E]">{remainingCount}</strong>
              <span className="text-[#EAE6DF]/65">/{totalCount}</span>
            </span>
          )}
        </div>

        {poppedCount > 0 && (
          <button
            type="button"
            onClick={handleResetGame}
            className="min-h-10 rounded-full border border-[#4CC9F0]/60 bg-[#0B0B0D]/95 px-3.5 py-1.5 text-xs font-semibold text-[#EAE6DF] shadow-lg hover:border-[#4CC9F0] hover:text-[#4CC9F0] transition-colors cursor-pointer"
          >
            <span aria-hidden="true">✨ </span>
            <span>{remainingCount === 0 ? "Jugar de nuevo" : "Volver a lanzar"}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setPaused((prev) => !prev)}
          className="min-h-10 rounded-full border border-[#F2C14E]/50 bg-[#0B0B0D]/95 px-3.5 py-1.5 text-xs font-semibold text-[#EAE6DF] shadow-lg hover:border-[#F2C14E] hover:text-[#F2C14E] transition-colors cursor-pointer"
        >
          <span aria-hidden="true">{paused ? "❄️ " : "⏸ "}</span>
          <span>{paused ? "Activar animación" : "Pausar animación"}</span>
        </button>
      </div>
    </>
  );
}
