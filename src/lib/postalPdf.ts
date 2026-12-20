import {
  ESTAMPILLA_ALTO,
  ESTAMPILLA_ANCHO,
  obtenerEstampilla,
} from "@/lib/estampillas";
import type { CartaReciente } from "@/lib/santa";

/**
 * Generador mínimo de PDF sin dependencias: una postal A5 horizontal con la carta
 * original y la respuesta de Ded Moroz. Usa las fuentes estándar de PDF
 * (Helvetica, codificación WinAnsi), por lo que solo admite caracteres Latin-1.
 */

type Fuente = "F1" | "F2" | "F3";
type Rgb = [number, number, number];

const PAGE_W = 595;
const PAGE_H = 420;
const MARGEN = 40;
const ANCHO_TEXTO = PAGE_W - MARGEN * 2;
const ESCALA_ESTAMPILLA = 0.8;
const ANCHO_ESTAMPILLA = ESTAMPILLA_ANCHO * ESCALA_ESTAMPILLA;

const CARMESI: Rgb = [0.545, 0.102, 0.102];
const ORO: Rgb = [0.949, 0.757, 0.306];
const TINTA: Rgb = [0.043, 0.043, 0.051];
const VERDE: Rgb = [0.086, 0.22, 0.157];
const CREMA: Rgb = [0.98, 0.969, 0.941];

// Anchos AFM de Helvetica / Helvetica-Bold para ASCII 32..126 (Oblique = Helvetica).
const ANCHOS_REGULAR = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
  1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
  333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
  556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
];
const ANCHOS_NEGRITA = [
  278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611,
  975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556,
  333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611,
  611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584,
];

// Caracteres tipográficos frecuentes que existen en WinAnsi fuera de Latin-1.
const WIN_ANSI_EXTRA: Record<string, number> = {
  "‘": 0x91, "’": 0x92, "“": 0x93, "”": 0x94, "•": 0x95, "–": 0x96, "—": 0x97, "…": 0x85,
};

/** Convierte a una cadena donde cada carácter es un byte WinAnsi; lo no soportado pasa a "?". */
export function aWinAnsi(texto: string): string {
  let salida = "";
  for (const ch of texto.normalize("NFC")) {
    const code = ch.codePointAt(0) ?? 63;
    if (ch === "\n" || ch === "\t") {
      salida += ch;
    } else if (WIN_ANSI_EXTRA[ch] !== undefined) {
      salida += String.fromCharCode(WIN_ANSI_EXTRA[ch]);
    } else if (code >= 32 && code <= 126) {
      salida += ch;
    } else if (code >= 160 && code <= 255) {
      salida += ch;
    } else {
      salida += "?";
    }
  }
  return salida;
}

function anchoCaracter(ch: string, fuente: Fuente): number {
  const tabla = fuente === "F2" ? ANCHOS_NEGRITA : ANCHOS_REGULAR;
  const base = ch.normalize("NFD").charAt(0);
  const code = base.charCodeAt(0);
  if (code >= 32 && code <= 126) return tabla[code - 32];
  return 556;
}

function anchoTexto(texto: string, fuente: Fuente, size: number): number {
  let total = 0;
  for (const ch of texto) total += anchoCaracter(ch, fuente);
  return (total * size) / 1000;
}

function envolverTexto(texto: string, fuente: Fuente, size: number, ancho: number): string[] {
  const lineas: string[] = [];
  for (const parrafo of texto.split("\n")) {
    if (!parrafo.trim()) {
      lineas.push("");
      continue;
    }
    let actual = "";
    for (const palabra of parrafo.split(/\s+/).filter(Boolean)) {
      const candidata = actual ? `${actual} ${palabra}` : palabra;
      if (anchoTexto(candidata, fuente, size) <= ancho) {
        actual = candidata;
        continue;
      }
      if (actual) lineas.push(actual);
      // Palabra más larga que la línea: se parte por caracteres.
      let resto = palabra;
      while (anchoTexto(resto, fuente, size) > ancho) {
        let corte = resto.length - 1;
        while (corte > 1 && anchoTexto(resto.slice(0, corte), fuente, size) > ancho) corte--;
        lineas.push(resto.slice(0, corte));
        resto = resto.slice(corte);
      }
      actual = resto;
    }
    if (actual) lineas.push(actual);
  }
  return lineas;
}

