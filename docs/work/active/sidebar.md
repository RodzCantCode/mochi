# Sidebar (barra lateral de navegación)

> **Actualizado:** 2026-10-20. Diseño acordado con el usuario en conversación (con bocetos);
> falta su visto bueno a este documento, después el plan de construcción y la construcción. No
> hay código todavía.

## Objetivo

Un componente `Sidebar`: la barra lateral de navegación de una app de escritorio. Forma parte de
la página (convive con el contenido, nunca lo bloquea), al contrario que `Drawer`, que es una
interrupción (oscurece el fondo, atrapa el foco y espera a que se cierre). Pensada para proyectos
grandes (secciones, subopciones, contadores), aunque el primer uso real es un sitio sencillo de
3 o 4 secciones con el estilo Flotante, alternando entre desplegada y plegada.

Hecho = lo mismo que el resto de componentes (ver [siguientes-componentes.md](siguientes-componentes.md#objetivo)):
en la librería, con su página en el sitio de pruebas, pruebas unitarias y de interacción en verde
(Chromium y WebKit) y su ficha en el sistema de diseño. Además, una fila en la tabla de
componentes del [README](../../../README.md).

## Qué decide quien usa Mochi: tres ajustes

La única personalización es elegir entre estos tipos; nada de anchos, colores o radios a medida
(los colores ya se ajustan por proyecto con las variables `--mochi-*`, como en todo Mochi).

### 1. Estilo (lo elige quien monta la app)

- **Flotante**: la barra es una tarjeta (`surface`, esquinas redondeadas, `shadow-surface`)
  separada de los bordes de la pantalla; el contenido va sobre el lienzo.
- **Completa**: ocupa todo el alto del borde, pegada a él, fondo `surface` y una línea fina
  (`surface-border`) que la separa del contenido.
- **Integrada**: la barra va directamente sobre el lienzo, sin caja; lo que flota es el
  contenido, dentro de una tarjeta (`surface`, esquinas redondeadas) con un margen alrededor.

### 2. Estado (normalmente lo cambia quien usa la app)

- **Desplegada**: iconos y nombres.
- **Plegada**: solo iconos. Todo lo que es texto se desvanece y el ancho se encoge con un muelle.
- **Oculta**: la barra sale de la página y el contenido ocupa todo el ancho. Asoma al acercar el
  cursor al borde (y al llegar con el teclado, ver más abajo) y se vuelve a esconder al alejarse.
  Mientras está oculta, una marca discreta en el borde indica que ahí hay algo; desaparece
  mientras la barra asoma. Al asomar se pone **encima** del contenido, no lo empuja.

El sitio del primer uso no usará «Oculta», pero el componente la trae.

### 3. Cómo asoma (solo cuenta en «Oculta»)

- **Fiel a su estilo** (por defecto):
  - Flotante: la misma tarjeta flotante, con `shadow-overlay`.
  - Completa: pegada al borde de arriba abajo, fondo `surface`, sin esquinas, con una sombra
    hacia la derecha.
  - Integrada: una franja del color del lienzo, pegada al borde y sin caja, que tapa parte de la
    tarjeta del contenido con una sombra suave hacia la derecha. En tema oscuro esa sombra se
    distingue menos: revisarlo a ojo.
- **Como tarjeta** (alternativa): los tres estilos asoman como la tarjeta flotante.

En la Flotante las dos opciones se ven igual.

## Qué pone el proyecto dentro

Mochi fija el aspecto y el movimiento; el contenido lo pone siempre el proyecto, como en `Menu`.

1. **Zona de arriba (libre)**: logo y nombre, el botón de plegar y, si se quiere, un buscador.
   Aquí van también las **notificaciones**, separadas de la navegación del proyecto (como el
   Inbox de Linear): o una opción con contador que lleva a su página, o un botón que abre un
   panel flotante (`Popover`). Por eso la zona de arriba admite contenido libre **y** opciones
   con el mismo aspecto que las de la navegación.
2. **Secciones** con título opcional («Espacio de trabajo», «Análisis»…). Plegada, el título se
   convierte en una línea fina.
3. **Opciones**: nombre, icono y destino; opcionalmente un contador (número) o la marca «Nuevo».
   Plegada, el contador o la marca se queda en un punto sobre el icono. La opción activa lleva el
   relleno de acento (`accent`, texto `on-accent`).
4. **Subopciones**, un solo nivel (opción → subopciones; nada más profundo). Desplegada, se abren
   y cierran debajo de su opción con un muelle y una línea guía vertical a la izquierda; la
   subopción activa se marca con texto fuerte y un trazo sobre la línea guía. Plegada, al
   **pulsar** el icono de la opción sale un menú flotante a su lado con el título y las
   subopciones (al pulsar, no al pasar el cursor, para que no salte sin querer al recorrer la
   barra).
5. **Zona de abajo (libre)**: ayuda, ajustes, la cuenta del usuario… Siempre visible; si la lista
   de en medio no cabe, se desplaza solo la lista.

Plegada, al pasar el cursor (o llegar con el teclado) por un icono aparece su nombre en un globo
(`Tooltip`).

**Botón de plegar**: en la zona de arriba. Desplegada, a la derecha del nombre; plegada, queda
escondido bajo el logo y aparece al pasar el cursor por él.

**Enlaces**: cada opción es un enlace de verdad (`href`), y como en `LinkButton` se puede pasar el
enlace del framework (`as`, p. ej. `Link` de Next.js). Mochi no conoce el router: qué opción
está activa lo dice el proyecto.

**Las opciones se definen una sola vez, como datos** (una lista, igual que los `items` de
`Menu`), no como piezas sueltas: la misma lista tiene que poder pintarse después como píldora
inferior o panel lateral en móvil (ver «Móvil»). La zona de arriba y la de abajo sí son contenido
libre.

## Móvil

La sidebar es para escritorio. En pantallas estrechas:

- **Ahora (este trabajo)**: la barra no se pinta y su contenido (la misma lista y las dos zonas)
  se ofrece en el `Drawer` existente, que se abre con un botón. El proyecto puede desactivar esto
  si ya tiene su propia navegación móvil.
- **Después (otro trabajo, ver «Fuera de alcance»)**: con 5 opciones de primer nivel o menos, una
  píldora fija abajo; con más, o con subopciones, el `Drawer`. Este trabajo no la construye,
  pero la forma de definir las opciones no debe impedirla.

## Lenguaje de Mochi

Como el resto: muelles de `tokens/motion.json` (ancho al plegar, asomar, abrir subopciones, menú
flotante, globo), tema claro y oscuro, «reducir movimiento», alto contraste (`forced-colors`),
teclado y lector de pantalla:

- Es un `<nav>` con nombre accesible; la opción activa lleva `aria-current="page"`.
- Las opciones con subopciones son botones con `aria-expanded`.
- El botón de plegar dice qué hace («Plegar» / «Desplegar» o equivalentes que pase el proyecto) y
  su estado.
- Oculta: llegar con el teclado a la barra la hace asomar y salir de ella la esconde.
- Plegada, el menú flotante de subopciones se maneja como el de `Menu` (flechas, Esc devuelve el
  foco a su opción).

Se pinta en el servidor (Next.js, Astro). Sin JavaScript (Astro sin isla), en escritorio se ve
en su estado inicial y los enlaces funcionan; plegar, asomar, las subopciones y todo el menú de
móvil necesitan la isla.

## Decisiones tomadas (con el usuario)

- Es un componente nuevo, no una variante de `Drawer`: la diferencia es cómo convive con la
  página, no si se ve entera.
- Nombres de los estilos: Flotante, Completa, Integrada. Se avisó de que «Completa» y
  «Desplegada» pueden confundirse al leerse juntas; el usuario se queda con «Completa».
- Al asomar, «fiel a su estilo» por defecto y «como tarjeta» de alternativa.
- La personalización es solo elegir entre los tipos.
- Notificaciones en la propia sidebar, en la zona de arriba, separadas de las secciones.
- Trabajo en dos pasos: primero la sidebar (con móvil en `Drawer`), después la píldora inferior.
  Cambió el 2026-12-01: el usuario quiso la píldora ya para `phsport-app` (lo transmitió esa
  sesión) y se hizo antes, sin bocetos propios, con su dirección visual (incluido el estilo
  «burbuja»); el usuario la revisa antes de subirla.

## Decisiones de Claude (revisables)

- Subopciones de un solo nivel.
- Con la barra plegada, las subopciones se abren al pulsar, no al pasar el cursor.
- El botón de plegar se esconde bajo el logo cuando está plegada.
- Sin atajo de teclado para plegar por defecto (chocaría con atajos de cada app).
- Mochi no guarda el estado entre páginas ni visitas: sigue el patrón controlado / no controlado
  del resto (`useControllable`) y el proyecto lo recuerda si quiere. El README llevará la receta
  para que no parpadee al cargar (cookie que lee el servidor en Next.js; en Astro, la isla con
  `transition:persist` o una cookie).
- La Sidebar envuelve también el contenido de la página (lo recibe dentro), porque plegar,
  ocultar e «Integrada» cambian el hueco del contenido. En Flotante y Completa se desplaza la
  página entera y la barra se queda fija a la vista (`sticky`, alto de la pantalla), para no
  cambiar el desplazamiento del proyecto (volver atrás a la misma altura, cabeceras fijas,
  buscar en la página).
- Móvil: Mochi pinta una barra superior fina con el logo de la zona de arriba y el botón que
  abre el `Drawer`; el proyecto puede quitarla junto con todo el comportamiento móvil. El título
  del `Drawer` es el nombre accesible de la navegación, que pasa el proyecto.

## Fuera de alcance

- **Píldora inferior para móvil**: ya existe como componente propio, `BottomNav` (2026-12-01,
  pedida para `phsport-app` antes que la sidebar; ver «Decisiones tomadas»). La sidebar la
  usará sola si hay 5 opciones de primer nivel o menos y ninguna tiene subopciones; su forma de
  definir las opciones (`href`, `label`, `icon`, contador, `as`) es la misma.
- **Lista de notificaciones** (cada aviso con icono, texto, hora, marcar como leído): componente
  aparte, para más adelante. La sidebar solo da el sitio (zona de arriba).
- Anchos, colores o radios a medida; sidebar a la derecha; más de un nivel de subopciones.
- Cambiar el menú lateral hecho a mano del sitio de pruebas y de Studio por la nueva sidebar.

## Bocetos

Se hicieron dos bocetos en HTML durante la conversación (los tres ajustes sobre una sola barra, y
la barra «de proyecto grande» con todas las piezas). No están en el repositorio; este documento
recoge todo lo que se decidió con ellos.

## Próximos pasos

1. Visto bueno del usuario a este documento.
2. Plan de construcción (piezas, orden, pruebas).
3. Construcción, página en el sitio de pruebas, pruebas, ficha en el sistema de diseño y fila
   en el README.
