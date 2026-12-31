# Mochi

Componentes de interfaz para React con una idea central: **una sola forma que se transforma**. Cambia de tamaño, esquinas y color con muelles suaves (con un rebote que nunca llega al 1 %) y cambia su contenido con un desenfoque corto. Negro, blanco y un verde matcha de acento (más un rojo solo para errores), con tema claro y oscuro.

Funciona en **Next.js** y **Astro** (como isla de React). Solo depende de React ≥ 18.2.

| Componente | Qué hace |
| --- | --- |
| `Button` | Normal → cargando (se encoge a círculo en su sitio, sin mover lo de al lado) → hecho (el check se dibuja). `useButtonStatus` lo gestiona solo. `variant="danger"` para acciones destructivas; `iconOnly` para un botón redondo con solo un icono; `fullWidth` para que ocupe el ancho de su contenedor (en móvil; dos en una fila se lo reparten). |
| `LinkButton` | El mismo botón cuando lleva a otra página: un enlace de verdad (`href`), con la misma forma y pulsación. Con `as`, el enlace del framework (p. ej. `Link` de Next.js). Sin JavaScript (Astro sin isla) se ve, mide y se hunde al pulsarlo igual. |
| `BottomNav` | La navegación inferior del móvil: una píldora con las secciones (enlaces, también el `Link` del framework) y un indicador que viaja a la actual estirándose. Contadores, ninguna actual, una acción aparte en círculo y estilo «burbuja». Fija abajo, sobre la zona segura del iPhone. |
| `Menu`, `ContextMenu` | El botón «…» se transforma en el menú; también con clic derecho o pulsación larga. Se coloca solo para no salirse de la ventana. |
| `Switch` | Interruptor cuya bolita se estira al cambiar: cada borde va en su propio muelle. |
| `ToggleGroup` | Botones que se marcan y desmarcan, con selección múltiple (motivos, filtros): el tono marcado crece desde el centro y el check se dibuja delante del texto. |
| `Checkbox`, `RadioGroup` | Casilla y botones de opción: al marcar, el negro crece desde el centro y el check se dibuja; el estado mixto es una raya. Las flechas mueven y eligen en el grupo. |
| `SegmentedControl` | Pestañas con indicador líquido; las etiquetas cambian de color justo por donde pasa. |
| `Slider` | Manipulación directa; al pasarte del límite se estira y al soltar vuelve con su velocidad. |
| `Select` | El campo se transforma en la lista de opciones; teclado de `<select>`. En pantallas táctiles abre el selector nativo del sistema. |
| `TextField` | La etiqueta sube al escribir; anillo de foco y de error, mensaje que entra con desenfoque, check de «correcto» y botón para ver la contraseña. |
| `SearchField` | El buscador: el campo compacto con su lupa y un aspa para vaciarlo. Con `collapse`, donde falta sitio es solo la lupa: al tocarla, el campo crece desde ella hasta llenar la fila y lo que hubiera a su lado se aparta. |
| `TextArea` | El campo de texto de varias líneas, con la misma etiqueta, anillo y mensaje: crece con el texto, con un muelle, hasta un máximo de líneas y luego se desplaza por dentro. |
| `MediaPlayer` | Island compacta que se abre en reproductor: play/pausa que se transforma y barra arrastrable (`Scrubber`). |
| `ChartCard`, `LineChart` | La línea se dibuja sola; tooltip con puntero o flechas; la cifra cuenta hasta su valor. |
| `CommandPalette` | Paleta ⌘K: filtra al escribir, el resaltado se desliza, Enter ejecuta, Esc cierra. `useCommandK`, `Kbd` y `CommandPaletteTrigger` incluidos. |
| `Dialog` | Ventana que crece desde el botón que la abre y vuelve a él; en pantallas estrechas, hoja que sube desde abajo y se cierra arrastrándola. Admite botones en la cabecera (`headerActions`, p. ej. un menú «…») y una X de cerrar (`showClose`). Si dentro se abre un hueco (`Presence collapse`, `Accordion`), la ventana crece a la vez que él; con `pin="bottom"` lo hace hacia arriba, sin volver a centrarse, para que no se mueva lo que se acaba de pulsar. |
| `Popover` | Panel flotante con contenido libre: el botón se transforma en el panel y vuelve a él. Tab puede salir de él; en pantallas estrechas es una hoja desde abajo. |
| `Drawer` | Panel lateral de toda la altura que entra desde un borde; se cierra arrastrándolo hacia su borde, con Esc, con la X o tocando fuera. |
| `Tooltip` | Etiqueta que sale del elemento al pasar el ratón o al enfocarlo; al pasar a otro elemento, viaja hasta él. No aparece en táctil. |
| `Toaster`, `toast()` | Aviso en píldora; si llega otro, la píldora se transforma en el nuevo. Un texto largo se parte en líneas, con una segunda línea de detalle (`description`) y una acción si hacen falta. Errores en rojo, anunciados con prioridad y sin que otro aviso los tape antes de poder leerlos (`tone: "danger"`); con el mismo `id`, se actualiza en vez de repetirse. |
| `Accordion`, `Collapsible` | Secciones que se abren con muelle; abrir una puede cerrar la otra en el mismo movimiento. La búsqueda del navegador abre la sección donde encuentra el texto. |
| `Tabs` | Pestañas con su contenido: el panel entra en el sentido del indicador y la altura se adapta. |
| `ReorderList` | Lista que se reordena arrastrando por el asa: la fila sigue al dedo, las demás se apartan y al soltar se asienta. También con teclado, y cualquier cambio de orden se anima. |
| `Badge` | Etiqueta de estado pequeña, con los tonos de los botones: si cambia de estado, cambia de ancho y el tono nuevo crece desde el centro. |
| `Avatar` | La foto de una persona en un círculo, en tres tamaños; sin foto, o si no carga, sus iniciales. |
| `Progress`, `ProgressRing` | Barra y anillo de progreso: el valor avanza con un muelle; sin valor, un tramo cruza la barra sin parar, saliendo estirado y encogiéndose al final. Al terminar, el anillo se transforma en un check. |
| `Skeleton`, `SkeletonSwap` | Huecos con la forma de lo que va a llegar y un brillo que los recorre; al llegar el contenido, se funden en él y la altura se adapta. |
| `Presence`, `PresenceGroup`, `AutoHeight` | Aparecer y desaparecer con muelle (también en listas) y alturas que siguen a su contenido, para tus propias pantallas. |
| `MorphBox`, `Swap` | Las piezas base, por si quieres construir tus propios estados. |

