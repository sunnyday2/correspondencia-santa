# SPEC — La Correspondencia de Ded Moroz

## 1. Objetivo

**La Correspondencia de Ded Moroz** (repositorio `correspondencia-santa`) es una aplicación web interactiva con temática invernal inspirada en la oficina postal de **Veliki Ústiug** y la estética artesanal de laca rusa **Zhostovo**. Permite a cualquier persona escribir y enviar una carta a Ded Moroz, recibir al instante una respuesta en formato de postal navideña generada con IA (o respaldo local) junto con una evaluación de espíritu navideño, descargar esa postal en un archivo PDF (con la carta original y la respuesta) y consultar el historial reciente de cartas guardadas.

Incluye también una **radio navideña** con lista de emisoras y un botón de audífonos para escuchar o apagar la música.

Además, incorpora una capa ambiental interactiva tipo **mini-juego** donde las cajitas de regalo y copos de nieve flotantes se comportan como burbujas explotables con confeti de colores y contador regresivo hasta despejar la pantalla.

El proyecto está construido con Next.js (App Router) y preparado para ejecutarse en contenedores sobre **Google Cloud Run** con **Vertex AI (Gemini)** y **Cloud Firestore**.

---

## 2. Stack técnico

- **Framework:** Next.js `16.5.1` (App Router, `output: 'standalone'`, Turbopack, `serverExternalPackages: ['@google-cloud/firestore']`)
- **Biblioteca de UI:** React `19.3.1`
- **Lenguaje:** TypeScript (`^5`)
- **Estilos:** Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`) y estilos personalizados en `src/app/globals.css`
- **IA generativa:** `@google/genai` `^2.32.0` configurado para **Vertex AI / Google Cloud** mediante **ADC / cuenta de servicio** (sin API keys), modelo `gemini-4-hydrogen` por defecto y variables de entorno para proyecto, ubicación y modelo
- **Generación de PDF:** módulo propio sin dependencias (`src/lib/postalPdf.ts`) que escribe el PDF en el cliente con las fuentes estándar Helvetica; texto seleccionable y sin servicios externos
- **Audio:** elemento HTML `<audio>` nativo; sin dependencias adicionales
- **Base de datos:** `@google-cloud/firestore` `^8.7.1` (colección `cartas`)
- **Calidad de código:** ESLint `^10` (`eslint-config-next`)
- **Runtime / Contenedor:** Node.js `22` (`node:22-alpine` en producción)
- **Despliegue objetivo:** Google Cloud Run (puerto `8080`, escucha en `0.0.0.0`)

---

## 3. Diseño visual y estilo de la página

### 3.1 Paleta y estética Zhostovo
- **Fondo principal:** azul medianoche invernal (`#1B365D`) con gradientes radiales suaves en negro laca (`#0B0B0D`), verde pino (`#163828`) y carmesí (`#8B1A1A`).
- **Marco Zhostovo (`src/components/ZhostovoFrame.tsx`):** placa exterior en laca negra `#0B0B0D` con doble borde dorado (`#F2C14E`) y carmesí (`#8B1A1A`), cuatro flores esquineras en SVG (`ZhostovoCornerFlower`) con volutas doradas, hojas verdes y bayas rojas de serbal, y un remate floral superior (`ZhostovoTopCrest`).
- **Tipografía y títulos:** pilas tipográficas locales (`ui-sans-serif`, `Georgia` editorial y `.font-hand` cursiva) sin fetch remoto en build. El título principal utiliza `.title-zhostovo-calligraphy` con degradado crema-oro (`#FFF5CC` → `#F5DA82` → `#D5A33A`).
- **Cabecera y pie ilustrados (`src/app/page.tsx`):**
  - Insignia `"Oficina Postal Oficial de Veliki Ústiug"`.
  - Ilustración principal `public/images/ded-moroz-troika-header.jpg` (Ded Moroz en su trineo rojo y dorado tirado por tres caballos blancos).
  - Pie panorámico con `public/images/nieve-footer.jpg`, degradados de integración y el distintivo `"Correo expreso en troika invernal • Veliki Ústiug"`.
- **Guirnalda postal micro-LED (`src/components/PostalGarlandTrim.tsx`):** franja diagonal roja, blanca y verde (`.postal-trim`) con cable SVG ondulado y 12 bombillas micro-LED multicolores animadas (`microled-twinkle`; 8 visibles en móvil y 12 desde `sm`). Se muestra en el encabezado del formulario y en versión compacta dentro de la postal.

