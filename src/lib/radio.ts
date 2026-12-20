export interface Emisora {
  id: string;
  titulo: string;
  artista: string;
  /** Ruta pública del archivo de audio (se sirve desde `public/audio/`). */
  src: string;
}

/**
 * Lista de la radio navideña. Los archivos de audio no se incluyen en el repositorio:
 * cada uno debe colocarse en `public/audio/` con el nombre indicado en `src`
 * (ver `public/audio/README.md`).
 */
export const EMISORAS: readonly Emisora[] = [
  {
    id: "all-i-want",
    titulo: "All I Want for Christmas Is You",
    artista: "Mariah Carey",
    src: "/audio/all-i-want-for-christmas-is-you.mp3",
  },
  {
    id: "shchedryk",
    titulo: "Shchedryk",
    artista: "Mykola Leontovych",
    src: "/audio/shchedryk.mp3",
  },
  {
    id: "cascanueces",
    titulo: "El Cascanueces",
    artista: "Piotr I. Chaikovski",
    src: "/audio/cascanueces.mp3",
  },
  {
    id: "charodei",
    titulo: "И уносит меня (Чародеи)",
    artista: "Чародеи",
    src: "/audio/charodei-i-unosit-menya.mp3",
  },
  {
    id: "elochka",
    titulo: "В лесу родилась ёлочка",
    artista: "Canción tradicional",
    src: "/audio/v-lesu-rodilas-yolochka.mp3",
  },
];