Todos se manejan con teclado y lector de pantalla, y respetan «reducir movimiento» del sistema.

## Instalar en un proyecto

Se instala desde GitHub, fijando una versión (una etiqueta del repositorio). Así el proyecto no cambia aunque Mochi siga avanzando, y se pasa a otra versión cuando se decide:

```bash
npm install github:RodzCantCode/mochi#v0.10.0
```

Al instalarse, npm lo compila solo. Probado en un proyecto vacío con React 18.3 (el 2026-10-01 la 0.2.0, la 0.3.0 y la 0.3.1; el 2026-11-30 la 0.3.2; el 2026-12-01 la 0.4.0; el 2026-12-15 la 0.5.0): se instalan y los componentes se renderizan en el servidor. En un despliegue real también funciona: la web de Horizon Sport (https://www.horizonsport.co) usa `github:RodzCantCode/mochi#v0.3.0` y Vercel la instala y compila desde GitHub en cada despliegue desde el 2026-10-01.

Para probar cambios de Mochi en un proyecto antes de sacar versión, se instala desde esta carpeta (desde un proyecto en `~/Developer/<proyecto>`):

```bash
npm install ../mochi --install-links
```

`--install-links` copia el paquete ya compilado en vez de enlazar la carpeta. Sin él, el proyecto cargaría el React de Mochi además del suyo y los componentes fallarían. Ojo: cualquier `npm install` posterior sin esa opción (por ejemplo, al añadir otro paquete) vuelve a convertir la copia en un enlace; para que no pase, pon `install-links=true` en un archivo `.npmrc` del proyecto. Para recoger cambios de Mochi, vuelve a ejecutar el mismo comando. Esto es solo para probar en local: un proyecto que se despliega (Vercel u otro servidor) instala una versión de GitHub.

Importa los estilos **una vez** y pon la fuente Geist.

### Next.js (App Router)

```bash
npm install geist
```

```tsx
// app/layout.tsx
import { GeistSans } from "geist/font/sans";
import "mochi-ui/styles.css";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" data-theme="light" className={GeistSans.variable}>
      <body style={{ background: "var(--mochi-canvas)" }}>{children}</body>
    </html>
  );
}
```

Los componentes ya llevan `"use client"`: se usan directamente desde componentes de servidor, con tres salvedades:

- **Los que reciben funciones** (`onOpenChange`, `onSelect`, `onReorder`…: `Dialog`, `Drawer`, `Menu`, `ContextMenu`, `CommandPalette`, `ReorderList`) van dentro de un archivo tuyo con `"use client"`: un componente de servidor no puede pasar funciones a uno de cliente.
- **`LinkButton as={Link}`** (y `BottomNav as={Link}`): en Next.js 16, el `Link` importado en un componente de servidor es una función y la compilación falla. Úsalo desde un archivo con `"use client"`, o reexporta `Link` desde uno (`"use client"; import Link from "next/link"; export default Link;`) e importa ese.
- **Con webpack** (Next.js 14, o 16 con `--webpack`), importar un componente desde un componente de servidor envía la librería entera al navegador (41,6 kB comprimido en vez de 4,9). Se evita con `experimental: { optimizePackageImports: ["mochi-ui"] }` en `next.config`. Con Turbopack no hace falta.

### Astro

```bash
npx astro add react
npm install @fontsource-variable/geist
```

```astro
---
// src/layouts/Base.astro
import "@fontsource-variable/geist";
import "mochi-ui/styles.css";
---
<html lang="es" data-theme="light" style="--mochi-font-sans: 'Geist Variable', system-ui, sans-serif">
  <body style="background: var(--mochi-canvas)"><slot /></body>
</html>
```

Hay dos formas de usarlos, y la diferencia es si React llega al navegador:

- **Sin isla (sin `client:`)**: Astro dibuja el componente al construir la página y no envía nada de React. Funciona entero lo que no necesita JavaScript: `LinkButton` (forma, tamaño y pulsación, imitada con CSS) y el aspecto de todo. Lo que responde a lo que haces (`Button` con sus estados, `Switch`, `Select`, `Menu`, `Accordion`, `Tabs`, `Tooltip`, `Dialog`…) se ve, pero no responde.
- **Como isla (`client:load`, `client:visible`…)**: funciona entero, pero cada página que lo use carga React en el navegador.

```astro
---
import { LinkButton, Switch } from "mochi-ui";
---
<LinkButton href="/plans">See plans</LinkButton>
<Switch client:load aria-label="Notifications" />
```

Dos cosas que conviene saber en Astro:

- **Qué se puede escribir directamente en un `.astro`**: lo que no envuelve a otro elemento ni se compone de varias piezas. `Menu`, `ContextMenu`, `Popover` y `Tooltip` (que ponen sus manejadores al botón que envuelven), `Accordion` con sus `AccordionItem`, y los que reciben funciones o contenido de React, van dentro de un componente `.tsx` tuyo, usado como isla. Escritos directamente no dan error al cargar, pero no responden (y `Accordion` rompe la compilación).
- **Sin isla**, `ChartCard` enseña «0» y la gráfica vacía, y el progreso sin valor (`Progress` y `ProgressRing` indeterminados) no se ve: los pinta JavaScript, así que necesitan isla.

Para animar con tu propio JavaScript o CSS lo que no sea de Mochi, usa sus curvas y duraciones (`--mochi-ease-*`, `--mochi-duration-*`, ver «Valores del sistema»): así se mueve igual que los componentes.

## Uso

```tsx
import { Button, useButtonStatus, ArrowRightIcon, toast, Toaster } from "mochi-ui";

function Save() {
  const { status, run } = useButtonStatus(() => fetch("/api/save", { method: "POST" }));
  return (
    <>
      <Button status={status} onClick={() => run().then(() => toast("Changes saved"))} icon={<ArrowRightIcon />}>
        Save
      </Button>
      <Toaster />
    </>
  );
}
```

El sitio de pruebas (`npm run dev`, ver «Desarrollo») tiene una página por componente con ejemplos conectados (su código está en `playground/demos.tsx`) y, con el selector «Lista | Demo», Studio: una app de demostración que los usa todos juntos, en escritorio y en móvil (`playground/studio/`).

## Temas

Pon `data-theme` en `<html>`. En un contenedor no basta: lo que se abre encima (ventanas, hojas, menús, paneles, tooltips, avisos y la paleta) se pinta al final de `<body>`, fuera del contenedor, y saldría con el tema de la página.

- `data-theme="light"`: claro (también es lo que sale sin atributo).
- `data-theme="dark"`: oscuro.
- `data-theme="system"`: sigue la preferencia del sistema operativo.

Todos los colores son variables `--mochi-*`. Para ajustar uno en un proyecto concreto basta con redefinirla (por ejemplo `--mochi-accent`) en tu CSS, sin tocar la librería.

El acento es un matcha pastel (`accent`) que siempre lleva texto oscuro encima o va sobre las formas negras; donde el verde va solo sobre el fondo claro (interruptor encendido, check de «correcto») se usa el matcha profundo (`accent-strong`). El rojo (`danger` para bordes e iconos, `danger-strong` para texto) es solo para errores y acciones destructivas. Las reglas completas están en la guía del sistema de diseño (`design-system-src/README.md`) y la página «Colores» del sitio de pruebas los enseña en los dos temas.

## Valores del sistema (tokens)

La fuente única es `tokens/tokens.json` (colores de los dos temas, tipografía, espaciado, radios y sombras) y `tokens/motion.json` (los muelles). De ahí salen:

- `mochi-ui/styles.css` y `mochi-ui/tokens.css`: variables CSS, incluidas curvas `--mochi-ease-*` y duraciones `--mochi-duration-*` equivalentes a cada muelle, para animar con CSS puro (útil en páginas de Astro sin React).
- `mochi-ui/tokens`: los mismos valores para JavaScript (servirán también en una app móvil).
- `mochi-ui/tokens.json`: el archivo fuente, en el formato del sistema de diseño de Claude Design.

Para cambiar un valor: edita el JSON y ejecuta `npm run build`. No edites `src/tokens.ts` ni `src/styles/tokens.css`, que se generan.

Los radios de lo que va dentro de otra forma y llega a su esquina (el resaltado de la opción activa, la carátula del reproductor) no llevan valor en el JSON: llevan `nest`, con el radio de fuera, la separación y, si hace falta, el radio propio, y `scripts/nested-radius.mjs` los calcula con la regla de «Esquinas anidadas» de la guía (`design-system-src/README.md`). Salen como cualquier otro radio (`--mochi-radius-row`, `radius["radius-row"]`, y ya calculados en `mochi-ui/tokens.json`). `npm test` comprueba la cuenta y `npm run test:e2e` mide en el sitio de pruebas cada forma de Mochi que llega a la esquina de otra: un componente nuevo que no la cumpla falla ahí.

Dentro de una ventana, un panel o una tarjeta, los botones y las pestañas de Mochi no son píldoras: toman el radio anidado que el contenedor fija con la variable CSS `--mochi-nested-radius`. Las de Mochi ya la fijan; en una tarjeta de tu proyecto, ponla tú, con un token (`--mochi-radius-xl-control` en una tarjeta de `radius-xl` con 16 a 40 px de relleno, `--mochi-radius-lg-control` en una de `radius-lg` con 11 a 27) o con la cuenta en CSS: `--mochi-nested-radius: max(28px - 20px, 28px / 2)` para una tarjeta de radio 28 con relleno 20.

## Altos de botones y campos

Los altos se ajustan en cada proyecto con variables CSS. Sin tocarlas, miden lo de siempre:

| Variable | De fábrica | Qué mide |
|---|---|---|
| `--mochi-button-height-sm`, `-md`, `-lg` | 36, 44, 56 px | `Button` y `LinkButton` |
| `--mochi-field-height` | 56 px (mínimo 42) | `TextField` y `Select` |
| `--mochi-field-height-sm` | 40 px | `TextField` compacto (`size="sm"`) |
| `--mochi-select-height-sm` | 40 px | `Select` compacto |
| `--mochi-segment-height-sm`, `-md` | 38, 44 px | `SegmentedControl` |

Valen para toda la página o para un trozo, y pueden cambiar con la pantalla. Por ejemplo, más finos solo donde se usa ratón:

```css
@media (min-width: 768px) and (pointer: fine) {
  :root {
    --mochi-button-height-md: 36px;
    --mochi-field-height: 44px;
  }
}
```

En pantallas táctiles, deja los botones en 44 px: es lo que pide un dedo. Lo que se abre encima (ventanas, hojas, menús) se pinta al final de `<body>`: para que lo siga, ponlas en `:root`. `TextArea` crece con su texto y no usa el alto de campo.

## Movimiento

`mochi-ui/motion` expone el motor: `Spring` (un valor que se puede redirigir a mitad de camino sin saltos de posición ni de velocidad), `useSprings` (anima valores escribiendo directamente en el DOM, sin volver a renderizar), `rubberBand` y los muelles con nombre (`springs.morph`, `springs.lead`…). Reglas de uso:

- Una animación no se salta su arranque. Si la pantalla se congela al empezar (el teclado del iPhone, una pantalla pesada que se monta), los muelles esperan y siguen por donde iban: el parón no cuenta. Las transiciones de CSS sí lo cuentan: lo que se abre enfocando un campo va con `useSprings`, no con `transition`.
- Lo que solo se desplaza, gira, crece a escala, se funde o se desenfoca lo mueve el sistema, a los fotogramas que dé la pantalla: 120 en un iPhone o un Mac que los tenga, 60 en ahorro de energía. A lo que escribe la página, Safari le deja la mitad. Se pide con la opción `system` de `useSprings` (ver abajo). Lo que cambia de tamaño o se recorta va entero en la página: si la página se atasca, el sistema sigue con lo suyo y las dos mitades se separarían. En CSS, igual: `transition` y `animation` con las curvas `--mochi-ease-*`, nunca con `linear()`, que Safari no sabe mover sin la página.
- Un muelle movido a mano se lee con `now()`, el reloj de los muelles, nunca con `performance.now()`. La velocidad de un dedo, al revés: con el reloj de la pared.
- La forma cambia con `morph`; lo pequeño (soltar, un punto que aparece) con `snappy`; hundirse al pulsar con `press`.
- En lo que se desplaza (indicador, bolita), el borde que va delante usa `lead` y el de detrás `trail`: así se estira.
- El contenido sale con `fadeOut` y entra 60 ms después con `fadeIn`, con desenfoque: nunca se solapan dos textos.
- Negro ↔ blanco no se funde (pasaría por gris): una copia de la forma en el tono nuevo crece desde su centro. Si una ventana o un panel crece así desde un botón, va algo desenfocado mientras dura el borde del tono viejo.

### Lo que mueve el sistema

```tsx
const look = (angle: number) => ({ transform: `rotate(${angle.toFixed(2)}deg)` });
useSprings(
  { angle: open ? 180 : 0 },
  springs.snappy,
  v => Object.assign(ref.current!.style, look(v.angle)),
  { system: { paint: v => [[ref.current, look(v.angle)]] } },
);
```

`paint` recibe los valores y devuelve el aspecto de cada pieza (`transform`, `opacity` y `filter: blur()`, siempre las mismas propiedades). El muelle se calcula entero por adelantado y se entrega al navegador, así que la función del tercer argumento ya no se llama en cada fotograma: solo al colocar los valores sin animar, al terminar y cuando no puede llevarlo el sistema (sin `element.animate`, con el dedo encima). Opciones:

- `rest` (segundo argumento de `paint`): el aspecto que se queda escrito al acabar; ahí `""` quita la propiedad.
- `done`: ya no queda nada que ver; al irse, termina ahí sin esperar a que el muelle se asiente del todo.
- `ready` y `still`: cuándo no puede llevarlo (arrastrando), y qué valores tienen que estar quietos (el tamaño de una hoja).
- Antes de cambiar un muelle a mano, `handle.take()` lo devuelve a la página. Si cambia algo que usa `paint` y no es un muelle, `handle.repaint()`.

Al cambiar de destino en marcha, la animación nueva repite los primeros 34 ms de la vieja y gira después: el iPhone tarda unos dos fotogramas en enseñarla, y sin eso daba un tirón hacia atrás. Está en `src/motion/system.ts`, medido en el simulador del iPhone Air.

La usan `Dialog` como hoja, `Drawer`, `Toaster`, `Swap`, `Presence` sin `collapse`, `RadioGroup`, las etiquetas de los campos y la pulsación de los botones. Siguen en la página: `Accordion`, `Presence` con `collapse`, `SearchField`, `Popover`, `Menu`, `Select`, `Dialog` como ventana, `SegmentedControl`, `BottomNav`, `Switch`, `Tooltip`, `MorphBox` al cambiar de forma y todo lo que se arrastra.

## Sistema de diseño en Claude Design

Mochi está publicado como sistema de diseño en Claude Design: https://claude.ai/artifact/WrUTHyDF11HVssiwcEgFro (privado; se comparte desde su menú Share). Tiene la guía de marca, los valores de los dos temas y cada componente con su vista previa en vivo (usa el mismo código que este paquete).

Todo lo que publica sale de este repositorio:

- `design-system-src/`: lo que se escribe a mano. `README.md` es la guía de marca; `components/<Componente>/README.md` y `preview.html`, la guía y la vista previa de cada ficha; `components/Cover/`, la portada; `uploads.json`, los ids de los iconos ya subidos.
- `scripts/build-design-system.mjs` genera en `design-system/project/` (ignorado por git) los valores, la fuente, el bundle de componentes, los estilos, los tipos, los iconos y el índice.
- `scripts/check-design-system.mjs` monta cada vista previa como lo hace Claude Design (con React 18 desde jsDelivr) en claro y en oscuro, y avisa de errores.

Para sincronizarlo después de cambiar la librería: `npm run design-system` y pedir a Claude que publique `design-system/project/` en la dirección de arriba. Si cambian los iconos, hay que subirlos de nuevo y actualizar `uploads.json`.

## Desarrollo

```bash
npm install
npm run dev        # sitio de pruebas en http://localhost:5178: una página por componente y la de colores
npm test           # compila y pasa las pruebas unitarias (muelles, contrastes, filtro, colocación del menú, SSR)
npm run test:e2e   # pruebas de interacción con Playwright (compilado y en modo desarrollo); capturas en test/out/
E2E_BROWSER=webkit npm run test:e2e   # las mismas en WebKit, el motor de Safari; capturas en test/out/webkit/
npm run typecheck
npm run design-system  # regenera y comprueba el sistema de diseño
```

Las pruebas de interacción se pasan en Chromium y en WebKit, con pantallas de teléfono, tableta y ordenador. En WebKit se salta lo que solo Chromium sabe emular (colores forzados y zonas seguras), se navega con Opción+Tab (en Safari de Mac, Tab solo salta entre campos) y lo que abre una capa desde un botón se pulsa con el teclado, porque Safari no enfoca un botón al pulsarlo con el ratón.

Para publicar el sitio de pruebas (por ejemplo en Vercel, para verlo en el móvil), la orden de compilación es `npx vite build` y la carpeta que se sirve, `playground-dist`. La compilación por defecto (`npm run build`) solo compila la librería.

El sitio de pruebas es también la presentación de la librería y la referencia de cómo se comporta sola: si algo se ve o se mueve distinto dentro de un proyecto, se compara con su página aquí (o con Studio, la app de demostración, para verlo junto a los demás). Por eso cada componente mantiene la suya con ejemplos conectados.

La carpeta `reel/` es el prototipo del vídeo con el que nació el sistema (una animación de 14 s a 120 BPM); no forma parte del paquete.

## Pendiente

- **Distribución**: se instala por versión desde GitHub y ya funciona en un despliegue real (ver «Instalar en un proyecto»). Si algún día hace falta, la otra opción es publicarlo en npm.
- **App móvil**: cuando se elija la tecnología, los valores (`mochi-ui/tokens`) sirven tal cual; los componentes habrá que rehacerlos para esa plataforma.
- **Alto contraste**: todos los componentes tienen reglas para los colores forzados del sistema (`forced-colors`, el alto contraste de Windows): lo que era sombra pasa a contorno y lo encendido, elegido o resaltado toma los colores de resaltado del sistema. Comprobado solo emulado en Chromium, no en un Windows real.
- **Colores de estado**: hay rojo de error (`danger`, `danger-strong`) y «correcto» usa el matcha profundo (`accent-strong`). No hay color de aviso (ámbar); se añadirá si algún componente lo necesita (`Badge` no: usa los tonos de los botones, y cada proyecto decide qué estado lleva cada uno).