---

## 4. Funcionalidades

### 4.1 Formulario de envío (Panel izquierdo)
- **Tres campos obligatorios en UI:**
  - `Tu nombre` (`name="nombre"`, máximo 80 caracteres)
  - `Tu ciudad` (`name="ciudad"`, máximo 80 caracteres)
  - `Tu carta para Ded Moroz` (`name="carta"`, máximo **500 caracteres**, con contador en tiempo real)
- **Estampilla de la carta:** grupo de botones de radio (`<fieldset>` con leyenda `"Estampilla de tu carta"`) con cuatro diseños de artesanía popular rusa, cada uno con vista previa en miniatura: `Zhostovo` (flores sobre laca negra, por defecto), `Gzhel` (azul cobalto sobre blanco), `Jojloma` (oro, rojo y negro) y `Gorodets` (flores sobre fondo amarillo). La elección se envía con la carta (`estampilla`) y se guarda en Firestore.
- **Chips de sugerencias rápidas:** cuatro accesos directos (`Deseo para mi familia`, `Saludo a Snegúrochka`, `Un regalo con ilusión`, `Agradecimiento invernal`) que rellenan o complementan el texto respetando el límite de 500 caracteres.
- **Validación accesible:** validación en cliente al salir del campo (`blur`) y al enviar (`submit`), con mensajes claros por campo y foco automático en el primer error. En servidor (`POST /api/carta`), se exige `carta` no vacía y `<= 500` caracteres (asignando `"un amigo"` y `"algún lugar del mundo"` si `nombre` o `ciudad` llegan vacíos).
- **Envío:** botón `"Enviar carta a Veliki Ústiug"` que deshabilita reenvíos mientras la solicitud está en curso.

### 4.2 Postal de Ded Moroz (Panel derecho — Pestaña `"Postal de Ded Moroz"`)
- **Estado de carga:** mientras el servidor procesa la carta, el buzón muestra el mensaje `"Los elfos están entregando tu carta..."` junto con indicador visual y barra `<progress>` accesible.
- **Cabecera Zhostovo del buzón:** fondo negro laca (`.zhostovo-header`) con motivo floral SVG, pestañas accesibles (`role="tablist"` con navegación por flechas, `Home` y `End`) y estado `"Veliki Ústiug activo"`.
- **Formato de postal:** marco dentado tipo sello (`.postcard-stamp-frame`), papel pautado (`.postcard-paper`), cabecera `"Correo Aéreo • Veliki Ústiug"`, datos del destinatario (`nombre`, `ciudad` y fecha/hora), insignias de `Espíritu X/10` y `personalidad`, matasellos circular (`"Veliki Ústiug • INVIERNO • Expreso"`), estampilla perforada (`.mini-stamp-perforated`) con el diseño elegido (`EstampillaSvg`), mensaje manuscrito, firma `"Ded Moroz, Veliki Ústiug"` con sello de lacre `"D.M."` y extracto de la carta enviada.
- **Generación de respuesta (`src/lib/santa.ts` y `POST /api/carta`):**
  - `POST /api/carta` delega en `await generarRespuesta({ nombre, ciudad, carta })` dentro de `src/lib/santa.ts`.
  - `generarRespuesta` usa el SDK oficial `@google/genai` configurado para Vertex AI (`vertexai: true`, autenticación por ADC / cuenta de servicio, sin API keys), leyendo proyecto (`GOOGLE_CLOUD_PROJECT` / `GCLOUD_PROJECT`), ubicación (`GOOGLE_CLOUD_LOCATION`, por defecto `global`) y modelo (`GEMINI_MODEL`, por defecto `gemini-4-hydrogen`) desde variables de entorno.
  - Utiliza un `systemInstruction` donde Santa responde con tono **cálido, ingenioso y festivo**, en el **mismo idioma de la carta** y en un **máximo de 3 párrafos**.
  - Si falta configuración de proyecto o falla la llamada al modelo, recurre automáticamente a las plantillas locales de respaldo en `src/lib/santa.ts`.
  - Valida `estampilla` contra la lista de `src/lib/estampillas.ts`; cualquier valor desconocido o ausente se reemplaza por `zhostovo`.
  - Calcula `nivel_espiritu_navideno` (`1–10`) y `personalidad` mediante `evaluarCartaFestiva()`.