function escaparPdf(texto: string): string {
  return texto.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

const num = (n: number) => n.toFixed(2).replace(/\.?0+$/, "") || "0";
const rgb = (c: Rgb) => c.map((v) => v.toFixed(3)).join(" ");

class Pagina {
  contenido: string[] = [];

  texto(x: number, y: number, valor: string, fuente: Fuente, size: number, color: Rgb) {
    this.contenido.push(
      `BT /${fuente} ${num(size)} Tf ${rgb(color)} rg ${num(x)} ${num(y)} Td (${escaparPdf(valor)}) Tj ET`,
    );
  }

  rectRelleno(x: number, y: number, w: number, h: number, color: Rgb) {
    this.contenido.push(`${rgb(color)} rg ${num(x)} ${num(y)} ${num(w)} ${num(h)} re f`);
  }

  rectBorde(x: number, y: number, w: number, h: number, color: Rgb, grosor: number) {
    this.contenido.push(
      `${rgb(color)} RG ${num(grosor)} w ${num(x)} ${num(y)} ${num(w)} ${num(h)} re S`,
    );
  }

  linea(x1: number, y1: number, x2: number, y2: number, color: Rgb, grosor: number, punteada = false) {
    this.contenido.push(
      `${rgb(color)} RG ${num(grosor)} w ${punteada ? "[1 3] 0 d" : "[] 0 d"} ${num(x1)} ${num(y1)} m ${num(x2)} ${num(y2)} l S [] 0 d`,
    );
  }
}

function hexARgb(hex: string): Rgb {
  const v = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16) / 255) as Rgb;
}

const KAPPA = 0.5522847498;

/** Elipse rellena (con rotación en grados, sentido horario como en SVG) mediante curvas Bézier. */
function elipseRellena(p: Pagina, cx: number, cy: number, rx: number, ry: number, rotSvg: number, color: Rgb) {
  const a = (-rotSvg * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const kx = rx * KAPPA;
  const ky = ry * KAPPA;
  p.contenido.push(
    [
      "q",
      `${rgb(color)} rg`,
      `${num(cos)} ${num(sin)} ${num(-sin)} ${num(cos)} ${num(cx)} ${num(cy)} cm`,
      `${num(rx)} 0 m`,
      `${num(rx)} ${num(ky)} ${num(kx)} ${num(ry)} 0 ${num(ry)} c`,
      `${num(-kx)} ${num(ry)} ${num(-rx)} ${num(ky)} ${num(-rx)} 0 c`,
      `${num(-rx)} ${num(-ky)} ${num(-kx)} ${num(-ry)} 0 ${num(-ry)} c`,
      `${num(kx)} ${num(-ry)} ${num(rx)} ${num(-ky)} ${num(rx)} 0 c`,
      "f",
      "Q",
    ].join("\n"),
  );
}

/** Dibuja la estampilla elegida con su esquina superior izquierda en (x, yArriba). */
function dibujarEstampilla(p: Pagina, id: string | undefined, x: number, yArriba: number, escala: number) {
  const est = obtenerEstampilla(id);
  const w = ESTAMPILLA_ANCHO * escala;
  const h = ESTAMPILLA_ALTO * escala;
  const y0 = yArriba - h;
  p.rectRelleno(x, y0, w, h, hexARgb(est.fondo));
  p.rectBorde(x + 2 * escala, y0 + 2 * escala, w - 4 * escala, h - 4 * escala, hexARgb(est.borde), 1);
  for (const f of est.formas) {
    const cx = x + f.cx * escala;
    const cy = y0 + h - f.cy * escala;
    const color = hexARgb(f.color);
    if (f.t === "circulo") {
      elipseRellena(p, cx, cy, f.r * escala, f.r * escala, 0, color);
    } else {
      elipseRellena(p, cx, cy, f.rx * escala, f.ry * escala, f.rot, color);
    }
  }
  p.rectBorde(x, y0, w, h, CARMESI, 0.8);
}

function dibujarMarco(p: Pagina) {
  p.rectRelleno(0, 0, PAGE_W, PAGE_H, CREMA);
  p.rectBorde(12, 12, PAGE_W - 24, PAGE_H - 24, ORO, 4);
  p.rectBorde(20, 20, PAGE_W - 40, PAGE_H - 40, CARMESI, 1);
}

function formatearFecha(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "";
  return new Intl.DateTimeFormat("es-ES", { dateStyle: "long", timeStyle: "short" }).format(fecha);
}

/** Nombre de archivo: `postal-ded-moroz-<nombre>-<AAAAMMDD>.pdf`. */
export function nombreArchivoPostal(nombre: string, createdAt: string): string {
  const slug =
    nombre
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40)
      .replace(/-+$/g, "") || "amigo";
  const fecha = new Date(createdAt);
  const valida = !Number.isNaN(fecha.getTime()) ? fecha : new Date();
  const ymd = [
    valida.getFullYear(),
    String(valida.getMonth() + 1).padStart(2, "0"),
    String(valida.getDate()).padStart(2, "0"),
  ].join("");
  return `postal-ded-moroz-${slug}-${ymd}.pdf`;
}

