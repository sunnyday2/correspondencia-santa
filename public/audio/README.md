# Audio de la radio navideña

La aplicación espera estos archivos (formato MP3) en esta carpeta. No se incluyen en el
repositorio. Agrega solo grabaciones que tengas derecho a reproducir y distribuir (dominio público o licencia libre).

Las canciones con derechos de autor (Mariah Carey y Charodei) no usan archivos: se reproducen con el reproductor incrustado de YouTube (`youtubeId` en `src/lib/radio.ts`).

| Emisora | Archivo |
| --- | --- |
| Leontovych, "Shchedryk" | `shchedryk.mp3` |
| Chaikovski, "El Cascanueces" | `cascanueces.mp3` |
| "V lesu rodilas yolochka" | `v-lesu-rodilas-yolochka.mp3` |

Si falta un archivo, la radio muestra "Pista no disponible" para esa emisora y las demás siguen funcionando.
Para cambiar la lista, edita `src/lib/radio.ts`.