#### 4.2.1 Descarga de la postal en PDF
- **Botón:** bajo la postal se muestra `"Descargar postal en PDF"` (`type="button"`). Solo aparece cuando hay una postal visible, ya sea recién generada o reabierta desde `"Cartas recientes"`. Mientras se genera el archivo queda deshabilitado con el texto `"Preparando PDF..."` y el resultado se anuncia en una región `aria-live="polite"` (`"PDF descargado"` o `"No se pudo crear el PDF. Inténtalo de nuevo."`).
- **Generación en cliente:** `src/lib/postalPdf.ts` expone `construirPostalPdf(postal)` (devuelve los bytes del PDF) y `descargarPostalPdf(postal)` (los descarga con un `Blob`). Usa los datos ya en memoria; no hay llamada adicional al servidor ni a Firestore.
- **Estampilla en el PDF:** la estampilla elegida se dibuja como vectores en la esquina superior derecha de la primera página (mismas formas que el SVG de la página, definidas en `src/lib/estampillas.ts`). Las postales antiguas sin `estampilla` usan `zhostovo`.
- **La radio no forma parte del PDF:** la música y sus controles viven solo en la página.
- **Contenido del PDF:** hoja `A5` horizontal con el marco de la postal (borde dorado y carmesí sobre fondo crema), cabecera `"Correo Aéreo • Veliki Ústiug"`, destinatario (`nombre`, `ciudad`, fecha/hora), `Espíritu X/10` y `personalidad`, la **carta original completa** del usuario (sección `"Tu carta"`), la respuesta completa de Ded Moroz (sección `"Respuesta de Ded Moroz"`) y la firma `"Ded Moroz, Veliki Ústiug"`. Si el contenido no cabe, continúa en páginas adicionales con el mismo marco y numeración `n/N`; no se recorta.
- **Postales del historial:** `GET /api/cartas` no devuelve el texto de la carta (para no exponer públicamente cartas ajenas). Por eso el PDF de una postal reabierta desde `"Cartas recientes"` omite la sección `"Tu carta"`; el PDF de la postal recién generada en la sesión sí la incluye.
- **Texto, no captura:** el PDF usa texto vectorial (seleccionable y accesible), no una imagen de la pantalla. Se usan las fuentes estándar del PDF (WinAnsi / Latin-1), por lo que los caracteres latinos con acento, `ñ` y comillas tipográficas se ven bien; los caracteres fuera de ese conjunto (por ejemplo cirílico o emojis) se sustituyen por `?`.
- **Nombre del archivo:** `postal-ded-moroz-<nombre-slug>-<AAAAMMDD>.pdf`, donde `<nombre-slug>` es el nombre en minúsculas, sin acentos, con guiones y limitado a 40 caracteres (`amigo` si queda vacío).
- **Privacidad:** el PDF se genera y se guarda solo en el dispositivo del usuario; no se sube ni se persiste.

### 4.3 Cartas recientes (Panel derecho — Pestaña `"Cartas recientes"`)
- **Consulta al servidor:** al cargar la aplicación y al cambiar de pestaña se consulta `GET /api/cartas` (`Cache-Control: no-store`, `force-dynamic`), que obtiene hasta `20` cartas recientes desde Cloud Firestore ordenadas por `createdAt` descendente (`obtenerCartasRecientesFirestore`).
- **Historial navegable:** muestra remitente, ciudad, fecha/hora, insignias de espíritu navideño y personalidad, extracto de la respuesta y un botón `"Ver postal de <nombre>"` para abrir esa respuesta nuevamente en la pestaña `"Postal de Ded Moroz"`.

### 4.4 Animación invernal y mini-juego de burbujas (`src/components/SnowfallBackdrop.tsx`)
- **Elementos flotantes:** combinación de cajitas de regalo SVG (3 variantes: rojo/oro, verde/oro, crema/carmesí) y copos de nieve (cristales SVG y copos circulares), envueltos en un halo sutil de burbuja de jabón iridiscente. En pantalla pequeña (`< 640px`) se muestran `10` elementos activos y desde `sm` (`>= 640px`) `18` elementos activos, de modo que todos los elementos contabilizados sean visibles y alcanzables en cualquier pantalla.
- **Interacción sin bloquear la UI:** el contenedor fijo (`z-20`) mantiene `pointer-events-none`, mientras únicamente cada cajita o copo tiene `pointer-events-auto` y un área cómoda de toque/clic, permitiendo usar el formulario y el buzón normalmente.
- **Explosión de burbuja de jabón y confeti:** al hacer clic o tocar una cajita o copo de nieve:
  - El elemento desaparece del cielo en ese instante.
  - En las coordenadas exactas del clic se dispara una onda expansiva de burbuja de jabón con brillo iridiscente multicolor y una lluvia radial de partículas de confeti y micro-gotas de colores que caen y se desvanecen (animado con `transform` y `opacity` en compositor).
  - Bajo `prefers-reduced-motion: reduce`, la explosión se simplifica a un desvanecimiento suave sin partículas voladoras ni movimiento brusco.
