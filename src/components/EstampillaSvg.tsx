import { ESTAMPILLA_ALTO, ESTAMPILLA_ANCHO, obtenerEstampilla } from "@/lib/estampillas";

interface EstampillaSvgProps {
  id: string | undefined;
  className?: string;
}

/** Dibujo decorativo de una estampilla (Zhostovo, Gzhel, Jojloma, Gorodets). */
export function EstampillaSvg({ id, className }: EstampillaSvgProps) {
  const estampilla = obtenerEstampilla(id);
  return (
    <svg
      viewBox={`0 0 ${ESTAMPILLA_ANCHO} ${ESTAMPILLA_ALTO}`}
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <rect width={ESTAMPILLA_ANCHO} height={ESTAMPILLA_ALTO} fill={estampilla.fondo} />
      <rect
        x="2"
        y="2"
        width={ESTAMPILLA_ANCHO - 4}
        height={ESTAMPILLA_ALTO - 4}
        fill="none"
        stroke={estampilla.borde}
        strokeWidth="1.2"
      />
      {estampilla.formas.map((f, i) =>
        f.t === "circulo" ? (
          <circle key={i} cx={f.cx} cy={f.cy} r={f.r} fill={f.color} />
        ) : (
          <ellipse
            key={i}
            cx={f.cx}
            cy={f.cy}
            rx={f.rx}
            ry={f.ry}
            fill={f.color}
            transform={`rotate(${f.rot} ${f.cx} ${f.cy})`}
          />
        ),
      )}
    </svg>
  );
}