const FIRMA = "Ded Moroz, Veliki Ústiug";

function separarFirma(respuesta: string): string {
  const limpio = respuesta.trim();
  return limpio.endsWith(FIRMA) ? limpio.slice(0, limpio.length - FIRMA.length).trimEnd() : limpio;
}

/** Construye los bytes del PDF de la postal. */
export function construirPostalPdf(postal: CartaReciente): Uint8Array {
  const paginas: Pagina[] = [];
  let pagina = new Pagina();
  let y = 0;

  const nuevaPagina = (continuacion: boolean) => {
    pagina = new Pagina();
    paginas.push(pagina);
    dibujarMarco(pagina);
    pagina.texto(
      MARGEN,
      PAGE_H - 48,
      aWinAnsi("CORREO AÉREO • VELIKI ÚSTIUG"),
      "F2",
      10,
      CARMESI,
    );
    pagina.linea(
      MARGEN,
      PAGE_H - 56,
      PAGE_W - MARGEN - (continuacion ? 0 : ANCHO_ESTAMPILLA + 12),
      PAGE_H - 56,
      CARMESI,
      0.8,
      true,
    );
    y = PAGE_H - 78;
    if (continuacion) {
      pagina.texto(MARGEN, y, aWinAnsi(`Para: ${postal.nombre} (continuación)`), "F2", 11, TINTA);
      y -= 20;
    }
  };

  const reservar = (alto: number) => {
    if (y - alto < 52) nuevaPagina(true);
  };

  const bloque = (texto: string, fuente: Fuente, size: number, color: Rgb, reducir = 0) => {
    const interlineado = size * 1.4;
    for (const linea of envolverTexto(aWinAnsi(texto), fuente, size, ANCHO_TEXTO - 4 - reducir)) {
      reservar(interlineado);
      if (linea) pagina.texto(MARGEN, y, linea, fuente, size, color);
      y -= interlineado;
    }
  };

  nuevaPagina(false);
  // La estampilla ocupa la esquina superior derecha de la primera página.
  dibujarEstampilla(
    pagina,
    postal.estampilla,
    PAGE_W - MARGEN - ANCHO_ESTAMPILLA,
    PAGE_H - 34,
    ESCALA_ESTAMPILLA,
  );
  const ladoEstampilla = ANCHO_ESTAMPILLA + 12;

  bloque(`Para: ${postal.nombre}`, "F2", 16, TINTA, ladoEstampilla);
  const fecha = formatearFecha(postal.createdAt);
  bloque(`Destino: ${postal.ciudad}${fecha ? ` • ${fecha}` : ""}`, "F1", 10, TINTA, ladoEstampilla);
  bloque(
    `Espíritu ${postal.nivel_espiritu_navideno}/10 • ${postal.personalidad}`,
    "F2",
    10,
    VERDE,
    ladoEstampilla,
  );
  y -= 8;

  const cartaOriginal = postal.carta?.trim();
  if (cartaOriginal) {
    reservar(40);
    bloque("Tu carta", "F2", 11, CARMESI);
    bloque(cartaOriginal, "F3", 10.5, TINTA);
    y -= 6;
    reservar(12);
    pagina.linea(MARGEN, y, PAGE_W - MARGEN, y, CARMESI, 0.8, true);
    y -= 16;
  }

  reservar(40);
  bloque("Respuesta de Ded Moroz", "F2", 11, CARMESI);
  bloque(separarFirma(postal.respuesta), "F1", 11, TINTA);
  y -= 8;
  reservar(24);
  bloque(FIRMA, "F2", 14, CARMESI);

  // Pie con numeración, ahora que se conoce el total de páginas.
  paginas.forEach((p, i) => {
    p.texto(PAGE_W - MARGEN - 30, 28, `${i + 1}/${paginas.length}`, "F1", 8, TINTA);
  });

  return ensamblarPdf(paginas);
}