- **Contador decreciente y bucle de juego:**
  - Con cada burbuja explotada, el contador de elementos restantes disminuye en `1` hasta poder llegar a `0` (ninguna restante en pantalla).
  - Un panel HUD compacto en la esquina inferior derecha (`z-40`) muestra el contador regresivo (`Restantes: N`), un botón de reinicio (`"Volver a lanzar"` / `"Jugar de nuevo"`) disponible tras explotar al menos una burbuja o al completar todas (`0` restantes con mensaje festivo `"¡Todas explotadas!"`), y el control accesible `"Pausar animación"` / `"Activar animación"` (WCAG 2.2.2).

### 4.5 Radio navideña (`src/components/RadioNavidena.tsx`)
- **Solo en la página:** la radio no se refleja en el PDF (ni sus controles ni su imagen).
- **Ubicación:** control fijo en la esquina inferior izquierda (`z-40`), opuesto al HUD del mini-juego. Sin reproducción automática: la música solo suena tras una acción del usuario.
- **Botón de audífonos:** botón circular con icono SVG de audífonos que **enciende o apaga** la música (`aria-pressed`, `aria-label` `"Escuchar música"` / `"Apagar música"`). Los cambios de estado se anuncian en una región `aria-live="polite"`.
- **Lista de emisoras:** botón `"📻 <título de la emisora>"` que abre y cierra la lista (`aria-expanded`). La lista es un grupo de botones de radio (`<input type="radio">` en un `<fieldset>` con leyenda `"Radio navideña"`), navegable con teclado. Elegir una emisora la reproduce de inmediato y la deja en bucle (`loop`).
- **Emisoras (`src/lib/radio.ts`):**
  1. Mariah Carey, `"All I Want for Christmas Is You"`
  2. `"Shchedryk"` (Mykola Leontovych)
  3. `"El Cascanueces"` (Piotr I. Chaikovski)
  4. `"I unosit menya"` (Charodei, transliterado del ruso)
  5. `"V lesu rodilas yolochka"`
- **Canciones con derechos de autor (Mariah Carey y Charodei):** se reproducen con el **reproductor incrustado oficial de YouTube** (`youtube-nocookie.com`, campo `youtubeId` de `src/lib/radio.ts`). La plataforma aporta las licencias; la app no aloja ni copia el audio. El reproductor es visible mientras suena (no se oculta, por los términos de YouTube) y se desmonta al apagar la música. Si una emisora no tiene `youtubeId` ni `src`, muestra `"Pista no disponible. Prueba con otra emisora."`.
- **Canciones de dominio público (`Shchedryk`, `El Cascanueces`, `V lesu rodilas yolochka`):** usan `<audio>` con archivos MP3 en `public/audio/` (nombres en `public/audio/README.md`), que **no se incluyen en el repositorio**. Si falta un archivo, la emisora muestra el mismo mensaje y las demás siguen funcionando. Se carga bajo demanda (`preload="none"`).

---

## 5. Estructura de archivos

