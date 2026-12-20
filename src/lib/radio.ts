export interface Emisora {
  id: string;
  titulo: string;
  artista: string;
  /** Ruta pública del archivo de audio (se sirve desde `public/audio/`). */
  src?: string;
  /**
   * Id de un video oficial de YouTube que se reproduce con el reproductor incrustado.
   * Se usa para canciones con derechos de autor: la plataforma aporta las licencias.
   */
  youtubeId?: string;
}

/**
 * Lista de la radio navideña. Las canciones con derechos de autor usan `youtubeId`
 * (reproductor incrustado oficial). Las de dominio público usan `src`: el archivo no se
 * incluye en el repositorio y debe colocarse en `public/audio/` (ver `public/audio/README.md`).
 * Una emisora sin `src` ni `youtubeId` se muestra como "Pista no disponible".
 */
export const EMISORAS: readonly Emisora[] = [
  {
    id: "all-i-want",
    titulo: "All I Want for Christmas Is You",
    artista: "Mariah Carey",
    // Video oficial. Verifica que el id siga vigente antes de publicar.
    youtubeId: "yXQViqx6GMY",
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
    titulo: "I unosit menya (Charodei)",
    artista: "Charodei",
    // Pendiente: pegar aquí el id del video oficial (la parte después de `v=` en la URL de YouTube).
    youtubeId: undefined,
  },
  {
    id: "elochka",
    titulo: "V lesu rodilas yolochka",
    artista: "Canción tradicional",
    src: "/audio/v-lesu-rodilas-yolochka.mp3",
  },
];
