# SPEC — La Correspondencia de Ded Moroz

## 1. Objetivo

**La Correspondencia de Ded Moroz** (repositorio `correspondencia-santa`) es una aplicación web interactiva con temática invernal inspirada en la oficina postal de **Veliki Ústiug** y la estética artesanal de laca rusa **Zhostovo**. Permite a cualquier persona escribir y enviar una carta a Ded Moroz, recibir al instante una respuesta en formato de postal navideña generada con IA (o respaldo local) junto con una evaluación de espíritu navideño, y consultar el historial reciente de cartas guardadas.

Además, incorpora una capa ambiental interactiva tipo **mini-juego** donde las cajitas de regalo y copos de nieve flotantes se comportan como burbujas explotables con confeti de colores y contador regresivo hasta despejar la pantalla.

El proyecto está construido con Next.js (App Router) y preparado para ejecutarse en contenedores sobre **Google Cloud Run** con **Vertex AI (Gemini)** y **Cloud Firestore**.

---

## 2. Stack técnico

- **Framework:** Next.js `16.5.1` (App Router, `output: 'standalone'`, Turbopack, `serverExternalPackages: ['@google-cloud/firestore']`)
- **Biblioteca de UI:** React `19.3.1`
- **Lenguaje:** TypeScript (`^5`)
- **Estilos:** Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`) y estilos personalizados en `src/app/globals.css`
- **IA generativa:** `@google/genai` `^2.32.0` configurado para **Vertex AI / Google Cloud** mediante **ADC / cuenta de servicio** (sin API keys), modelo `gemini-4-hydrogen` por defecto y variables de entorno para proyecto, ubicación y modelo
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
- **Chips de sugerencias rápidas:** cuatro accesos directos (`Deseo para mi familia`, `Saludo a Snegúrochka`, `Un regalo con ilusión`, `Agradecimiento invernal`) que rellenan o complementan el texto respetando el límite de 500 caracteres.
- **Validación accesible:** validación en cliente al salir del campo (`blur`) y al enviar (`submit`), con mensajes claros por campo y foco automático en el primer error. En servidor (`POST /api/carta`), se exige `carta` no vacía y `<= 500` caracteres (asignando `"un amigo"` y `"algún lugar del mundo"` si `nombre` o `ciudad` llegan vacíos).
- **Envío:** botón `"Enviar carta a Veliki Ústiug"` que deshabilita reenvíos mientras la solicitud está en curso.

### 4.2 Postal de Ded Moroz (Panel derecho — Pestaña `"Postal de Ded Moroz"`)
- **Estado de carga:** mientras el servidor procesa la carta, el buzón muestra el mensaje `"Los elfos están entregando tu carta..."` junto con indicador visual y barra `<progress>` accesible.
- **Cabecera Zhostovo del buzón:** fondo negro laca (`.zhostovo-header`) con motivo floral SVG, pestañas accesibles (`role="tablist"` con navegación por flechas, `Home` y `End`) y estado `"Veliki Ústiug activo"`.
- **Formato de postal:** marco dentado tipo sello (`.postcard-stamp-frame`), papel pautado (`.postcard-paper`), cabecera `"Correo Aéreo • Veliki Ústiug"`, datos del destinatario (`nombre`, `ciudad` y fecha/hora), insignias de `Espíritu X/10` y `personalidad`, matasellos circular (`"Veliki Ústiug • INVIERNO • Expreso"`), estampilla perforada (`.mini-stamp-perforated`), mensaje manuscrito, firma `"Ded Moroz, Veliki Ústiug"` con sello de lacre `"D.M."` y extracto de la carta enviada.
- **Generación de respuesta (`src/lib/santa.ts` y `POST /api/carta`):**
  - `POST /api/carta` delega en `await generarRespuesta({ nombre, ciudad, carta })` dentro de `src/lib/santa.ts`.
  - `generarRespuesta` usa el SDK oficial `@google/genai` configurado para Vertex AI (`vertexai: true`, autenticación por ADC / cuenta de servicio, sin API keys), leyendo proyecto (`GOOGLE_CLOUD_PROJECT` / `GCLOUD_PROJECT`), ubicación (`GOOGLE_CLOUD_LOCATION`, por defecto `global`) y modelo (`GEMINI_MODEL`, por defecto `gemini-4-hydrogen`) desde variables de entorno.
  - Utiliza un `systemInstruction` donde Santa responde con tono **cálido, ingenioso y festivo**, en el **mismo idioma de la carta** y en un **máximo de 3 párrafos**.
  - Si falta configuración de proyecto o falla la llamada al modelo, recurre automáticamente a las plantillas locales de respaldo en `src/lib/santa.ts`.
  - Calcula `nivel_espiritu_navideno` (`1–10`) y `personalidad` mediante `evaluarCartaFestiva()`.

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

---

## 5. Estructura de archivos

```text
correspondencia-santa/
├── public/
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
│   │   ├── PostalGarlandTrim.tsx        # Franja postal tricolor con guirnalda micro-LED
│   │   ├── SnowfallBackdrop.tsx         # Nieve/regalos interactivos con explosión de burbuja y confeti
│   │   └── ZhostovoFrame.tsx            # Marco lacado Zhostovo con flores SVG
│   └── lib/
│       ├── firestore.ts                 # Cliente singleton y consultas a Cloud Firestore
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
- **Tipografía del sistema sin fetch remoto en build:** se eligieron pilas tipográficas locales en `src/app/globals.css` para que `npm run build` y `docker build` funcionen sin acceso saliente a Google Fonts.
- **Juego de burbujas sobre capas no bloqueantes:** el telón de caída (`z-20`) no intercepta eventos fuera de cada cajita/copo, adapta la cantidad total según el breakpoint (`10` en móvil, `18` en `sm+`) para que siempre se pueda llegar a `0`, y anima las explosiones únicamente con `transform` y `opacity` respetando `prefers-reduced-motion`.
- **Contenedor `standalone` no-root:** el `Dockerfile` copia únicamente `.next/standalone`, `.next/static` y `public`, ejecutando `node server.js` bajo el usuario `nextjs` en `0.0.0.0:8080`.

---

## 9. Pendientes

- **Pruebas automatizadas y verificación E2E en navegador:** añadir pruebas unitarias/integración para `validarCartaInput`, `evaluarCartaFestiva`, `generarRespuesta`, `/api/carta` y `/api/cartas`, además de pruebas de navegador (desktop y móvil) incluyendo el mini-juego de explosión de burbujas.
- **Limpieza de recursos no referenciados:** verificar y retirar si ya no se utiliza el archivo `src/app/api/ded-moroz-na-troyke.jpg`.
- **Rate limiting y moderación adicional:** incorporar límite de tasa por IP/sesión en `POST /api/carta` para proteger la cuota de Gemini y Firestore en producción.