```text
correspondencia-santa/
├── public/
│   ├── audio/
│   │   └── README.md                    # Archivos MP3 esperados por la radio (no incluidos)
│   └── images/
│       ├── ded-moroz-troika-header.jpg  # Ilustración principal del trineo de Ded Moroz
│       └── nieve-footer.jpg             # Paisaje invernal panorámico del footer
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── carta/
│   │   │   │   └── route.ts             # POST /api/carta (validación + generarRespuesta + Firestore)
│   │   │   └── cartas/
│   │   │       └── route.ts             # GET /api/cartas (lectura desde Firestore)
│   │   ├── globals.css                  # Paleta Zhostovo, papel postal, burbujas, confeti y accesibilidad
│   │   ├── layout.tsx                   # Layout raíz (<html lang="es">) y metadatos
│   │   └── page.tsx                     # Página principal dentro de ZhostovoFrame
│   ├── components/
│   │   ├── CorrespondenciaApp.tsx       # Interfaz interactiva cliente (formulario + buzón)
│   │   ├── EstampillaSvg.tsx            # Dibujo SVG de la estampilla (Zhostovo, Gzhel, Jojloma, Gorodets)
│   │   ├── PostalGarlandTrim.tsx        # Franja postal tricolor con guirnalda micro-LED
│   │   ├── RadioNavidena.tsx            # Radio navideña: botón de audífonos y lista de emisoras
│   │   ├── SnowfallBackdrop.tsx         # Nieve/regalos interactivos con explosión de burbuja y confeti
│   │   └── ZhostovoFrame.tsx            # Marco lacado Zhostovo con flores SVG
│   └── lib/
│       ├── estampillas.ts               # Catálogo de estampillas (formas compartidas por SVG y PDF)
│       ├── firestore.ts                 # Cliente singleton y consultas a Cloud Firestore
│       ├── postalPdf.ts                 # Generación y descarga del PDF de la postal (cliente, sin dependencias)
│       ├── radio.ts                     # Lista de emisoras de la radio navideña
│       └── santa.ts                     # Validación, evaluación festiva, Gemini Vertex AI y respaldo local
├── Dockerfile                           # Imagen multi-etapa de producción (0.0.0.0:8080)
├── next.config.ts                       # output: 'standalone', Firestore external, Turbopack CSS
├── package.json                         # Scripts y dependencias del proyecto
├── tsconfig.json                        # Configuración de TypeScript
├── eslint.config.mjs                    # Reglas de linting de Next.js
├── .dockerignore                        # Exclusiones para build de Docker
├── .gcloudignore                        # Exclusiones para Google Cloud Build / Run
├── .gitignore                           # Ignorados estándar de Next.js y archivos .env*
└── SPEC.md                              # Especificación técnica de la aplicación
```

---

## 6. Cómo correr en local

### Requisitos previos
- Node.js `>= 20.9` (recomendado Node.js `22`) y `npm`.
- Opcional para IA y persistencia real en Vertex AI y Firestore:
  - `GOOGLE_CLOUD_PROJECT` (o `GCLOUD_PROJECT`) con ADC (`gcloud auth application-default login` o cuenta de servicio vía `GOOGLE_APPLICATION_CREDENTIALS`) y facturación habilitada.
  - `GOOGLE_CLOUD_LOCATION` (por defecto `global`) y `GEMINI_MODEL` (por defecto `gemini-4-hydrogen`).
  - No se utilizan API keys; si no hay proyecto/credenciales o falla la llamada al modelo, `generarRespuesta()` responde automáticamente con las plantillas locales en `src/lib/santa.ts`.

### Desarrollo
```bash
npm install
npm run dev
```
Abre `http://localhost:3000` en el navegador.

### Verificación y compilación de producción
```bash
npm run lint
npx tsc --noEmit
npm run build
```

Para ejecutar la compilación `standalone` igual que en producción:
```bash
cp -R .next/static .next/standalone/.next/static
cp -R public .next/standalone/public
PORT=8080 HOSTNAME=0.0.0.0 node .next/standalone/server.js
```
Luego abre `http://localhost:8080`.

---

## 7. Cómo desplegar en Google Cloud Run

La aplicación incluye `output: 'standalone'` en `next.config.ts` y un `Dockerfile` multi-etapa configurado para escuchar en `0.0.0.0:8080`.

### Opción A: Despliegue directo desde el código fuente
```bash
gcloud run deploy correspondencia-santa \
  --source . \
  --region us-central1 \
  --port 8080 \
  --allow-unauthenticated
```

### Opción B: Construir imagen con Docker / Artifact Registry
```bash
docker build -t gcr.io/TU_PROYECTO/correspondencia-santa:latest .
docker push gcr.io/TU_PROYECTO/correspondencia-santa:latest

gcloud run deploy correspondencia-santa \
  --image gcr.io/TU_PROYECTO/correspondencia-santa:latest \
  --region us-central1 \
  --port 8080 \
  --allow-unauthenticated
```

---

## 8. Decisiones tomadas

