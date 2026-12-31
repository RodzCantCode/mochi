# Siguientes componentes de Mochi

> **Actualizado:** 2026-12-31. La 0.10.0, pedida por `phsport-app`: `Dialog` crece a la vez que el
> hueco que se abre dentro (iba detrás con su propio muelle, hasta 116 px, y empujaba lo de abajo más
> allá de su sitio) y, con `pin="bottom"`, deja quieto el borde de abajo. Antes (2026-12-30), la 0.9.0, pedida por `phsport-app`: lo que solo se mueve, gira, se
> escala o se funde lo mueve el sistema, a los fotogramas de la pantalla (120 en un iPhone que los
> tenga, 60 en ahorro de energía). Aprobada por el usuario tras probarla en su iPhone. Está en el
> README, «Lo que mueve el sistema». Antes (2026-12-24), la 0.8.0, pedida por `phsport-app`: los muelles no cuentan el tiempo que la
> pantalla ha estado congelada (el teclado del iPhone se comía el arranque de las animaciones),
> `SearchField` (el buscador que sale de su lupa) y tres cambios que eran en seco. Aprobada por el
> usuario. Antes (2026-12-22), la 0.7.0, pedida por `phsport-app` para aprovechar mejor la pantalla:
> los altos de botones, campos, desplegables y controles segmentados se ajustan en cada proyecto con
> variables CSS (sin tocarlas, miden lo de siempre), y `TextField` tiene un tamaño compacto
> (`size="sm"`). Está en el README, «Altos de botones y campos».
> Antes (2026-12-16), la 0.6.0, pedida por `phsport-app` para dejar `sonner`: avisos con
> textos largos y errores (`toast()` y `Toaster`), y el arreglo de la página que encogía al abrir
> una ventana. Aprobada por el usuario y subida a GitHub (etiqueta `v0.6.0`).
> Antes (2026-12-15), la 0.5.0, aprobada por el usuario y subida a GitHub (etiqueta
> `v0.5.0`): la navegación inferior (`BottomNav`), botones en la cabecera de `Dialog`, el arreglo
> del ancho de pantalla en el móvil (la hoja, y lo demás que se abre encima, podía salir más
> ancha que la pantalla), las [esquinas anidadas](esquinas-anidadas.md) y la distancia de
> `Tooltip` (`offset`).
> Antes, encargo de `phsport-app` para la 0.4.0 (botón a todo el ancho,
> campo de varias líneas, botones que se marcan, etiqueta de estado y avatar): hecho, probado y
> subido a GitHub como la 0.4.0 (etiqueta `v0.4.0`, aprobado por el usuario). Antes,
> 2026-11-30: quinta revisión, de toda la librería y el sitio de pruebas: sus
> 41 hallazgos están corregidos, cada uno con su prueba, y subidos a GitHub como la 0.3.2
> (2026-11-30, para que `phsport-app` la instale por versión); ocho más
> esperan decisión del usuario (ver «Bloqueos»). Lo anterior (2026-10-01): los 11 fallos de la cuarta revisión y uno más del arrastre,
> arreglados y subidos; después, la batería también en WebKit, el botón hundido y el alto
> contraste de todos los componentes, también subidos. Traspaso temporal: acento cambiado a matcha, rojo de error añadido
> y componentes nuevos hechos y probados: campo de texto, diálogo y hoja, menú, selector y
> tooltip, acordeón, pestañas con contenido y piezas de movimiento, y casilla y botón de opción,
> barra y anillo de progreso y esqueleto de carga, con las correcciones de tres revisiones
> independientes, y panel flotante, panel lateral y lista que se reordena, hechos y probados;
> todo subido a GitHub. Después, Studio, una app de demostración en el sitio de pruebas que los
> usa todos juntos; todo subido a GitHub. Tras probarlo el usuario, tres arreglos de
> movimiento y el selector de tema movido a la navegación; todo subido. Después, un repaso en
> el simulador de iOS (iPhone y iPad, claro y oscuro, grabado): sus 14 hallazgos, arreglados
> y subidos, y uno menor que salió al comprobarlos (la página «Colores» en móvil), también.
> Sigue la pasada final de repaso y pulido (ver «Próximos pasos»). Lo pendiente de la librería en general está en el
> [README](../../../README.md#pendiente); aquí solo lo de esta tarea.

## Objetivo

Ampliar Mochi con los componentes que más se usan en web, móvil y escritorio, manteniéndola
compacta y con el mismo nivel de acabado: muelles, cambio de contenido con desenfoque, tema claro
y oscuro, teclado y lector de pantalla, pruebas y ficha en el sistema de diseño. Hecho = cada
componente nuevo en la librería, con su página en el sitio de pruebas, pruebas unitarias y de
interacción en verde y su ficha publicada en el sistema de diseño.

## Estado actual

- **Hecho en esta tanda:**
  - Acento matcha pastel (`accent` #A9C98B, texto encima en tinta) y matcha profundo
    (`accent-strong`) para el verde que va solo sobre el lienzo claro (interruptor encendido,
    check de «correcto»). El anillo de foco también es matcha. Rojo coral para errores:
    `danger`, `on-danger` y `danger-strong` (texto).
  - `TextField`, `Dialog` (ventana que crece desde el botón; hoja en pantallas de menos de
    640 px), `Menu` y `ContextMenu` (propios, sin Radix, como eligió el usuario).
  - `Button` gana `variant="danger"` e `iconOnly`. Ocho iconos nuevos (More, Alert, Eye, EyeOff,
    Trash, Copy, Pencil, Share).
  - El banco de pruebas es ahora un sitio con menú lateral, una página por componente, la
    página «Colores» y el tema recordado (`npm run dev`, http://localhost:5178).
  - Sistema de diseño republicado (versión 6) con las tres fichas nuevas, los colores y los
    25 iconos: https://claude.ai/artifact/WrUTHyDF11HVssiwcEgFro (privado).
  - Una revisión independiente encontró 13 fallos con caso reproducible (foco que se escapaba por
    la copia del botón, diálogos anidados, Esc con `dismissible={false}`, toques que atravesaban
    el fondo, refs de React 19, hoja que no volvía si no se dejaba cerrar, reabrir desde otro
    botón, `autoFocus`, nombre del menú repetido, estilo del campo, botón del ojo). Todos
    corregidos y cubiertos por pruebas. Uno estaba en `src/internal/refs.ts`, anterior a esta
    tanda: ahora respeta la limpieza de las refs de React 19.
  - Arreglados dos fallos que solo se veían en modo desarrollo: el indicador de
    SegmentedControl saltaba sin estirarse y los botones (MorphBox) crecían desde ancho 0 al
    cargar la página.
- **Tras la primera prueba del usuario en su iPhone (Safari y Brave, iOS 27):**
  - Arreglado: al cargar, un botón encogía y movía a los de al lado. Ahora encoge dentro de su
    hueco (`holdSpace` en MorphBox). Medido: los vecinos se quedan quietos en todo el ciclo.
  - Cambiado sin poder probarlo en un iPhone: la paleta de comandos daba un salto al salir el
    teclado. Ahora sigue la parte visible de la pantalla (`useVisualViewport` en
    `src/internal/overlay.ts`), cabe encima del teclado y bloquea el desplazamiento de la
    página. Comprobado simulando esa parte visible en Chromium y por el usuario en su iPhone.
  - En Safari (no en Brave), la hoja de «Rename» se quedaba debajo del teclado. Ahora el diálogo
    también se coloca sobre la parte visible: la hoja sube con el teclado. Comprobado simulando
    esa parte visible en Chromium y por el usuario en su iPhone.
  - El resto de componentes le funcionó bien en el iPhone.
- **Git:** todo subido a GitHub (`RodzCantCode/mochi`, **público**, rama `main`), incluidos
  casilla, radio, progreso y esqueleto, los paneles y la lista, y Studio. El usuario va a publicar el sitio de pruebas en Vercel para
  probarlo en su iPhone (compilación y carpeta, en el README, apartado «Desarrollo»).
- **Acordeón, pestañas y movimiento (hechos y subidos):** `Collapsible`, `Accordion` y
  `AccordionItem` (contenido cerrado con `hidden="until-found"`, puesto a mano porque React no
  lo admite), `Tabs` (SegmentedControl + AutoHeight + Swap con sentido), `Presence`,
  `PresenceGroup` y `AutoHeight`. `Swap` gana `align="start"` y `slide`; las opciones de
  SegmentedControl, `id`.
- **Segunda revisión independiente** (acordeón, pestañas, movimiento, tooltip y selector): 18
  fallos con caso reproducible, todos corregidos. El grave: con React 18, abrir una sección del
  acordeón tumbaba la aplicación (bucle de actualizaciones). Otros: el tooltip no dejaba pasar
  los atributos de un Menu que lo envolviera (ni al revés), un <Suspense> podía dejar sin
  globo a todos los tooltips, el selector perdía el foco al elegir con el ratón, las filas que
  salían de PresenceGroup se desordenaban y el relleno propio hacía saltar las alturas. El
  tooltip se rehízo: su globo es un único elemento fuera del árbol de React con sus propios
  muelles, y cada Tooltip pinta su texto dentro con un portal. `className` del Tooltip va
  ahora al elemento; la clase del globo es `bubbleClassName`.
- **Selector y tooltip (subidos, luego corregidos en la revisión):** `Select` (campo de 56 px o píldora compacta; en
  táctil, `<select>` nativo encima) y `Tooltip` (un único globo que viaja de un elemento a otro).
  Menú, menú contextual y selector comparten la lista en `src/internal/listPopup.tsx`, y la
  colocación de menús y tooltips está en `src/internal/placement.ts`.
- **Casilla, radio, progreso y esqueleto (hechos y subidos):** `Checkbox` (con estado mixto) y
  `RadioGroup` (con `options`), que comparten `src/internal/choice.tsx`; `Progress` y
  `ProgressRing`; `Skeleton` y `SkeletonSwap` (Swap + AutoHeight). Cada uno con su página en el
  sitio de pruebas, casos límite en páginas ocultas y su ficha (`Checkbox`, `Progress`,
  `Skeleton`) en `design-system-src/components/`. Cómo se comportan está en esas fichas.
- **Panel flotante, panel lateral y lista que se reordena (hechos y subidos):** `Popover`,
  `Drawer` y `ReorderList`, con el icono nuevo `GripIcon`. Cada uno con su página en el sitio de
  pruebas y su ficha (`Popover`, `Drawer`, `ReorderList`) en `design-system-src/components/`;
  cómo se comportan está en esas fichas. Sin revisión independiente todavía: va en la pasada
  final.
- **Studio, la app de demostración (hecha y subida):** en el sitio de pruebas, bajo «Mochi»,
  el selector «Lista | Demo». En «Demo», la columna lateral es la navegación de la app (en
  móvil, un panel lateral con el botón de menú) y el contenido, sus páginas: proyectos (carga
  con esqueleto, búsqueda, filtros en un panel flotante, orden, menú «…» y menú contextual con
  renombrar, duplicar y borrar con deshacer), un proyecto (estadísticas, actividad, pistas que
  suenan y se reordenan, subida con progreso, compartir, editar en panel lateral, ajustes en
  acordeón), ajustes de la cuenta y ayuda; ⌘K con su propia paleta y el reproductor flotando
  abajo mientras suena algo. El código está en `playground/studio/` (datos en memoria: recargar
  lo devuelve a como empieza). No destapó fallos de la librería. El sitio entero usa todo el
  ancho de la pantalla (el usuario lo pidió el 2026-09-29): en «Lista», más tarjetas por fila y
  las secciones de cada componente lado a lado si caben; en Studio, desde 1200 px, la lista de
  proyectos en columnas, el resumen y la ayuda a dos columnas y los ajustes en rejilla.
- **Arreglos de movimiento tras probar Studio (hechos y subidos, 2026-09-29):** el usuario
  mandó un vídeo con dos fallos. (1) Al abrir una sección del acordeón de ajustes, dentro de
  unas pestañas, la tarjeta perdía por abajo las esquinas redondas y la sombra: el contenedor
  de las pestañas (`AutoHeight`) volvía a animar ese crecimiento con su propio muelle, iba
  detrás y recortaba. Ahora lo que anima su alto (acordeón, `AutoHeight`, mensaje del campo de
  texto) lleva la marca `data-mochi-sizing` mientras se mueve, y un `AutoHeight` que la ve
  dentro sigue el cambio al momento. (2) La ventana «New project», al crecer desde el botón
  negro, tenía un aro negro de bordes muy marcados; ahora la forma va desenfocada (hasta 6 px)
  mientras queda negro, en todo lo que crece desde un botón de otro tono (ventana, panel
  flotante, menú y selector). Además, las páginas de Studio cambian con `Swap` (la vieja sale
  y la nueva entra con desenfoque), como pidió el usuario.
- **Hoja y teclado (hecho y subido, 2026-09-29):** cuatro fallos encontrados en el simulador
  de iOS, con una causa común: el contenido de `Dialog` se colocaba en su sitio final y la forma
  lo iba descubriendo, también en la hoja y al recolocarse por el teclado, así que al salir el
  teclado el contenido saltaba y volvía, y al cerrar con el teclado abierto se quedaba un panel
  vacío que desaparecía a media pantalla. Ahora el contenido va pegado a la forma salvo mientras
  la ventana crece desde el botón; la hoja sale por debajo de la pantalla entera (no de lo que
  deja el teclado); la cabecera y los botones no se desplazan y `.mochi-dialog__body` se
  desplaza si no cabe (antes se desplazaba todo y los botones quedaban fuera y asomando); y
  `useScrollLock` devuelve la página a donde estaba al soltar (Safari de iOS la mueve con el
  teclado aunque esté bloqueada; antes quedaba unos 200 puntos más abajo). Efecto visible
  además: la hoja sube, se arrastra y baja con su contenido (antes el contenido se quedaba
  quieto y la hoja lo descubría).
- **Página «Colores» en móvil (hecho y subido, 2026-09-29):** el texto de las muestras se
  salía de su columna (en WebKit, 3 px fuera de la pantalla a 390 de ancho). Ahora la columna
  de texto se estrecha, los nombres se parten por los guiones y los valores solo tras una coma.
- **Aterrizaje en el botón, tableta en vertical y botón en oscuro (hecho y subido,
  2026-09-29):** (14) al cerrar, el panel flotante, la ventana y los menús vuelven al botón tal
  como está (`useOriginOnClose` en `src/internal/overlay.ts`: rehace la copia del botón y
  repinta mientras cambia de ancho; `readOrigin` toma el tono al que va un botón a medio
  cambiar), así «Filters» aterriza en el negro «Filters · 2» y el selector en «Name» sin
  salto. (9) La estructura de móvil del sitio llega hasta 767 px (antes 860): el iPad en
  vertical tiene columna lateral; y la tarjeta ancha de la portada ocupa la fila hasta que
  caben tres columnas (con una sola, «span 2» sacaba la página por la derecha; ya pasaba entre
  861 y ~975 px). (12) En oscuro, el botón `solid` dentro de ventanas, hojas y paneles va
  invertido (`fill` con texto `on-fill`), decidido por el usuario.
- **Sitio y Studio, ajustes del repaso en el simulador (hecho y subido, 2026-09-29):** en
  móvil, con la página más corta que la pantalla, el contenido ya no baja (`align-content:
  start` en `.site`); la caja de «Share project» ocupa el ancho de la hoja en móvil; cada
  proyecto de Studio tiene sus propias escuchas (`playsFor` en `playground/studio/data.ts`,
  que escala y varía la base según el id); y `<meta name="theme-color">` sigue al tema. En
  Safari de iOS 27 las franjas de arriba y abajo se actualizan al cerrar el panel lateral (con
  él abierto conservan el color anterior: comportamiento de Safari, se deja así).
- **Botón, efecto al pasar el ratón y paleta en táctil (hecho y subido, 2026-09-29):**
  (1) un `Button` que cambia de variante conservaba el color de texto de la primera
  («Filters» se quedaba negro sobre negro al filtrar): el cambio de tono ahora también cambia
  de capa en el `Swap` del `MorphBox`, y el texto se funde al color nuevo. (2) Todos los
  `:hover` de la librería y del sitio van dentro de `@media (hover: hover)` (en táctil se
  quedaban pegados tras el toque), y el enlace de la página actual ya no pierde su color al
  pasar el ratón (con ratón, su fondo negro pasaba a casi transparente y el texto blanco no se
  leía). (3) La paleta en pantallas sin ratón (`hover: none`) no enseña «esc», ↵, atajos ni
  el ⌘K del buscador, y su campo lleva `autoCapitalize` y `autoCorrect` en «off».
- **Selector de tema en la navegación (hecho y subido, 2026-09-29):** a petición del usuario
  («molesta tan a la vista»), sale de la barra superior. En escritorio va abajo del todo de la
  columna lateral, fijo aunque la lista se desplace; en móvil, abajo del panel lateral, que
  ahora abre el botón de menú en los dos modos (en «Lista» sustituye a la tira horizontal de
  enlaces; lo eligió el usuario). El panel lateral y el menú son del sitio (`playground/main.tsx`),
  no de Studio.
- **Tercera revisión independiente** (dos revisores con contexto limpio: comportamiento con
  React 18.2, 18.3 y 19, y accesibilidad, estilos y documentación): 18 fallos distintos con caso
  reproducible (dos los encontraron los dos), todos corregidos salvo el contraste del filo (se
  queda así por decisión del usuario; ver «Decisiones tomadas»). Los de código tienen prueba, menos el rendimiento (medido aparte) y el aviso de
  error de una casilla sin etiqueta (sin lector de pantalla con que probarlo). Los
  que más importaban: un valor `NaN` (p. ej. `0/0` al empezar una subida) dejaba la barra
  congelada y pidiendo fotogramas sin fin; marcar 300 casillas forzaba 300 recálculos de la
  página; tras reiniciar el formulario, lo enviado no coincidía con lo visible, y lo desactivado
  se enviaba; en alto contraste los radios y las barras no se veían. Uno estaba en `Swap`,
  anterior a esta tanda: la capa que sale enseñaba el contenido de cuando apareció, no el último
  (se veía al volver a cargar un `SkeletonSwap`).
- **Cuarta revisión independiente (pasada final, 2026-09-30):** dos revisores con contexto
  limpio (comportamiento con React 18.2, 18.3 y 19 y renderizado en servidor; accesibilidad,
  estilos y documentación) sobre panel flotante, panel lateral, lista, Studio y lo cambiado
  desde la tercera. 11 fallos distintos con caso reproducible, arreglados el 2026-10-01 (lo
  aprobó el usuario), cada uno con su prueba de interacción:
  1. `useScrollLock` devolvía la página a donde estaba al abrir aunque la app la hubiera
     movido mientras tanto (una orden de la paleta con `scrollIntoView()` acababa en 0 en vez
     de ~2500). Regresión del arreglo del teclado de iOS (b28c46d).
  2. El destino del muelle de `Drawer` ignoraba el arrastre: cualquier render (en Studio,
     con una pista sonando) lo devolvía a 0 bajo el dedo y no se cerraba.
  3. `ReorderList`: mover con el teclado a una posición que no existía al levantar la fila
     (se añade una mientras tanto) daba `NaN`: la fila se quedaba a escala 1,02 y el bucle de
     animación no paraba.
  4. `ReorderList`: si la fila arrastrada desaparecía de `items`, el desplazamiento automático
     seguía solo (la página bajaba hasta el final).
  5. `Presence` con `collapse` (y `PresenceGroup`) no ponía `data-mochi-sizing`: el
     `AutoHeight` de fuera recortaba hasta 51 px durante ~450 ms («Upload stem» en Studio).
  6. «Reducir movimiento» no se respetaba al mover una fila con el teclado, al soltar el panel
     lateral sin cerrarlo y al soltar la hoja (llamadas directas al muelle).
  7. La etiqueta y el texto de ejemplo del campo, sobre `canvas` dentro de ventanas, hojas y
     paneles, en claro: 4,47:1 (mínimo 4,5:1). La prueba de contraste solo miraba `surface`.
  8. Mientras se cierran, Popover, Drawer y Dialog no llevan `inert`: Tab puede entrar y el
     foco acaba en `<body>` al desmontarse (Chromium).
  9. Con colores forzados, el acordeón y el selector no enseñan el foco (lo marcan con
     `box-shadow`, que desaparece).
  10. Con `viewport-fit=cover`, el panel lateral y la hoja ignoran las zonas seguras laterales
      y superior (título bajo la muesca en horizontal, X bajo la barra de estado).
  11. `README.md` y `design-system-src/README.md` decían que `data-theme` vale en cualquier
      contenedor; lo que se abre encima va en un portal en `<body>` y no lo hereda.

  Del 1: al soltar el bloqueo, la página solo vuelve a su sitio si la parte visible cambió
  durante el bloqueo (salió un teclado) y lo que la movió fue el teclado (un desplazamiento con
  un campo enfocado o justo tras cambiar la parte visible); lo que mueve la app se queda,
  también si lo hace justo antes de soltar (`watchKeyboardScroll` en `src/internal/overlay.ts`).
  Al probarlos salió uno más, arreglado también (lo aprobó el usuario): arrastrar el panel
  lateral deprisa, pararse y soltar lo cerraba como si se lanzara (guardaba la velocidad del
  último movimiento aunque el dedo estuviera quieto). Ahora esa velocidad se apaga en 100 ms
  quieto (`releaseVelocity` en `src/motion/spring.ts`), también en la hoja y en la lista.
  Del 6 salió un cuarto caso, arreglado igual: `LineChart` volvía a dibujar la línea animada al
  cambiar los datos. Del 9, además del acordeón y el selector, el campo de texto y el panel de
  pestañas (también marcaban el foco con sombra). Para el 3 y el 4 hay un caso oculto nuevo,
  `#/_cases/reorder-live`.
- **Quinta revisión independiente (2026-11-17):** toda la librería y el sitio de pruebas, con
  cinco revisores de contexto limpio (capas que se abren; resto de componentes; accesibilidad y
  estilos; Next.js, instalación y peso; Astro, React 18.2/18.3/19 e hidratación) y el fallo ya
  conocido del botón que desaparece. Los de componentes, capas y accesibilidad se volvieron a
  ejecutar antes de apuntarlos; de los de Next.js y Astro, que reprodujo su revisor, se
  repitieron el 4, el 30 (`as={Link}`), el 32 y el 33 (lo que no responde en un `.astro`). El
  31 (peso con webpack) y el salto al hidratar en Next.js quedan con la medida del revisor.
  **Corregidos todos el 2026-11-17; subidos en la 0.3.2 el 2026-11-30**; cómo quedó lo que no es evidente
  está en «Decisiones tomadas», y las pruebas, en «Verificación realizada». Librería:
  1. (Grave) Si el botón que abrió `Dialog`, `Popover`, `Menu` o `Select` desaparece con la capa
     abierta, al cerrarse la forma vuelve, opaca, al hueco donde estaba y el foco cae en
     `<body>` (en Studio, al borrar un proyecto desde su fila). `Drawer` y la paleta pierden el
     foco igual.
  2. (Grave) `Toast`: tras pulsar su acción («Undo») con el puntero o el foco encima, la pausa
     se queda puesta y los avisos siguientes no se van nunca.
  3. (Grave) En WebKit, con Tab a secas (Safari se salta los botones), el foco sale de `Dialog`
     y `Drawer` a la página de detrás, que se puede manejar; en `Popover` sale y el panel queda
     abierto. La batería navegaba con Opción+Tab y no lo veía.
  4. (Grave) Next.js 16 en desarrollo: `Tooltip`, `Popover` o `Menu` con su botón escritos en un
     componente de servidor tumban la página («React.Children.only expected…»): el hijo llega
     como referencia diferida.
  5. Reabrir `Dialog`, `Drawer` o `Popover` mientras se cierran (100–250 ms después) deja el foco
     fuera: se enfoca dentro de algo todavía `inert`.
  6. `Drawer`: arrastrar dentro de una capa hija (la lista de un `Select`, un `Dialog`) mueve y
     cierra el panel; un clic con 10 px de movimiento en un menú hijo no elige.
  7. `ContextMenu`: responde a eventos de capas hijas de su zona (pulsación larga sobre el fondo
     de un menú abierto: abre el de la fila equivocada; clic derecho en un campo de un diálogo
     hijo: anula el menú del navegador).
  8. Paleta en táctil: tocar el fondo la cierra y el toque pulsa lo de debajo.
  9. Una ventana, panel lateral o paleta abiertos desde un `Popover`, `Menu` o `Select` quedan
     debajo de su fondo invisible (z-index 1000 frente a 1050): el primer clic no llega.
  10. Formularios: `Select` y `Switch`, tras reiniciar el formulario, enseñan una cosa y envían
      otra; `Switch` desactivado se envía; `TextField` no controlado no se reinicia.
  11. Paleta: el foco no vuelve cuando la orden abre un `Dialog` (al cerrarlo, `<body>`) ni, en
      modo desarrollo, al cerrarla con Esc.
  12. Un valor `NaN` en `Slider` o `ChartCard` deja el muelle congelado y pidiendo fotogramas
      sin fin aunque después llegue un número (el mismo fallo que se arregló solo en `Progress`).
  13. Campo de contraseña: pulsar el ojo con el ratón manda el cursor al principio (Chromium).
  14. Un `Button` con estados se queda hundido (0,965) tras activarlo con Enter.
  15. `ReorderList` se queda bloqueada (fila levantada, desplazamiento automático en marcha) si
      el asa pierde la captura del puntero, p. ej. si `renderItem` la pinta en otro sitio al
      arrastrar.
  16. `MediaPlayer` y `Scrubber`: con duración `NaN` o `Infinity` pintan «-NaN:NaN» y llaman a
      `onSeek(NaN)`; `Scrubber` desactivado responde al teclado tras un clic; en modo desarrollo
      el reproductor anima su ancho al cargar.
  17. HTML del servidor, antes de hidratar o sin JavaScript: las etiquetas de
      `SegmentedControl`, `Tabs` y `ChartCard` no se leen (negro sobre negro); `Button` con
      `status` «loading» o «success» mide 0 px de ancho; `Select sm`, `CommandPaletteTrigger` y
      `MorphBox` con `height` salen más bajos y saltan 18–32 px al hidratar; el mensaje de
      `TextField` se recoge y vuelve a crecer; `Button` y `LinkButton` se estiran en una columna
      flex o una rejilla.
  18. `LineChart`: sin datos pinta un punto en la esquina y un tooltip vacío; igual con el índice
      activo fuera de rango; con etiquetas repetidas, claves duplicadas y filas viejas en la
      tabla para lectores de pantalla.
  19. `Slider`: con `step` decimal entrega 0,30000000000000004; el rebote contra el límite con
      el teclado ignora «reducir movimiento».
  20. `SegmentedControl` con la primera opción desactivada y sin valor: Tab se salta el control.
      La capa que sale de `Swap` (un panel de `Tabs`) sigue siendo enfocable y el foco acaba en
      `<body>`.
  21. `Button` y `Switch` desactivados reaccionan a la pulsación.
  22. Paleta: si `commands` cambia con ella abierta, la fila pinta y ejecuta (con clic) el
      comando viejo; pulsar el panel fuera del campo la deja sin teclado (Esc no la cierra).
  23. `Menu` dentro de `Dialog` o `Drawer`: Tab con el menú abierto se salta la trampa de foco.
      Un clic fuera de un `Menu` deja el foco en `<body>`.
  24. Al redimensionar con la capa abierta, `Popover`, `Menu` y `Select` no siguen a su botón; y
      `Popover`, al cruzar 640 px, vuelve a montar su contenido (se pierde lo escrito).
  25. `Toast`: pulsar su acción con el teclado deja el foco en `<body>`.
  26. Lectores de pantalla: `Select md` dice la etiqueta dos veces; la paleta sin resultados es
      una lista sin opciones y no anuncia «No results»; en `Tabs`, `aria-controls` de las no
      elegidas apunta a ids que no existen; `Tooltip` repite como descripción el nombre.
  27. Con colores forzados, el error no se distingue en el propio control (campo, casilla,
      radio).
  28. `nearestIndex` (una función pura) no se puede llamar desde un componente de servidor.
  29. Optimización medida: los iconos no se podan; importar uno, o un componente que use uno,
      arrastra los 26 (1,0–1,15 kB comprimido de más).

  Documentación (README): 30. `LinkButton as={Link}` desde un componente de servidor rompe la
  compilación en Next 16, y «se usan directamente desde componentes de servidor» no vale para
  los que piden funciones; 31. con webpack, importar un componente desde servidor envía la
  librería entera (41,6 kB frente a 4,9 con `optimizePackageImports`); 32. tras
  `--install-links`, otro `npm install` sin la opción lo convierte en enlace y falla (React
  duplicado); 33. en Astro, los que envuelven a su botón y los compuestos no se pueden
  escribir directamente en un `.astro`; sin isla, `ChartCard` enseña «0» y el progreso sin
  valor no se ve.

  Sitio de pruebas: 34. «Colores» se sale 36 px a 320 px de ancho; 35. Studio, borrar desde los
  ajustes del proyecto: la ventana desaparece de golpe, la página que sale enseña «This project
  doesn’t exist anymore» y el foco se pierde; 36. Studio en móvil: el «·» de la cabecera del
  proyecto queda solo en una línea; 37. al enfocar con Tab, los últimos enlaces de la columna
  lateral quedan tapados por el selector de tema; 38. con colores forzados, la página actual no
  se distingue en la navegación; 39. «Colores» sin `h1` y, en Studio, el acordeón salta de `h1`
  a `h3`; 40. Studio: texto atenuado sobre superficies en tono de lienzo a 4,44:1; 41. en
  «Movimiento», quitar una tarea con el teclado deja el foco en `<body>`.

  Lo que pide una decisión del usuario está en «Bloqueos». Firefox no se pudo mirar: el
  Playwright del repo (1.63) pide una versión de Firefox que no está instalada. Los casos
  ocultos nuevos para las pruebas: `#/_cases/lost-origin`, `forms-reset`, `odd-values`,
  `layers`, `reorder-remount`, `palette-live` y `player-narrow`.
- **LinkButton (2026-10-01, versión 0.3.0, etiqueta `v0.3.0`):** el botón cuando lleva a otra página, pedido al
  empezar a usar Mochi en `ph-sport-web` (allí casi todos los botones son enlaces). Es un `<a>`
  (o el enlace del framework con `as`, p. ej. `Link` de Next.js) con la forma, tamaños,
  variantes y pulsación de `Button`, sin estados de carga; Enter lo sigue y Espacio no lo hunde.
  Además, `Button` y `LinkButton` llevan su alto (y el ancho de `iconOnly`) en el CSS: el HTML
  del servidor mide lo mismo antes de JavaScript (antes, ~20 px de alto hasta medirse), así que
  en Astro un `LinkButton` puede ir sin isla. En la 0.3.1, sin JavaScript (sin `data-measured`)
  la pulsación se imita con CSS (`press` al hundirse, `snappy` al volver; nada con «reducir
  movimiento»): el usuario eligió para `ph-sport-web` React solo al construir, sin islas.
- **ph-sport-web adopta Mochi (2026-10-01, en otra sesión, rama `feat/rediseno-mochi`):** v0.3.1
  desde GitHub, React solo al construir y sin islas (decisión del usuario, que se registra en el
  `DECISIONS.md` de ese repo). De Mochi usa lo que funciona sin JavaScript (`LinkButton`, valores
  y estilos); lo interactivo de la web (selector de idioma, acordeón, pestañas, menú móvil,
  tooltip, raíl arrastrable, botón que se transforma al copiar) lo hace con código propio
  ligero y las curvas `--mochi-ease-*`. Primer hueco que devolvió: la guía de Astro no decía qué
  pasa sin isla (corregida en el README).
- **Versión 0.2.0 (2026-10-01):** etiqueta `v0.2.0` en GitHub. Instalada desde GitHub en un
  proyecto vacío con React 18.3 (`npm install github:RodzCantCode/mochi#v0.2.0`): npm la compila
  al instalarla y el botón se renderiza en el servidor. Los proyectos instalan una versión fija
  (README, «Instalar en un proyecto»).
- **Resto de la pasada final (hecho y subido, 2026-10-01):**
  - La batería de interacción corre también en WebKit (`E2E_BROWSER=webkit npm run test:e2e`;
    cómo, en el README, «Desarrollo»). Lo que solo Chromium emula (colores forzados, zonas
    seguras) se salta; se navega con Opción+Tab; lo que abre una capa desde un botón se pulsa
    con el teclado (`focusClick`), porque Safari no enfoca el botón con el ratón. Las pruebas
    que en WebKit fallaban por tiempos (arrastrar 70 px en un instante es lanzarlo; medir
    desde fuera llega tarde) ahora arrastran a ritmo de dedo y miden dentro de la página. No
    salió ningún fallo de la librería propio de WebKit.
  - El botón (MorphBox) ya no se queda hundido con Espacio pulsado y Tab: se suelta al perder
    el foco.
  - El punto del check del botón al terminar de cargar no existe: en Safari del simulador de
    iOS, un trazo con `stroke-dashoffset` 1 no pinta nada; el punto sale solo con un trazo casi
    sin dibujar (0,999), que era el caso del anillo, ya arreglado.
  - Alto contraste en todos los componentes (ver «Decisiones tomadas»).
- **0.4.0, pedida por `phsport-app` (2026-12-01, subida con la etiqueta `v0.4.0`):** la sesión de esa app, con el reparto
  aprobado por el usuario allí («Si son piezas reutilizables, sí… si es algo puntual… no merece el
  esfuerzo»), pidió lo genérico de su pantalla de revisión de diseños; lo propio de la app (la
  tarjeta que se desliza, la lista de votos, la subida de archivos) se queda allí. Hecho:
  - `Button` y `LinkButton` ganan `fullWidth` (antes, el ancho en línea de `MorphBox` anulaba un
    `w-full` de fuera; lo había apuntado la auditoría de octubre de `phsport-app`).
  - `TextArea`: el campo de varias líneas, con la API de `TextField` más `minRows` y `maxRows`.
  - `ToggleGroup`: botones que se marcan, con selección múltiple (`aria-pressed` en un grupo).
  - `Badge`: etiqueta de estado con los tonos de `Button`; sin ámbar.
  - `Avatar`: foto con iniciales de reserva, en tres tamaños.
  Cada uno con su página en el sitio de pruebas (y la ventana de revisión de la app montada con
  ellos en «Text area»), pruebas y ficha en `design-system-src/components/`. El mensaje bajo el
  campo pasó a `src/internal/fieldMessage.tsx` para que lo compartan `TextField` y `TextArea`.
- **Ancho de pantalla en el móvil (2026-12-01, preparado como 0.4.1; salió en la 0.5.0):** `phsport-app` vio la
  ficha (un `Dialog`) salir en hoja de 450 px en una pantalla de 390, cortada por la derecha, al
  abrirse justo tras navegar. Causa: en el móvil, mientras la página es más ancha que la
  pantalla, el navegador agranda `innerWidth` e `innerHeight` en la misma proporción (medido en
  Chromium: 474 × 1026 en vez de 390 × 844) y, al volver, no avisa con `resize`. Además, el
  bloqueo de desplazamiento tomaba esa diferencia por una barra y añadía 76 px de margen a la
  página (también lo vio `phsport-app`, que además usa `scrollbar-gutter: stable`). Arreglo:
  `viewportSize()` en `src/internal/overlay.ts`, que usan ventana, hoja, paneles, menús,
  selector, tooltip y la lista que se reordena, y un bloqueo que compensa lo que mide (ver
  «Decisiones tomadas»). En la app hay dos rodeos (un `resize` falso al abrir y
  `html { padding-right: 0 !important }`) que se quitan al instalar la 0.5.0.
- **0.5.0, pedida por `phsport-app` (2026-12-01; subida el 2026-12-15):** el usuario aprobó en esa sesión
  rehacer la app entera con Mochi, y esa sesión pidió lo que solo puede hacer Mochi:
  - `BottomNav`: la navegación inferior del móvil, adelantada a la sidebar (ver
    [sidebar.md](sidebar.md#decisiones-tomadas-con-el-usuario)). Enlaces con icono, nombre y
    contador, la actual con `aria-current` (o ninguna), el indicador de `SegmentedControl`,
    estilo «burbuja», una acción aparte en círculo y fija sobre la zona segura. Página en el
    sitio de pruebas (grupo nuevo «Navegación») y caso oculto `#/_cases/bottom-nav-fixed`.
  - `Dialog`: `headerActions` (p. ej. un `Menu` «…» junto al título) y `showClose` (la X, la
    misma que la del panel lateral). El foco al abrir ya no puede caer en la cabecera.
  - El arreglo del ancho de pantalla en el móvil (el punto anterior).
  - `Tooltip`: `offset`, la distancia en px entre el globo y lo que explica (8 si no se dice).
    La barra lateral de la app plegada necesita 20, para que el globo salga fuera de su placa.
  La sidebar sigue esperando el visto bueno del usuario a su diseño.
- **0.10.0, pedida por `phsport-app` (2026-12-31):** `Dialog` crece en el mismo fotograma que el hueco que se abre
  dentro, y tiene `pin="bottom"`. Cada pieza que mueve su alto apunta de cuál parte (`markSizing`), la ventana se corre lo que se
  han movido (`SizingWatch`), nunca más de lo que cambia el contenido, y solo anima con su muelle el resto. Descartados:
  volver a dibujar en mitad del fotograma (`flushSync`), que daba un fogonazo y podía cerrar la ventana de golpe, y
  adivinar el alto de partida probando sumas, que con dieciséis huecos a la vez se atascaba. Sin probar en un iPhone de verdad.
- **0.9.0, pedida por `phsport-app` (2026-12-30):** los muelles, en manos del sistema donde se puede
  (`src/motion/system.ts` y la opción `system` de `useSprings`). Safari deja en 60 fotogramas lo que se anima
  con JavaScript, y en 30 en ahorro de energía; medido en un iPhone Air, con el sistema son 120 y 60. Lo que cambia de
  tamaño o se arrastra sigue como estaba: a medias, la pieza se descuadraba. Las curvas `--mochi-ease-*` pasan de
  `linear()` a `cubic-bezier()`. No cambia nada de cómo se usan los componentes.
- **0.8.0, pedida por `phsport-app` (2026-12-24):**
  - El reloj de los muelles (`src/motion/clock.ts`). Al abrir un campo, el iPhone congela la pantalla
    entre 100 y 500 ms; los muelles seguían contando, y el primer fotograma tras el parón ya iba por el
    final. Ahora, con algo animándose, un fotograma de más de 45 ms cuenta como uno normal; varios seguidos
    (un aparato lento) cuentan 45 ms cada uno, para no eternizarse. Se mide entre fotogramas y no entre
    lecturas: al montar cien piezas, cada una lee el reloj y el parón salía partido en trozos cortos. Se descartó esperar un fotograma antes
    de arrancar: el teclado puede llegar después del primero. La velocidad del dedo sigue con el reloj de
    la pared (`wallNow`): si no, un arrastre con un parón saldría más rápido de lo que fue.
  - `SearchField`. El movimiento lo escriben los muelles en variables de la raíz y el CSS decide, con
    `@media`, si les hace caso: así pasa de lupa a campo con el ancho sin medir nada en JavaScript, y sale
    bien del servidor. Lo que reparte el ancho va en `:where()`, para que las clases del proyecto ganen
    aunque se carguen antes que `styles.css`.
  - Ya no son en seco: el tono que vuelve atrás a medias (`MorphBox`), las pestañas que cambian de tamaño
    con el indicador en camino y el rótulo de un botón, si es solo texto (sin contar las cifras, para que
    una cuenta no parpadee, y sin fundir lo que cambia sin parar, que no llegaría a leerse).
  - Siguen en seco, y no los pide nadie: la foto nueva de un `Avatar` (pasa por las iniciales), el texto de
    un aviso con el mismo `id` y el de un `Tooltip` que ya se ve o cuyo botón desaparece.
- **0.7.0, pedida por `phsport-app` (2026-12-22):** altos ajustables y `TextField` compacto. El alto
  ya no lo escribe JavaScript: lo pone el CSS y `MorphBox` lo mide (`height="css"`), así que también
  sigue a una regla `@media`. Se descartó cambiar los altos de fábrica: habría movido los demás
  proyectos.
- **0.6.0, pedida por `phsport-app` (subida el 2026-12-16):** la app cambia `sonner` por los
  avisos de Mochi, y hacían falta errores y frases enteras. `toast()` gana `description`,
  `tone: "danger"` e `id`, y los textos largos se parten en líneas; `Toaster`, `label` y un
  `offset` que también acepta CSS. Un aviso de una línea se ve igual que en la 0.5.0. Lo que hace
  cada cosa está en la [ficha de Toast](../../../design-system-src/components/Toast/README.md); el
  porqué, en «Decisiones tomadas». Casos ocultos: `#/_cases/toast` y `#/_cases/toast-custom`.
  Trae también un arreglo: con `scrollbar-gutter: stable`, la página encogía lo que mide la barra
  al abrir una capa. El hueco se mide ahora en la caja de la página y no en `clientWidth`, que
  Chromium da sin descontarlo. La 0.5.0 tiene el fallo.
- **Plan acordado:** pulir Mochi aquí antes de integrarlo en `phsport-app` (en una sesión aparte
  en esa carpeta; el mensaje para arrancarla se le dio al usuario en el chat).
- El usuario probó en su iPhone (Safari) la paleta y la hoja de «Rename» tras los arreglos:
  funcionan.

## Decisiones tomadas

- **Motores y dispositivos (el usuario, 2026-09-29):** se prueba en Chromium (Chrome, Edge,
  Android) y WebKit (Safari y todo el iPhone), no en Firefox, y en los tres tamaños: teléfono,
  tableta y ordenador. Lo que un motor no permite se deja estar, sin inventos para forzarlo:
  por ejemplo, en Safari de escritorio `Dialog` sin `origin` aparece con un fundido en vez de
  crecer desde el botón, porque Safari no enfoca el botón al pulsarlo (en WebKit la ventana
  está a su ancho final, 423 px, dos fotogramas después del clic; en Chromium, a 206 px y
  creciendo).

- Radix se decide pieza a pieza, con su peso delante; por defecto, componentes propios. El menú
  se hizo propio. Pesos (minificado y comprimido, sin React):
  - Radix, medido el 2026-09-28 con `@radix-ui/react-dialog` 1.1.23: diálogo 13,2 kB, tooltip
    18,4 kB, popover 23,0 kB, menú desplegable 28,9 kB, selector 29,5 kB; React 67,4 kB.
  - Mochi entera: 15,8 kB antes de la primera tanda, 32,7 kB antes de la casilla, el progreso
    y el esqueleto, 37,5 kB antes de los paneles y la lista, 42,4 kB ahora (medido el
    2026-09-29 con el mismo método).
  - Coste de cada pieza nueva sobre Button + CommandPalette: TextField +1,2 kB, Dialog +3,6 kB,
    Menu y ContextMenu +4,6 kB. Diálogo y menú comparten `src/internal/overlay.ts`. Sobre
    Button + Menu: Select +1,2 kB (comparte la lista del menú) y Tooltip +1,5 kB. Sobre Button +
    SegmentedControl: Presence y AutoHeight +1,5 kB, Accordion +2,9 kB, Tabs +0,8 kB. Sobre
    Button + Switch: Checkbox +3,2 kB o RadioGroup +3,3 kB (comparten el mensaje y AutoHeight),
    Progress y ProgressRing +1,7 kB, Skeleton y SkeletonSwap +0,7 kB, ReorderList +4,0 kB.
    Sobre Button + Dialog: Popover +1,9 kB (en móvil usa la hoja del diálogo) y Drawer +2,5 kB
    (usa las piezas del diálogo). Radix Popover pesa 23,0 kB.
- `accent` es pastel y no pasa 3:1 sobre el lienzo claro. Por eso la prueba de contraste exige
  3:1 a `accent-strong`, y `accent` solo va sobre `solid` o con texto encima.
- Receta de un componente nuevo (la que siguieron los 12 actuales): valores de `tokens/` →
  componente en `src/components/` con `useSprings` → estilos en `src/styles/components.css`
  solo con variables `--mochi-*` → export en `src/index.ts` → pruebas (`test/unit/`, y
  `test/e2e.mjs` para la interacción) → demo en `playground/demos.tsx` y página en
  `playground/pages.tsx` → guía y vista previa en `design-system-src/components/<Nombre>/` y su
  nombre en `CARDS` de `scripts/build-design-system.mjs` → `npm run design-system` y publicar.
  Si hay iconos nuevos: añadirlos a `ICONS`, subirlos al sistema y apuntar sus ids en
  `design-system-src/uploads.json`.
- Lo que se abre encima (diálogo, menú) crece desde el botón que lo abre. Mientras está abierto,
  el botón se oculta con un contador, porque un menú y el diálogo que abre pueden salir del mismo
  botón. Al elegir una opción del menú, el foco vuelve al botón antes de ejecutarla, así el
  diálogo que abra sale de ese botón.
- **Filo de la casilla y el radio sin marcar (el usuario, 2026-10-01):** se queda en
  `surface-border-strong`, sutil, aunque no llega a 3:1 (WCAG 1.4.11): 1,4:1 en claro y 1,7:1
  en oscuro. Lo eligió viendo en capturas la alternativa (`on-surface` al 50 %: 3,47 y 4,89;
  al 45 % no llega en claro, 2,99). Si algún proyecto necesita cumplir 3:1, es ese cambio.
- Casilla y radio: marcados son `solid` con la marca en `on-solid` (el punto del radio también),
  no `accent`: así se ven en oscuro, donde `solid` casi no se separa de la superficie. En
  formularios se portan como los nativos: lo desactivado no viaja y al reiniciar el formulario
  vuelven a como empezaron. `RadioGroup` usa `null` para «ninguna elegida».
- Progreso en `fill` (negro en claro, blanco roto en oscuro) sobre un surco del mismo color al
  12 %, nunca verde. Lo indeterminado va en bucle a velocidad constante (pedido por el usuario
  el 2026-09-29): el tramo cruza la barra y se encoge y estira en los bordes; el arco gira
  alargándose y acortándose. Con «reducir movimiento» se queda quieto y respira (solo
  opacidad). Un valor que no es un número cuenta como indeterminado.
- El brillo del esqueleto va fijado a la ventana (`background-attachment: fixed`), así una sola
  pasada recorre todas las formas. En Safari de iOS eso no existe: cada forma tendrá su pasada,
  a la misma velocidad.
- Alto contraste (`forced-colors`, 2026-10-01): todos los componentes tienen reglas (al final de
  `src/styles/components.css`). Donde una capa resaltada copia el texto de debajo (pestañas,
  menús, paleta), el sistema pinta una placa detrás del texto que asomaría como un recuadro: en
  menús y paleta el resaltado pasa por encima de las opciones; en las pestañas, su texto va sin
  placa (`forced-color-adjust: none`), porque el resaltado taparía el foco de la elegida.
- `Popover` sigue al menú: un fondo invisible recoge el toque de fuera (sin que atraviese) y la
  página no se desplaza mientras está abierto; no es modal para el foco (Tab puede salir y
  entonces se cierra). En pantallas de menos de 640 px es la hoja de `Dialog`.
- `Drawer` es un componente propio sobre las piezas del diálogo (`src/internal/overlay.ts`), no
  una variante de `Dialog`: no crece desde el botón y su arrastre es horizontal.
- `ReorderList` se arrastra solo por el asa (el usuario lo aprobó así el 2026-09-29, también en
  escritorio). Cada fila anima cualquier cambio de su sitio en la lista partiendo de donde se
  veía (mide su posición tras cada render), así que también se animan los órdenes que llegan de
  fuera y las filas que se deslizan cuando se añade o quita otra.
- El sitio de pruebas se queda como presentación de la librería y referencia de su
  comportamiento «sola», para comparar con su uso dentro de un proyecto (decidido por el
  usuario el 2026-09-29; está en el README, apartado «Desarrollo»).
- Personalizar por proyecto se hace redefiniendo variables `--mochi-*` en el CSS del proyecto
  (en `:root`, en el contenedor de una página o en un componente con `className`). Probado en el
  navegador el 2026-09-28: el cambio solo afecta a lo que queda dentro. Lo que se abre encima
  (ventana, menú, panel, tooltip…) se pinta al final de `<body>`: un cambio en un contenedor
  no le llega (igual que `data-theme`, que va en `<html>`).

- **Quinta revisión (2026-11-17), lo que no se deduce a simple vista del código:**
  - **Botón desaparecido.** Si al cerrar ya no está quien abrió la capa (desmontado, oculto,
    dentro de algo `inert` o saliendo en un `Presence` o un `Swap`), la capa no viaja a su
    hueco: se desvanece donde está con `fadeOut` (la ventana, como una ventana sin botón; menú,
    panel y lista, sin moverse) y el foco pasa al control que le seguía en la página, o al
    anterior si era el último. Sin prop nueva. Vive en `useLostOpener`, `isGone` y `focusNear`
    (`src/internal/overlay.ts`); se mira al cerrar y, sin medir, en cada fotograma del cierre
    (el botón puede irse a mitad, p. ej. al cambiar de página). `Presence`, al salir con el
    foco dentro, hace lo mismo.
  - **Tab en Safari.** La trampa de foco deja hacer al navegador y, si tras un Tab el foco ha
    acabado fuera de la capa, lo devuelve al control siguiente (`keepTabInside`). En Chromium no
    cambia nada. Tomar siempre el control del Tab se descartó: en Chromium dejaría sin
    alcanzar lo que no está en la lista de enfocables (`<summary>`, una zona desplazable).
  - **Capas al mismo nivel.** Paleta, ventana, menú, panel flotante y lateral comparten
    `z-index: 1000`; como cada una se añade a `<body>` al abrirse, la última abierta queda
    encima (antes menú y panel iban a 1050 y tapaban a la ventana que abrían).
  - **Tamaño fijado desde el servidor.** `MorphBox` pone en línea el `width` y el `height`
    que recibe ya en el primer pintado; `.mochi-morph` sin medir se ciñe a su contenido
    (`width: fit-content`). La capa resaltada de las pestañas nace oculta y, hasta que llega
    JavaScript, la elegida se marca en su propia pestaña.
  - **El tooltip no describe si repite el nombre.** Con el mismo texto que el `aria-label`
    del elemento no se añade `aria-describedby`.
  - **Un valor que no es un número no mueve nada.** `useSprings` ignora un destino `NaN` o
    infinito (arreglado antes solo en `Progress`): se queda el último valor válido.
  - **`nearestIndex`** vive en `src/components/chartMath.ts`, sin `"use client"`, como el
    filtro de la paleta: se puede llamar desde un componente de servidor.
  - **Iconos.** Cada uno se crea con una llamada marcada como pura y su dibujo va en una
    función: importar uno ya no arrastra los 26 (un icono, de 1,43 a 0,39 kB comprimido).
    La librería entera pasa de 40,8 a 42,4 kB por los arreglos (esbuild, minificado y
    comprimido, sin React; los 42,4 kB que figuran más arriba, del 2026-09-29, se midieron
    de otra forma y no son comparables).

- **0.4.0 (2026-12-01), lo que no se deduce a simple vista del código:**
  - **A todo el ancho** (`fullWidth` en `MorphBox`): en reposo el ancho lo pone el CSS
    (`width: 100%`, con el ancho del contenido como mínimo en línea), así que sigue al contenedor
    sin animar y se puede estirar desde fuera. Solo mientras encoge o vuelve (un botón cargando)
    escribe el muelle el ancho, con `flex-shrink: 0` para que en una fila flex no ceda ancho a su
    vecina (si cediera, el círculo se aplastaría en óvalo). El ancho libre se mide quitando un
    instante lo que escribe el muelle (`measureFreeWidth`), al montar y cuando cambian la forma o
    su contenedor. Si el texto no cabe, el botón mide al menos su texto, no lo recorta. Con
    `flex: 1` desde fuera también encoge a círculo: mientras manda el muelle escribe además
    `flex-grow: 0` y `flex-basis: auto`, y al volver repone lo que hubiera en línea. Si el
    contenedor cambia mientras carga, el hueco reservado lo sigue.
  - **Ningún botón encoge ya por debajo de su texto en una fila flex** (`flex-shrink: 0` en
    `Button`, `LinkButton`, `Badge` y `ToggleGroup` que no van a todo el ancho). Antes, con su
    contenido en posición absoluta, su mínimo era 0: junto a uno a todo el ancho (o en una fila
    estrecha) se aplastaba y recortaba el texto. Ahora, si no cabe, se sale, como un botón nativo.
  - **`ToggleGroup` marcado va en `fill`**, no en `solid`: en oscuro, `solid` casi no se distingue
    de un botón sin marcar (lo mismo que llevó a invertir el botón principal de las ventanas).
  - **`Badge` usa los nombres de tono de `Button`** (`surface` es lo neutro) y no decide qué estado
    lleva cada tono: `phsport-app` propuso pendiente en neutro, cambios en `danger` y aprobado en
    `accent`, sin ámbar. Es plana (sin sombra) y la `surface` lleva filo para verse sobre blanco.
  - **`TextArea` crece en dos tiempos:** el `<textarea>` toma su alto al momento (lo que se
    escribe no espera) y la caja lo sigue con `snappy` recortando la línea nueva (`overflow:
    clip`: con `hidden`, el navegador desplazaba la caja para enseñar el cursor y la etiqueta
    subía 9 px). El texto empieza bajo la etiqueta subida, dentro de la caja, para que al
    desplazarse no pase por debajo de ella. En el HTML del servidor sale con las líneas de su
    texto (`rows` cuenta los saltos) y, donde existe `field-sizing`, también con las que reparte
    el ancho: no salta al hidratar.
  - **`Avatar`** sin JavaScript enseña la foto si carga y las iniciales debajo si falla; con
    JavaScript, la que ya estaba (caché, o antes de hidratar) no se anima y la que tarda entra
    con un fundido.

- **Tamaño de la ventana para las capas (2026-12-01):** el ancho es el del documento
  (`documentElement.clientWidth`, que en el móvil no se agranda) más una barra de desplazamiento
  clásica medida aparte (0 en el móvil y en macOS por defecto), sin pasar de `innerWidth`; el
  alto, `innerHeight` corregido en la misma proporción. En escritorio da lo mismo que antes,
  también con barra clásica (el bloqueo la quita mientras hay una capa abierta). Escuchar `resize`
  o un ResizeObserver en `<html>` no bastaba: en ese caso no llega ninguno de los dos.
- **El bloqueo de desplazamiento compensa lo que mide (2026-12-01):** el ancho de `<html>` justo
  antes y justo después de quitarle el desplazamiento; la diferencia va a `padding-right`. Ni
  `innerWidth` (agrandado en el móvil) ni el CSS: con `scrollbar-gutter: stable`, Chromium no
  conserva el hueco al bloquear (medido con una barra clásica de 15 px: la página se ensanchaba
  15 px si no se compensaba); si otro navegador lo conserva, la diferencia es 0 y no se duplica.

- **Avisos con textos largos y errores (2026-12-16):**
  - El ancho sale del texto (`max-content` con tope de 440 px, el de `Dialog`) y no de la forma,
    que va cambiando de tamaño: si dependiera de ella, el texto cambiaría de líneas a mitad de la
    transformación.
  - Un error no se pierde, sin montar una cola: tiene 4 s asegurados y lo que llega mientras
    espera. Los errores, todos y en orden; un aviso normal, solo si no llega nada detrás (a la
    vista también cede el sitio al siguiente). Los 4 s cuentan desde que salió, no desde que se
    actualizó: un error que se repite con el mismo `id` no deja esperando a los demás para siempre.
    La lógica está en `src/components/toastQueue.ts`, sin React, con sus pruebas.
  - `toast()` sigue devolviendo un número también con `id`, para no romper a quien ya lo guarda.
  - Con un error, la zona `aria-live` de siempre calla y habla la suya (`role="alert"`): las dos a
    la vez lo dirían dos veces.
  - Pulsar el aviso con una ventana, una hoja, un panel o un menú abiertos no les quita el foco (se
    evita en `mousedown`). Solo en ese caso: en la página, el texto del aviso se puede seleccionar.
  - Si la acción llama a `toast()` con el mismo `id` («Subiendo…»), el aviso se queda con lo nuevo.
- **`BottomNav` (2026-12-01):** es un `<nav>` con una lista de enlaces normales (cada uno, un Tab),
  no un `tablist`: navega entre páginas. Fija por defecto sin ninguna transformación propia (la
  centra un contenedor flex a todo el ancho), porque en iOS un `position: fixed` dentro de algo
  transformado deja de ir pegado a la pantalla (`phsport-app` lo sufrió con su cabecera). Sin
  página actual, el indicador se desvanece en su sitio y al volver a haberla aparece ya en la
  nueva, sin viajar desde la última. El tono de la burbuja es una variable
  (`--mochi-bottomnav-bubble`, que no se declara en el componente para que se pueda redefinir en
  `:root`), para el proyecto que vuelve blanca la píldora. Se miden las filas de la lista (`<li>`,
  de Mochi), no los enlaces: el `Link` del proyecto puede no pasar la ref. Si cambia la geometría
  con el indicador en marcha (aparece una opción y pasa a ser la actual a la vez), se redirige
  sin saltar.
- **El foco al abrir `Dialog` (2026-12-01):** contenido, luego botones de abajo, luego la propia
  ventana; nunca la cabecera (la X o el «…» no son por donde se empieza). Sin cabecera da lo mismo
  que antes.

## Intentos fallidos

- **React 18 junto al 19 como alias de npm** (`react18@npm:react@18.3.1`) para comprobar las
  vistas previas: npm lo rechaza por dependencias (ERESOLVE) sin `--legacy-peer-deps`. Se
  descartó para no dejar el repo con esa rareza; `scripts/check-design-system.mjs` carga React 18
  desde jsDelivr, como Claude Design.
- **`npm install ../mochi` sin `--install-links`** no se llegó a probar: enlazar la carpeta
  arrastra el React del propio Mochi y duplica React en el proyecto. Con `--install-links`
  (copia real) sí está probado.
- **Fundir negro y blanco** deja un gris sucio a mitad de transición. Se sustituyó por una copia
  de la forma en el tono nuevo que crece desde el centro (en MorphBox, en el diálogo, en el menú
  y en el vídeo).
- **Cerrar al bajar el dedo fuera del menú o en el fondo del diálogo** dejaba que el clic de ese
  toque atravesara hasta lo de debajo. **Cerrar con el clic** a secas cerraba el menú contextual
  al levantar el dedo de la pulsación larga. Lo que funciona: cerrar con el clic solo si el toque
  empezó fuera con la capa ya abierta.
- **Progreso indeterminado a saltos** (el tramo avanzaba por posiciones fijas con sus bordes en
  `lead` y `trail`, como el indicador de pestañas, y el arco igual): en el iPhone del usuario
  se veía a trompicones. Se cambió a un bucle continuo.
- **Pegar el bundle en las vistas previas con un reemplazo de texto**: el minificado puede
  contener `$&`, que `String.replace` interpreta, y rompía todas las vistas previas. El
  comprobador lo inserta ahora con una función.

## Verificación realizada

El 2026-12-16, la 0.6.0 (avisos):
- `npm run typecheck`, sin errores; `npm test` 120/120; `npm run design-system` 58/58;
  `npm run test:e2e` 470/470 en Chromium, 470/470 en Chromium con React 18.3.1 y 456/456 en WebKit.
- `npm test` con React 18.3.1: 117/120. Las tres que fallan prueban cosas que solo hay en React 19
  (la limpieza de una ref y los elementos sin resolver de un componente de servidor) y fallan igual
  en la 0.5.0.
- Las pruebas nuevas (bloque «avisos (0.6.0)» de `test/e2e.mjs` y `test/unit/toast.test.mjs`) se
  pasaron antes contra la 0.5.0, en rojo, y después quitando a mano cada protección (el foco sobre
  una ventana, la zona que calla, la acción que actualiza su aviso, los 4 s de un error repetido):
  cada una la nota alguna prueba.
- Cuatro avisos de una línea (con y sin icono, con y sin acción), en claro y en oscuro: la captura
  es idéntica a la de la 0.5.0.
- Sin comprobar: un lector de pantalla de verdad (sí lo que dice el árbol de accesibilidad de
  Chromium), un iPhone y el aviso de abajo con el teclado de iOS abierto (`Toaster` no sigue a la
  ventana visual, como sí hace `Dialog`: por el código, quedaría detrás). Sin revisión
  independiente.

El 2026-12-15, la 0.5.0 entera, antes de subirla (todo lo de diciembre junto, con las esquinas
anidadas y `offset` en `Tooltip`):
- `npm test`, `npm run typecheck` y `npm run design-system`, sin fallos; `npm run test:e2e`
  379/379 en Chromium, y 379/379 en Chromium con React 18.3.1.
- En WebKit, la primera pasada dio 364/367: las dos de velocidad constante del progreso (ya
  fallaron una vez por lo mismo el 2026-12-01) y «abrir una sección de los ajustes no recorta la
  tarjeta». El equipo iba cargado: 24 fotogramas en 0,7 s, la mitad de lo normal. Repetidas
  aparte, 12 veces cada una, en esta versión y en la 0.4.0: ningún fallo, a 45 fotogramas.
  Repetida la batería entera sin nada más en marcha: 367/367.

El 2026-12-01, la 0.5.0 (antes de guardarla; incluye el arreglo del ancho de pantalla de abajo):
- `npm run typecheck` sin errores; `npm test` 105/105; `npm run design-system` 58/58 (ficha nueva
  de `BottomNav`); `npm run test:e2e` 377/377 en Chromium y 365/365 en WebKit; la batería entera
  con React 18.3.1, 377/377 en Chromium.
- Revisión independiente con contexto limpio de lo nuevo: nada en `Dialog` ni en el arreglo del
  ancho; seis fallos con caso en `BottomNav` (con un `Link` que no pasa la ref la actual quedaba sin
  marca; en alto contraste la burbuja no usaba los colores del sistema; su tono no se podía
  redefinir en `:root`; con la burbuja, la actual cambiaba de aspecto al hidratar; al pulsar la
  actual se veía doble; el indicador saltaba si a la vez cambiaban la actual y la geometría).
  Corregidos, cada uno con su prueba, y los scripts del revisor repetidos: ya dan lo esperado. Las nuevas, en el bloque «0.5.0» de `test/e2e.mjs`: la
  actual con `aria-current` y el indicador encima, el contador leído una vez, el indicador que
  viaja estirándose, sin actual se desvanece y al volver aparece en su sitio, sin JavaScript la
  actual marcada, la burbuja en oscuro, la cabecera de la ventana (foco en la ventana, el «…»
  con su menú, Esc solo cierra el menú, la X cierra y devuelve el foco), la X en la hoja, la
  navegación fija en el móvil (con y sin zona segura), alto contraste y modo desarrollo.
- Una prueba antigua cambió de camino, no de lo que comprueba: el tooltip con foco de teclado se
  alcanzaba yendo y volviendo por la columna lateral del sitio, que con el grupo nuevo
  «Navegación» se desplaza, y el globo se cierra si algo se desplaza; ahora el Tab se da dentro
  del ejemplo.
- En pasadas intermedias salieron tres fallos que no se repitieron (dos «el elemento no se está
  quieto» al pulsar, en WebKit y con React 18.3, y el panel flotante cuyo botón desaparece):
  medidos aparte, sin movimiento continuo; en la pasada final, todo en verde.
- Simulador de iOS (iPhone 17, iOS 27, Safari): `#/_cases/bottom-nav-fixed`, la píldora fija
  abajo sobre la barra de Safari, se queda pegada al recogerse la barra al desplazar y el
  indicador viaja al tocar. Capturas a ojo de la píldora (indicador y burbuja) y de la cabecera
  de la ventana, en claro y oscuro, a 1280 y 390 px.

El 2026-12-01, el arreglo del ancho de pantalla en el móvil (para la 0.4.1, antes de guardarlo):
- Reproducido en Chromium con pantalla de móvil (390 × 844) y la página más ancha que la
  pantalla (caso oculto `#/_cases/viewport-late`): con el código de antes, `innerWidth` 466, la
  hoja de 450 px (hasta x = 458) y 76 px de margen añadidos a la página; con el arreglo, la hoja
  de 374 px (de 8 a 382), su borde de abajo a 836 y sin margen. Es la comprobación nueva del
  bloque «0.4.1» de `test/e2e.mjs` (solo Chromium: WebKit no emula móvil). Dos más, con una
  barra clásica de 15 px forzada en Chromium, con y sin `scrollbar-gutter: stable`: la página no
  cambia de ancho al abrir la ventana y la ventana queda centrada (con una primera versión que
  no compensaba si había `stable`, la página se ensanchaba 15 px).
- `npm run typecheck` sin errores, `npm test` 103/103, `npm run design-system` 56/56;
  `npm run test:e2e` 359/359 en Chromium; con React 18.3, 359/359 en Chromium; en WebKit,
  349/349 (antes del cambio del bloqueo, una pasada dio 347/349: las dos de velocidad constante
  del progreso indeterminado, que no usa el tamaño de pantalla; repetida, pasaron).

El 2026-12-01, la 0.4.0 (antes de guardarla):
- `npm run typecheck` sin errores; `npm test` 103/103 (once nuevas: lo que sale del servidor de
  `fullWidth`, `TextArea`, `ToggleGroup`, `Badge` y `Avatar`); `npm run design-system` 56/56
  (las cuatro fichas nuevas, en claro y oscuro, con React 18.3).
- `npm run test:e2e` 356/356 en Chromium y 349/349 en WebKit (35 y 34 nuevas en el bloque «0.4.0»
  del final de `test/e2e.mjs`; la de colores forzados solo en Chromium). Casos ocultos nuevos:
  `#/_cases/new-forms` y `full-narrow`.
- La batería entera con React 18.3.1 (la de `phsport-app`): 356/356 en Chromium, con el sitio
  compilado fuera del repo con alias de Vite a una copia de React 18.3.1 y una copia de
  `test/e2e.mjs` que sirve esa compilación (y la de modo desarrollo).
- Revisión independiente con contexto limpio: seis fallos con caso (un botón normal junto a uno a
  todo el ancho se aplastaba; con `flex: 1` no encogía a círculo; el hueco no seguía al
  contenedor mientras cargaba; quitar `fullWidth` a mitad dejaba un estilo; la etiqueta del
  campo de varias líneas saltaba 9 px al añadir una línea; el campo saltaba al hidratar con texto
  largo). Corregidos, cada uno con su prueba, y los scripts del revisor repetidos: ya dan lo
  esperado.
- Simulador de iOS (iPhone 17, iOS 27, Safari): la hoja de revisión (aviso sin motivo, marcar,
  enviar), los botones que se marcan en claro y oscuro y los avatares (la foto que falla deja las
  iniciales, sin icono roto). No se pudo escribir en el campo de varias líneas desde el simulador
  (la herramienta no teclea en él): su crecimiento al escribir está probado en WebKit de
  escritorio, no en iOS.
- Capturas revisadas a ojo de las cuatro páginas nuevas y del botón a todo el ancho, en claro y
  oscuro, a 1280 y 390 px.

El 2026-11-30, antes de subir la 0.3.2 (los mismos archivos que el 2026-11-17 más el cambio de
versión): `npm run typecheck` sin errores, `npm test` 92/92, `npm run design-system` 48/48,
`npm run test:e2e` 321/321 en Chromium y 315/315 en WebKit.

El 2026-11-17, tras los arreglos de la quinta revisión (subidos en la 0.3.2 el 2026-11-30):
- `npm run typecheck`: sin errores. `npm test`: 92/92 (diez nuevas: el botón que llega sin
  resolver desde un componente de servidor, tamaños fijados en el HTML del servidor, pestañas
  con la primera desactivada y su `aria-controls`, la etiqueta del selector, interruptor
  desactivado, tiempos sin número, gráfica sin datos, `nearestIndex` sin «use client», iconos
  puros). `npm run design-system`: 48/48 vistas previas con React 18.3.
- `npm run test:e2e`: 321/321 en Chromium; `E2E_BROWSER=webkit npm run test:e2e`: 315/315.
  Son 56 comprobaciones nuevas (55 en WebKit: la de colores forzados solo va en Chromium), en
  el bloque «quinta revisión» del final de `test/e2e.mjs`. Una antigua cambió de expectativa:
  el tooltip ya no añade `aria-describedby` cuando repite el nombre del botón.
- Las nuevas, pasadas sobre el código anterior (copia aparte de 60cf4a5): fallan 51, cada una
  con el síntoma de su hallazgo (la ventana acaba en el hueco del botón a opacidad 1, «Xsecret»,
  el aviso sigue a los 5 s, `locked=on` en el formulario, 62 fotogramas pedidos en reposo, el
  reproductor pasando de 232 a 200 px al cargar…). Las otras cinco: tres son el Tab a secas de
  Safari, que solo falla en WebKit (medido antes con el script del revisor: el foco iba a
  `BODY` y a la página de detrás; ahora pasan en la batería de WebKit), y dos son
  comprobaciones de control (lo que ya iba bien y tiene que seguir yendo).
- Botón desaparecido, medido fotograma a fotograma antes y después en Chromium y WebKit
  (ventana, menú, panel flotante, selector y los dos flujos de Studio): antes, la forma
  acababa en el rectángulo del botón a opacidad 1 y el foco en `<body>`; ahora se queda en su
  sitio, baja a opacidad 0 en unos 200 ms y el foco pasa al control siguiente.
- Next.js 16.4.6 en desarrollo (proyecto fuera del repo): con la 0.3.1, las páginas con un
  `Tooltip` o un `Popover` escritos en un componente de servidor dan «This page couldn’t
  load»; con la compilación de ahora, 0 errores y el tooltip y el panel se abren, en
  Chromium y WebKit. `LinkButton as={Link}` desde servidor rompe `next build` y reexportado
  desde un archivo de cliente compila.
- Astro 7.4.12 (con Node 24; fuera del repo) con la compilación de ahora: 26/26 interacciones
  como isla, consola limpia, y el desplazamiento de maquetación al hidratar baja de 0,0024 a
  0 (ya no saltan el botón «cargando» ni el selector `sm`). `Menu`, `Popover` y `Tooltip`
  escritos directamente en un `.astro` siguen sin responder y `Accordion` sale vacío: es lo
  que ahora dice el README.
- Instalación local: tras `--install-links`, otro `npm install` deja un enlace y falla
  («Cannot read properties of null (reading 'useRef')»); con `install-links=true` en
  `.npmrc` se queda la copia y renderiza.
- Peso (esbuild, minificado y comprimido, sin React): un icono, de 1,43 a 0,39 kB; `Accordion`,
  de 4,61 a 3,48; `Toaster`, de 5,55 a 4,75; `TextField`, de 6,62 a 5,97; `Select`, de 10,19 a
  9,79; `Button`, de 4,08 a 4,17; la librería entera, de 40,84 a 42,42.
- Sitio de pruebas: barrido de las 29 rutas en claro y oscuro a 1280, 390 y 320 px, antes y
  después (174 capturas cada vez): después, ningún desborde ni error de consola. Capturas
  revisadas a ojo, y en el navegador integrado: ventana, panel flotante, hoja en móvil,
  pestañas, campos, «Colores» y Studio, en claro y oscuro.
- Sin repetir aquí (queda la medida del revisor): el peso con webpack en Next.js 14 (41,6 kB
  frente a 4,9 con `optimizePackageImports`) y el salto al hidratar en Next.js. Firefox no
  arrancó. La pulsación larga del menú contextual sobre una capa hija no tiene prueba propia
  (sí el clic derecho, que pasa por la misma comprobación).

El 2026-10-01, tras la pulsación con CSS (0.3.1): `npm run test:e2e` 265/265 en Chromium y
260/260 en WebKit (nueva: el HTML del servidor, sin JavaScript, se hunde a 0,965 al pulsarlo y
vuelve); `npm test` 82/82; `npm run design-system` 48/48. Además, el HTML de `renderToString`
abierto con JavaScript desactivado, en Chromium y WebKit: pulsado 0,965, suelto 1.

El 2026-10-01, tras LinkButton: `npm test` 82/82 (dos nuevas: LinkButton en el servidor, también
con `as`); `npm run test:e2e` 264/264 en Chromium y 259/259 en WebKit (tres nuevas: es un enlace,
sin JavaScript mide lo mismo que el botón vivo, Espacio no lo hunde y Enter lo sigue);
`npm run design-system` 48/48. El HTML del servidor de tres LinkButton y un Button, abierto sin JavaScript en
Chromium y WebKit, mide lo mismo que en la página viva (56, 44 y 36 px de alto). Comprobado a
mano en los dos motores: es un `<a>` con su `href`, Espacio no lo hunde y Enter lo sigue.

El 2026-10-01, tras el resto de la pasada final (WebKit, botón hundido, alto contraste):
- `npm run typecheck`: sin errores. `npm test`: 80/80. `npm run design-system`: 48/48.
- `npm run test:e2e`: 261/261 en Chromium; `E2E_BROWSER=webkit npm run test:e2e`: 256/256 (las
  5 de colores forzados y zonas seguras solo van en Chromium). Nuevas: el botón deja de estar
  hundido (también comprobado a mano en WebKit) y, con colores forzados, interruptor encendido,
  pestaña elegida, borde de los botones y disco del reproductor con los colores del sistema.
- Alto contraste revisado a ojo en capturas (emulado en Chromium): portada, control
  segmentado, slider, menú (con la opción destructiva resaltada), selector (con la marca de
  la elegida), paleta, ventana con campo enfocado, reproductor cerrado y abierto, y gráfica con
  su tooltip. Sin comprobar en un Windows real.
- Antes de cambiar las pruebas por tiempos, cada una se repitió aparte seis veces en WebKit
  midiendo dentro de la página: el orden desde fuera anima (22–23 posiciones) y el acordeón
  de Studio no recorta (0 fotogramas).

El 2026-10-01, tras los arreglos de la cuarta revisión:
- `npm run typecheck`: sin errores. `npm test`: 80/80. `npm run design-system`: 48/48 vistas
  previas con React 18.3.
- `npm run test:e2e`: 259/259 en Chromium. Quince son nuevas: una o dos por cada arreglo del 1
  al 10, y dos del arrastre (deprisa, parado y soltado vuelve; lanzado se cierra). Pasadas también sobre el código anterior (d5dc40b, en una
  copia aparte), antes del arreglo del arrastre: fallan las trece de entonces, cada una con el síntoma de los revisores (p. ej. 4,47:1,
  recorte de 43 px, la página de 192 a 624 sola), y las otras 244 pasan.
- Los casos de los revisores, repetidos tras los arreglos: con React 18.2 y 19, en Chromium y
  WebKit, el desplazamiento al cerrar (ventana y menú) se queda donde lo deja la app, la fila
  nueva a mitad de un arrastre con teclado ya no deja la animación en marcha y la fila quitada
  a mitad de un arrastre la para; en Studio, «Upload stem» no recorta (0 de 61 fotogramas) y el
  panel lateral sigue al dedo con una pista sonando; con «reducir movimiento», 2 posiciones en
  vez de 25–36; con colores forzados, contorno de foco; contraste de las 5 ventanas en claro y
  oscuro, sin nada por debajo; zonas seguras emuladas: título a 71 y 69 px (mínimo 47), X a
  781 (máximo 797) y a 69 px de arriba.
- Sin comprobar en un iPhone real: que el desplazamiento del teclado se siga deshaciendo (la
  regla nueva se ha probado simulando el teclado) y las zonas seguras.

El 2026-09-29, tras el último cambio de código:
- `npm run typecheck`: sin errores.
- `npm test`: 80/80 (además de lo anterior: renderizado en servidor de casilla, radio,
  progreso, esqueleto, paneles y lista, con sus roles, estados y valores de formulario).
- `npm run test:e2e`: 243/243 en Chromium. Cuatro, del último grupo: el panel de filtros
  aterriza en «Filters · 2», el botón principal de una ventana va invertido en oscuro, y a 820
  px la portada y Studio tienen columna lateral, sin menú y sin salirse. Además, grabados
  fotograma a fotograma el cierre de «Filters» y el del selector de orden, y medido que el
  sitio no se sale por la derecha a 390, 768, 820, 900, 1000, 1180, 1280, 1440 y 1920 px en
  Chromium y WebKit (luego también «Colores» a 390 en WebKit, arreglado después; con su
  prueba, 244/244). Dos, de los ajustes del sitio: el color de las barras
  del navegador sigue al tema, y en móvil, con la página corta, la fila de la cabecera mide lo
  que la cabecera. Tres, del grupo anterior: el texto de «Filters · 2» es
  blanco sobre negro, en táctil la cabecera del acordeón no se queda resaltada y la paleta en
  táctil no enseña teclas ni corrige. Comprobado además en el simulador del iPhone (la paleta y
  el buscador sin teclas, y el teclado de iOS en minúsculas). Cuatro, de hoja y teclado (con el teclado simulado
  cambiando la parte visible de la pantalla): el título va a la misma distancia del borde de la
  hoja en cada fotograma, título y botones quedan dentro con lo de en medio desplazable, al
  cerrar baja hasta salir por abajo, y la página vuelve a su sitio. Comprobado además en el
  simulador de iOS (iPhone 17, grabado a 60 fotogramas por segundo): sube entera con el
  teclado, sin salto, y al cerrar baja entera; la página queda donde estaba. Y grabado en
  escritorio: la ventana sigue creciendo desde el botón igual que antes. Cuatro, del selector de tema: abajo de la columna
  lateral y fuera de la barra en escritorio; en móvil, en «Lista», sin tira de enlaces, el menú
  abre el panel con los componentes y el tema abajo, y elegir uno lo abre y cierra el panel (la
  prueba del menú táctil pulsa ahora el logo, porque la tira ya no está). Capturas de la
  estructura nueva en Chromium y WebKit, escritorio y móvil, claro y oscuro. Tres, de los
  arreglos de movimiento:
  «New project» crece con los bordes desenfocados y llega nítido, abrir una sección de los
  ajustes no recorta la tarjeta y cambiar de página funde una en otra. Además se grabaron
  fotograma a fotograma (reloj falso de Playwright, una captura cada 1/60 s) la apertura y el
  cierre del acordeón y de la ventana, el cambio de pestaña y el de página: sin recortes y sin
  aro nítido en Chromium; en WebKit (el motor de Safari, instalado para Playwright el
  2026-09-29), el acordeón y el cambio de página igual, y la ventana entra con un fundido (ver
  «Decisiones tomadas»). De Studio: el selector de modo, el esqueleto al
  cargar, buscar, filtrar, renombrar, borrar y deshacer, crear desde ⌘K, abrir un proyecto,
  reproducir, reordenar pistas, subir con progreso, compartir, editar en el panel lateral, la
  validación de los ajustes, la ayuda, volver a «Lista», la navegación en móvil sin desplazamiento
  horizontal y una pasada en modo desarrollo. Antes de Studio (196/196): De los paneles y la lista: el botón que se
  transforma en el panel flotante, el foco que entra, Tab que sale y lo cierra, Esc, el toque
  fuera sin atravesar, «Apply», la hoja en móvil; el panel lateral que entra desde su borde,
  foco retenido, arrastre que vuelve o cierra, fondo, X y Esc, y su ancho en móvil; la fila
  que sigue al puntero, las demás que le hacen hueco, el estirón al pasarse, el teclado con sus
  avisos, Esc, el orden que llega de fuera animado y la pasada en modo desarrollo. De casilla,
  radio, progreso y esqueleto: el negro que crece desde el centro, el check dibujado y transformado en raya, etiqueta pulsable, Espacio sí y Enter no,
  un solo Tab y flechas en el grupo, errores y foco al enviar, valores del formulario (también
  desactivados, `fieldset` desactivado, valor `""` y reinicio), la barra indeterminada que
  cruza a velocidad constante y se encoge y estira en los bordes, el anillo que gira a ritmo
  constante, el valor que avanza sin saltos, el anillo que acaba en check, `NaN`,
  `max` 0, la cifra que cuenta desde 0 y por enteros, el esqueleto que se funde y adapta la
  altura, lo que sale al volver a cargar, «reducir movimiento», alto contraste y la pasada en
  modo desarrollo. Sin errores de consola.
- `npm run design-system`: 48/48 vistas previas sin errores con React 18.3 (desde jsDelivr),
  marcando una casilla y eligiendo un radio; las de progreso, esqueleto y lista cambian solas en
  bucle, y las de los paneles se abren solas. Es lo único que ha probado React 18 en los
  paneles y la lista.
- Los casos de los dos revisores de casilla, radio, progreso y esqueleto, repetidos tras los
  arreglos con React 18.2, con y sin
  StrictMode, en la aplicación de pruebas fuera del repositorio (`/tmp/claude-501/mochi-repro`,
  temporal): todos dan ya el resultado esperado; marcar 300 casillas, 0 recálculos de la página.
- Capturas revisadas a ojo en claro y oscuro, en escritorio y con colores forzados; los paneles
  también a 390 px y la lista a mitad de arrastre.
- El punto blanco que el usuario vio en el anillo de progreso en su iPhone (el extremo del
  check sin dibujar, que Safari pinta y Chromium no) se arregló ocultando el trazo mientras no se
  dibuja, también en la casilla. Comprobado en Chromium que queda oculto; en Safari, pendiente de
  que lo vea el usuario.

Sin comprobar: Safari de escritorio real (sí WebKit con Playwright y Safari del simulador de
iOS; el arreglo del Tab a secas se ha probado solo en ese WebKit) y el brillo del esqueleto en iOS, Firefox, pantallas táctiles reales,
lectores de pantalla reales, alto contraste real de Windows (solo emulado en Chromium), la
página del sistema de diseño vista dentro de claude.ai, el coste en la tarjeta gráfica
(desenfoques y sombras) y un iPhone real con los arreglos de la quinta revisión.

## Bloqueos

Esperan decisión del usuario:
- **Mochi sin React para webs estáticas.** Propuesta de la sesión de `ph-sport-web`: exponer
  los estilos y estados de los componentes interactivos como clases, para moverlos con
  JavaScript propio sin cargar React. Hoy esa web rehace a mano esas piezas con las curvas de
  Mochi (dos sitios donde mantener lo mismo): `src/scripts/ph-motion.ts` (~400 líneas:
  acordeón, control segmentado, selector que crece desde el botón, raíl arrastrable con
  estirón y muelle, tooltip que viaja, botón de copiar con check) y `src/styles/ph-ui.css`.
- **Huecos de tema que encontró `ph-sport-web` (2026-10-01)**, compensados allí en
  `src/styles/mochi-phsport.css` (bloque provisional) y en su `docs/hallazgos-abiertos.md`:
  1. El radio del botón está fijo en píldora (`border-radius: 9999px` en `.mochi-morph` y
     `.mochi-button`, y el muelle de MorphBox lo pone en línea como media altura); la marca
     pide rectángulo redondeado. Propuesta: `--mochi-radius-button` (por defecto, píldora). Ojo:
     con JavaScript el radio lo pinta el muelle, así que el valor tiene que leerlo MorphBox.
  2. `accent` usa `--mochi-shadow-surface`, que sobre fondo oscuro no se ve. Propuesta:
     `--mochi-shadow-accent` (y la web pide además elevación al pasar el ratón, que hoy no está
     en el idioma de Mochi).
  3. Peso 520 en `--mochi-text-label` y en el botón `lg`: con una fuente de pesos fijos (Söhne:
     400, 600, 700) se pinta 600. Propuesta: el peso como valor propio (`--mochi-weight-label`).
- **De la quinta revisión (2026-11-17)**, con caso medido pero cuyo arreglo cambia el aspecto,
  la interfaz pública o `package.json`:
  1. `SegmentedControl` y `Tabs` sin `fullWidth`: una etiqueta mucho más larga que las demás se
     monta sobre las vecinas (celdas de 98 px, texto de 172). Opciones: todas del ancho de la
     más larga, o cada una al menos del ancho de su texto. Las dos cambian algo los anchos de
     hoy.
  2. Tema oscuro: el anillo de foco de la pestaña elegida queda sobre el indicador blanco a
     1,84:1 (mínimo 3:1), y el del enlace de la página actual del sitio a 1,65:1.
  3. Áreas de toque por debajo de 40 px: casilla 22 de alto, radio `sm` 18, interruptor 32 y
     24, pestañas 36 y 30, botón `sm` 36, asa de la lista 32, barra del reproductor 24, acción
     del aviso 36; y en la 0.4.0, `ToggleGroup` 36 y 32 (los mismos altos que el botón `sm`). Ampliarlas sin que se vea pide más separación entre filas.
  4. La tipografía va en px: no sigue el tamaño de letra por defecto del navegador (el zoom de
     página sí funciona). Pasar a `rem` exige soltar los altos fijos.
  5. Sitio, en claro: la etiqueta «nuevo» a 2,81:1 y el texto de error sobre las tarjetas de
     ejemplo a 4,27:1 (mínimo 4,5:1).
  6. Un proyecto CommonJS: TypeScript lo acepta y Node falla (`exports` solo tiene la condición
     `import`). Cambiarla por `default` lo arregla; es un cambio en `package.json`.
  7. `ChartCard` renderizado en el servidor enseña «0» y la gráfica vacía hasta que llega
     JavaScript. Pintar la cifra final cambia la animación de la cuenta.
  8. Un campo con error, al enfocarlo, casi no cambia (el filo rojo pasa de 1,5 a 2 px).
- Publicar el sistema de diseño con las diez fichas nuevas (seis de antes y las cuatro de la 0.4.0:
  `TextArea`, `ToggleGroup`, `Badge` y `Avatar`; está generado en
  `design-system/project/`, sin publicar). Hay un icono nuevo, `GripIcon`: al publicar hay que
  subirlo y apuntar su id en `design-system-src/uploads.json`.

## Próximos pasos

0. Decidir los ocho puntos de la quinta revisión que esperan al usuario (ver «Bloqueos»). Sus
   41 arreglos ya están subidos en la 0.3.2.
1. Que el usuario pruebe en su iPhone el panel lateral (arrastre), la lista (asa en táctil),
   Studio con el menú nuevo y el punto del check del anillo (ya arreglado), y en Safari los
   arreglos de movimiento.
2. Resto de la pasada final, a la espera del usuario (ver «Bloqueos»): publicar el sistema de
   diseño (con `GripIcon`; ahora la ficha de Button incluye LinkButton).
3. Usar Mochi en `ph-sport-web` (Astro, sin React) en una sesión abierta en esa carpeta: rama
   aparte, repaso de las animaciones (el movimiento solo responde al usuario), tema de marca con
   las variables `--mochi-*` y la portada primero con `LinkButton`, midiendo el peso. Lo que
   falte en Mochi se apunta y se hace aquí.
4. Integrar Mochi en `phsport-app` desde una sesión en esa carpeta (en marcha). Lo que pidió para
   su pantalla de revisión de diseños está en la 0.4.0 y la navegación inferior, la cabecera de
   `Dialog`, el ancho de pantalla y la distancia de `Tooltip`, en la 0.5.0; los avisos, en la
   0.6.0 (falta publicarla con su etiqueta). Al instalar la 0.5.0, la app
   quita sus dos rodeos del ancho. Ojo: los botones y las pestañas que vivan dentro de `Dialog`,
   `Drawer`, `Popover` o `ChartCard` dejan de ser píldoras solos; las tarjetas propias de la app
   tienen que fijar `--mochi-nested-radius`.
5. Al cerrar la tarea: retirar este traspaso y mover lo permanente (la receta, la política de
   Radix) a documentación estable.

## Cosas que conviene saber

- `reel/` es el prototipo del vídeo (animación de 14 s). Sus dependencias no viajaron; se
  reinstalan con `npm install` dentro de `reel/` y un entorno de Python con numpy. La excepción
  del revisor de diseño para su lienzo gris cálido no se copió (ya había una configuración en el
  repo); si avisa sobre `reel/index.html`, es el lienzo que pidió el usuario.
- Los iconos del sistema de diseño están subidos como archivos del propio sistema; sus ids están
  en `design-system-src/uploads.json`. Si cambian los iconos, hay que volver a subirlos.
- En los componentes, no apuntes en una ref durante el render nada que decida una animación
  (si anima o salta, desde dónde): en modo desarrollo React renderiza dos veces y la segunda ve
  el cambio como ya hecho. Se apunta en un efecto, cuando ya se ha pintado. Así se arreglaron
  SegmentedControl (saltaba sin estirarse) y MorphBox (crecía desde 0 al cargar).
- Las pruebas solo usan React 19. La comprobación del sistema de diseño usa React 18 (desde
  jsDelivr) y hace un poco de interacción (abre una sección, cambia de pestaña, marca una
  casilla y elige un radio): es lo único que prueba React 18 de forma repetible. Para más, las
  revisiones montan una aplicación de pruebas fuera del repo que importa `src/` con React 18.2 o
  18.3 por alias de Vite (`/tmp/claude-501/mochi-repro`, temporal: puede no existir).
- En la batería, casi todo navega con `TAB` (Opción+Tab en WebKit). Las comprobaciones «con
  Tab a secas» usan Tab sin más a propósito: en WebKit es lo que hace Safari por defecto
  (saltarse los botones) y así se ve que el foco no sale de una capa.
- Con `npm run dev` abierto mientras se editan archivos, la consola del navegador enseñó a
  veces «createRoot() on a container that has already been passed…» y errores de
  `removeChild` (2026-11-17). Se van al recargar la página y no salen en las baterías, que
  comprueban la consola en la versión compilada y en modo desarrollo. Causa sin determinar:
  regenerar los valores (`npm run tokens`) no lo provoca (recarga la página entera).
- Los casos límite que usan las pruebas están en páginas ocultas del sitio
  (`playground/cases.tsx`, `#/_cases/<nombre>`); no salen en el menú.
- Al publicar el sistema de diseño puede aparecer una versión más nueva que la local: suele ser
  el tipo «Design System» actualizando sus propios archivos (`SKILL.md`, `artifact-type/`).
  Antes de publicar hay que comparar los archivos de `project/`.