function ensamblarPdf(paginas: Pagina[]): Uint8Array {
  // Objetos: 1 catálogo, 2 páginas, 3-5 fuentes, luego pares (página, contenido).
  const objetos: string[] = [];
  const idPagina = (i: number) => 6 + i * 2;
  objetos[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objetos[2] = `<< /Type /Pages /Count ${paginas.length} /Kids [${paginas
    .map((_, i) => `${idPagina(i)} 0 R`)
    .join(" ")}] >>`;
  const fuente = (base: string) =>
    `<< /Type /Font /Subtype /Type1 /BaseFont /${base} /Encoding /WinAnsiEncoding >>`;
  objetos[3] = fuente("Helvetica");
  objetos[4] = fuente("Helvetica-Bold");
  objetos[5] = fuente("Helvetica-Oblique");
  paginas.forEach((p, i) => {
    const flujo = p.contenido.join("\n");
    objetos[idPagina(i)] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] ` +
      `/Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents ${idPagina(i) + 1} 0 R >>`;
    objetos[idPagina(i) + 1] = `<< /Length ${flujo.length} >>\nstream\n${flujo}\nendstream`;
  });

  let salida = "%PDF-1.4\n";
  const offsets: number[] = [];
  for (let id = 1; id < objetos.length; id++) {
    offsets[id] = salida.length;
    salida += `${id} 0 obj\n${objetos[id]}\nendobj\n`;
  }
  const xref = salida.length;
  salida += `xref\n0 ${objetos.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objetos.length; id++) {
    salida += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
  }
  salida += `trailer\n<< /Size ${objetos.length} /Root 1 0 R /Info << /Title (Postal de Ded Moroz) >> >>\nstartxref\n${xref}\n%%EOF\n`;

  const bytes = new Uint8Array(salida.length);
  for (let i = 0; i < salida.length; i++) bytes[i] = salida.charCodeAt(i) & 0xff;
  return bytes;
}

/** Genera el PDF en el navegador y dispara su descarga. */
export function descargarPostalPdf(postal: CartaReciente): void {
  const bytes = construirPostalPdf(postal);
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombreArchivoPostal(postal.nombre, postal.createdAt);
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
