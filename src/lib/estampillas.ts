/**
 * Estampillas con motivos de artesanía popular rusa. Cada diseño es una lista de formas
 * simples (círculos y elipses) en una caja de 56 x 64, de modo que la misma definición
 * se dibuja como SVG en la página y como vectores en el PDF.
 */

export type EstampillaId = "zhostovo" | "gzhel" | "jojloma" | "gorodets";

export type Forma =
  | { t: "circulo"; cx: number; cy: number; r: number; color: string }
  | { t: "elipse"; cx: number; cy: number; rx: number; ry: number; rot: number; color: string };

export interface Estampilla {
  id: EstampillaId;
  nombre: string;
  descripcion: string;
  fondo: string;
  borde: string;
  formas: Forma[];
}

export const ESTAMPILLA_ANCHO = 56;
export const ESTAMPILLA_ALTO = 64;
export const ESTAMPILLA_POR_DEFECTO: EstampillaId = "zhostovo";

/** Pétalos alrededor de un centro, con el eje largo apuntando hacia afuera. */
function petalos(
  cx: number,
  cy: number,
  n: number,
  dist: number,
  rx: number,
  ry: number,
  color: string,
  desfase = 0,
): Forma[] {
  return Array.from({ length: n }, (_, i) => {
    const grados = desfase + (360 / n) * i;
    const rad = (grados * Math.PI) / 180;
    return {
      t: "elipse" as const,
      cx: +(cx + dist * Math.cos(rad)).toFixed(2),
      cy: +(cy + dist * Math.sin(rad)).toFixed(2),
      rx,
      ry,
      rot: grados,
      color,
    };
  });
}

const circulo = (cx: number, cy: number, r: number, color: string): Forma => ({
  t: "circulo",
  cx,
  cy,
  r,
  color,
});
const hoja = (cx: number, cy: number, rx: number, ry: number, rot: number, color: string): Forma => ({
  t: "elipse",
  cx,
  cy,
  rx,
  ry,
  rot,
  color,
});

export const ESTAMPILLAS: readonly Estampilla[] = [
  {
    id: "zhostovo",
    nombre: "Zhostovo",
    descripcion: "Flores sobre laca negra",
    fondo: "#0B0B0D",
    borde: "#F2C14E",
    formas: [
      hoja(14, 46, 10, 4, -30, "#2E7D4F"),
      hoja(42, 46, 10, 4, 30, "#2E7D4F"),
      ...petalos(28, 28, 6, 10, 6.5, 4.2, "#C0392B"),
      ...petalos(28, 28, 6, 5.5, 3.5, 2.2, "#F2C14E", 30),
      circulo(28, 28, 3, "#0B0B0D"),
      circulo(10, 14, 2.6, "#C0392B"),
      circulo(46, 14, 2.6, "#C0392B"),
      circulo(28, 55, 2.6, "#C0392B"),
    ],
  },
  {
    id: "gzhel",
    nombre: "Gzhel",
    descripcion: "Azul cobalto sobre porcelana blanca",
    fondo: "#FAF7F0",
    borde: "#1F4FA3",
    formas: [
      hoja(16, 48, 10, 3.4, -35, "#1F4FA3"),
      hoja(40, 48, 10, 3.4, 35, "#1F4FA3"),
      ...petalos(28, 28, 8, 10.5, 7, 3.6, "#1F4FA3"),
      ...petalos(28, 28, 8, 5, 3.2, 2, "#6C9BE0", 22.5),
      circulo(28, 28, 2.6, "#1F4FA3"),
      circulo(10, 11, 2.4, "#6C9BE0"),
      circulo(46, 11, 2.4, "#6C9BE0"),
      circulo(28, 56, 2.4, "#6C9BE0"),
    ],
  },
  {
    id: "jojloma",
    nombre: "Jojloma",
    descripcion: "Oro, rojo y negro",
    fondo: "#8B1A1A",
    borde: "#F2C14E",
    formas: [
      hoja(13, 44, 11, 3.6, -40, "#F2C14E"),
      hoja(43, 44, 11, 3.6, 40, "#F2C14E"),
      hoja(28, 52, 9, 3.2, 90, "#F2C14E"),
      ...petalos(28, 26, 5, 9.5, 6.5, 3.8, "#F2C14E", -90),
      circulo(28, 26, 5.5, "#0B0B0D"),
      circulo(28, 26, 2.2, "#F2C14E"),
      circulo(10, 14, 3, "#0B0B0D"),
      circulo(46, 14, 3, "#0B0B0D"),
      circulo(10, 14, 1.1, "#F2C14E"),
      circulo(46, 14, 1.1, "#F2C14E"),
    ],
  },
  {
    id: "gorodets",
    nombre: "Gorodets",
    descripcion: "Flores y hojas sobre fondo amarillo",
    fondo: "#F2C14E",
    borde: "#8B1A1A",
    formas: [
      hoja(14, 46, 10, 4, -30, "#163828"),
      hoja(42, 46, 10, 4, 30, "#163828"),
      ...petalos(28, 27, 6, 10, 6.2, 4.4, "#8B1A1A"),
      circulo(28, 27, 5, "#0B0B0D"),
      circulo(28, 27, 2, "#FAF7F0"),
      circulo(10, 12, 2.8, "#0B0B0D"),
      circulo(46, 12, 2.8, "#0B0B0D"),
      circulo(28, 56, 2.8, "#0B0B0D"),
    ],
  },
];

export function obtenerEstampilla(id: string | undefined | null): Estampilla {
  return ESTAMPILLAS.find((e) => e.id === id) ?? ESTAMPILLAS[0];
}

export function esEstampillaId(valor: unknown): valor is EstampillaId {
  return typeof valor === "string" && ESTAMPILLAS.some((e) => e.id === valor);
}