- **IA en Vertex AI sin API keys (`src/lib/santa.ts` y `src/app/api/carta/route.ts`):** `generarRespuesta({ nombre, ciudad, carta })` encapsula la llamada a `@google/genai` con `vertexai: true` y autenticación ADC / cuenta de servicio (leyendo `GOOGLE_CLOUD_PROJECT` / `GCLOUD_PROJECT`, `GOOGLE_CLOUD_LOCATION` y `GEMINI_MODEL`, con `gemini-4-hydrogen` por defecto), aplicando un `systemInstruction` cálido, ingenioso y festivo en el idioma de la carta (máximo 3 párrafos) y respaldo automático a las plantillas locales si la llamada falla.
- **Persistencia en Cloud Firestore (`src/lib/firestore.ts`):** se inicializa `Firestore` de forma perezosa con singleton en `globalThis.__santaFirestore` para no fallar en tiempo de build; en `POST /api/carta` los errores de escritura se registran sin bloquear la entrega de la postal al usuario.
- **PDF generado en el cliente con un escritor propio:** se evita un endpoint de servidor y un navegador headless en Cloud Run (más memoria, imagen más pesada y arranque en frío más lento). Los datos de la postal ya están en el navegador, así que no hay costo extra de servidor ni acceso adicional a Firestore. Se escribe el PDF directamente (fuentes estándar, texto vectorial) en lugar de añadir `jspdf` o `html2canvas`: no suma dependencias ni peso al bundle y el texto queda seleccionable. La contrapartida es la limitación de fuentes estándar (Latin-1).
- **Estampillas como datos, no como imágenes:** cada diseño es una lista de círculos y elipses (`src/lib/estampillas.ts`) que se renderiza como SVG en la página y como vectores en el PDF. Así hay una sola fuente de verdad, sin archivos de imagen ni dependencias. Son motivos estilizados e inspirados en cada artesanía, no reproducciones fieles. Añadir una estampilla es añadir una entrada a la lista.
- **Radio híbrida (`<audio>` + YouTube incrustado) y sin audio en el repositorio:** sin dependencias de npm. Las canciones protegidas usan el embed oficial en lugar de alojar el audio. A cambio, hay un servicio externo (YouTube) y su reproductor se ve en pantalla; los MP3 de dominio público se agregan por separado en `public/audio/`. Nunca se reproduce sola, por política de autoplay de los navegadores y por accesibilidad.
- **Tipografía del sistema sin fetch remoto en build:** se eligieron pilas tipográficas locales en `src/app/globals.css` para que `npm run build` y `docker build` funcionen sin acceso saliente a Google Fonts.
- **Juego de burbujas sobre capas no bloqueantes:** el telón de caída (`z-20`) no intercepta eventos fuera de cada cajita/copo, adapta la cantidad total según el breakpoint (`10` en móvil, `18` en `sm+`) para que siempre se pueda llegar a `0`, y anima las explosiones únicamente con `transform` y `opacity` respetando `prefers-reduced-motion`.
- **Contenedor `standalone` no-root:** el `Dockerfile` copia únicamente `.next/standalone`, `.next/static` y `public`, ejecutando `node server.js` bajo el usuario `nextjs` en `0.0.0.0:8080`.

---

## 9. Pendientes

- **Pruebas automatizadas y verificación E2E en navegador:** añadir pruebas unitarias/integración para `validarCartaInput`, `evaluarCartaFestiva`, `generarRespuesta`, `/api/carta` y `/api/cartas`, además de pruebas de navegador (desktop y móvil) incluyendo el mini-juego de explosión de burbujas la descarga del PDF (nombre de archivo, contenido, carta original y mensajes largos con varias páginas) y la radio (encender/apagar, cambio de emisora y pista no disponible).
- **Audio de la radio:** conseguir MP3 con licencia libre para `Shchedryk`, `El Cascanueces` y `V lesu rodilas yolochka` (las composiciones son de dominio público, pero cada grabación tiene su propia licencia). Verificar el `youtubeId` de Mariah Carey y completar el de Charodei, confirmando el título exacto de la canción. Revisar que los videos permitan incrustarse.
- **Soporte de alfabetos no latinos en el PDF:** incrustar una fuente Unicode (por ejemplo, con cirílico) si se quieren cartas en ruso u otros alfabetos.
- **Limpieza de recursos no referenciados:** verificar y retirar si ya no se utiliza el archivo `src/app/api/ded-moroz-na-troyke.jpg`.
- **Rate limiting y moderación adicional:** incorporar límite de tasa por IP/sesión en `POST /api/carta` para proteger la cuota de Gemini y Firestore en producción.
