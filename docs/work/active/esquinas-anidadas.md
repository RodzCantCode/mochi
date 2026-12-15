# Esquinas anidadas (radio concéntrico)

> **Actualizado:** 2026-12-08. La regla es un principio de Mochi (guía del sistema de diseño,
> «Esquinas anidadas»), el radio de dentro se calcula desde los valores del sistema y todo lo
> auditado cumple, también la decisión del usuario para las píldoras (opción A, 2026-12-07). Falta
> que el usuario lo dé por bueno, guardarlo en git y juntarlo con el trabajo de la carpeta
> principal (ver «Bloqueos»). Nada publicado ni subido.

## Objetivo

Que toda forma redondeada que llega a la esquina de otra encaje con ella, en lo que ya existe y en
todo lo nuevo, sin depender de acordarse de la cuenta. Hecho = regla escrita en la guía, radios
anidados calculados en los valores del sistema, cada caso auditado y corregido, y una prueba que
falla si un componente no la cumple.

La regla sale de un vídeo que el usuario considera clave (transcrito el 2026-12-04; el resumen y
los números están en la guía). El vídeo no dice dónde empieza la vuelta al radio propio: medido en
su gráfico, la recta sale de 1,25·R (15 con R = 12) y llega a 2·R. El porqué de quedarse con esa
recta está en la guía.

## Estado actual

- **Escrito:** el principio en `design-system-src/README.md` («Principios», «Forma, espacio y
  sombra» y la sección «Esquinas anidadas», con la tabla de valores para `radius-lg` y
  `radius-xl`); cómo se calcula y cómo lo usa un proyecto, en el
  [README](../../../README.md#valores-del-sistema-tokens); las fichas de Button, Dialog, Drawer,
  Popover, ChartCard, SegmentedControl, MediaPlayer, Accordion, Menu, CommandPalette y MorphBox,
  al día.
- **Calculado, no escrito a mano:** un radio de `tokens/tokens.json` puede llevar `nest` (radio de
  fuera, separación y, si hace falta, el propio) en vez de valor. `scripts/nested-radius.mjs` tiene
  la cuenta y resuelve esos tokens para el CSS, el JavaScript, `mochi-ui/tokens.json` y el sistema
  de diseño. Hoy: `radius-row` (14), `radius-player-art` (16), `radius-player-header` (20),
  `radius-island-art` (14), `radius-xl-control` (16) y `radius-lg-control` (11).
- **Dentro de ventanas, paneles y tarjetas (opción A):** el contenedor fija la variable CSS
  `--mochi-nested-radius` y lo que es píldora dentro la toma como tope: los botones (todo lo hecho
  con `MorphBox`: `Button`, `LinkButton`, los botones que se marcan, `Badge`) y las pestañas
  (`SegmentedControl`, con pestañas e indicador concéntricos a 4 px). La fijan el contenido de
  `Dialog` (también la hoja, y por tanto el panel flotante en el móvil) y de `Drawer`
  (`radius-xl-control`), el de `Popover` (`radius-lg-control`), `ChartCard` (`radius-xl-control`) y
  el acordeón en tarjeta (`radius-lg-control`). La X del panel lateral lleva `radius-xl-control`
  directamente; la carátula de la island, `radius-island-art` (un círculo).
- **Vigilado:** `test/unit/radius.test.mjs` (la cuenta con los números del vídeo y los tokens) y,
  en `test/e2e.mjs`, «esquinas anidadas»: recorre cada página del menú del sitio de pruebas (una
  nueva entra sola), Studio y lo que se abre encima, y mide cada forma de Mochi que llega a la
  esquina de otra.

### Auditoría (medida en el sitio de pruebas, claro y oscuro, 390, 1024 y 1280 px de ancho)

R es el radio de fuera, d la separación entre los dos contornos y «regla», el radio que le toca a
lo de dentro. Se juzga con un margen de 1 px.

| Dónde | R | d | Antes | Regla | Estado |
| --- | --- | --- | --- | --- | --- |
| Menú y lista del selector: opción activa | 22 | 8 | 14 | 14 | Cumplía; ahora sale de `radius-row` |
| Paleta: opción activa (la última, abajo) | 22 | 8 a los lados, 10 abajo | 10 | 14 | Corregido: `radius-row` |
| Reproductor abierto: carátula | 32 | 20 | 14 | 16 | Corregido: `radius-player-art` |
| Reproductor abierto: zona de la cabecera (se ve con el foco) | 32 | 12 | 16 | 20 | Corregido: `radius-player-header` |
| Acordeón en tarjeta: foco de la primera cabecera y de la última cerrada | 22 | 0 | sin radio (la esquina lo cortaba) | 22 | Corregido |
| Island: carátula | píldora de 44 (22) | 8 | 8 | 14 (círculo) | Corregido: `radius-island-art` |
| Diálogo y hoja: botones de abajo | 32 | 22–26 | píldora (22) | 16 | Corregido (A) |
| Panel lateral: botones de abajo | 32 | 20–24 | píldora (22) | 16 | Corregido (A) |
| Panel lateral: la X (su fondo al pasar el ratón) | 32 | 16 | círculo (20) | 16 | Corregido (A) |
| Panel flotante: botones | 22 | 20 | píldora (18) | 11 | Corregido (A); en el móvil es una hoja: 16 |
| Tarjeta de gráfica: pestañas de rango | 32 | 20 | píldora (19) | 16 | Corregido (A); indicador a 12 |
| Pestañas: indicador | píldora de 44 (22) | 4 | 18 | 18 | Cumple (píldora en píldora) |
| Interruptor: bolita | píldora de 32 (16) | 3 | 13 | 13 | Cumple |
| Aviso con acción: botón | píldora de 52 (26) | 8 | 18 | 18 | Cumple |
| Campo de texto: botón del ojo (se ve al pasar el ratón; calculado del CSS) | píldora de 56 (28) | 8 | círculo (20) | 20 | Cumple |
| Buscador ⌘K: la tecla | píldora de 44 (22) | 8–9 | 13 | 13 | Cumple |
| Campo, casilla, avatar, progreso: anillo, relleno, foto o barra | igual | 0 | igual | igual | Cumple |
| Botón de opción: el punto | círculo | — | círculo | círculo | Cumple (mismo centro) |
| Campos dentro de ventanas | 32 | 26 | — | — | No llegan a la esquina (los botones van debajo) |
| Insignias dentro de botones | — | — | — | — | No hay ningún caso en Mochi |
| Paleta: la tecla «esc» | 22 | 14 | sin marco (lo perdía desde la 0.1.0) | 11 (píldora) | Corregido: vuelve su marco, con `radius-lg-control` |

Ejemplos del sitio de pruebas y Studio (no son de Mochi, pero son la referencia de los proyectos):
la tarjeta de proyecto (portada y botón «…»), la de pestañas, la de altura automática, la del
perfil y, en Studio, las tarjetas y las filas de proyecto (portada, su hueco de carga y botón)
llevan `--mochi-nested-radius` con la cuenta en CSS. Barrido de todas las parejas, también las de
los ejemplos, en 1280 y 390 px: solo queda fuera el avatar del ejemplo de perfil, a propósito.

## Decisiones tomadas

- La vuelta al radio propio es una recta de 1,25·R a 2·R (porqué en la guía).
- La separación se mide entre contornos: los filos de Mochi son sombras por dentro y no suman.
- Si las separaciones de los dos lados difieren, manda la menor; solo cuenta lo que está a menos
  de 2·R de los dos lados.
- **Píldoras y círculos dentro de ventanas, paneles y tarjetas: opción A** (el usuario,
  2026-12-07: «nos quedamos con tu recomendación para Mochi»). Lo de dentro se adapta y el
  contenedor no cambia de radio. Se descartó B (redondear más las ventanas, a 44, para que la
  píldora cupiera): cambiaba todos los contenedores y no resolvía la carátula de la island.
- Dentro del contenedor, todos los botones y pestañas llevan el radio anidado, estén o no en la
  esquina: así los de una misma ventana se ven iguales. Los campos de texto y selectores siguen
  siendo píldoras (la decisión fue sobre botones).
- No son formas de la interfaz y no se tocan: el disco de la carátula sin imagen (un dibujo) y los
  avatares, con el hueco del esqueleto que los espera (fotos de personas: siguen redondas).
- Los marcos grises de cada sección del sitio de pruebas no son tarjetas: lo de dentro son
  muestras de los componentes y van con su forma propia.
- El «esc» de la paleta recupera el marco que pide su token (`surface-border-strong`): una regla
  posterior (`.mochi-kbd`) se lo quitaba desde la 0.1.0. Con marco, su radio anidado lo hace píldora.

## Intentos fallidos

- Dar al «esc» de la paleta su radio anidado sin devolverle el marco: no se veía. Se hizo luego,
  con el marco (2026-12-08).

## Verificación realizada

Tercera tanda (2026-12-08: marco del «esc», la prueba recorre todas las páginas del menú):

- En esta copia: `npm test` 109/109 y `tsc --noEmit` sin errores. Las de interacción no se han
  vuelto a pasar solas en esta copia; sí en la combinada.
- Copia combinada aparte (este trabajo sobre el de la carpeta principal sin guardar): `npm test`
  111/111 y `npm run test:e2e` 378/378 en Chromium, con «esquinas anidadas» recorriendo también la
  página de `BottomNav`. WebKit no se ha pasado sobre ella.
- Capturas a 3× de la paleta (claro y oscuro: el «esc» con su marco en píldora) y, en la copia
  combinada, de la cabecera del `Dialog` con «…» y la X (los dos con el radio anidado) y de
  `BottomNav` (píldora dentro de píldora: cumple). El marco de móvil del ejemplo (radio 36) no es
  de Mochi: con él la píldora de la barra no encaja (le tocarían 24), pero en un teléfono real, con
  esquinas de unos 55, sí.

Segunda tanda (2026-12-07, con la opción A):

- `npm test` 109/109; `tsc --noEmit` sin errores.
- `npm run test:e2e`: 357/357 en Chromium. En WebKit, la primera pasada dio 349/350: falló «Studio:
  al borrar desde los ajustes del proyecto, la ventana se cierra con un fundido…» (mide el fundido
  fotograma a fotograma); repetida, 350/350.
- Barrido de todas las parejas, también las de los ejemplos y Studio, con lo que se abre encima,
  a 1280 y a 390 px: solo el avatar del ejemplo de perfil (a propósito).
- Capturas a 3× en claro y oscuro (diálogo, panel flotante, panel lateral con la X bajo el ratón,
  tarjeta de gráfica, island, ejemplos y Studio) y en un teléfono de 390 px (hoja del diálogo y del
  panel flotante, en claro y oscuro; panel lateral; Studio). Revisadas a ojo.
- `scripts/build-design-system.mjs` y `scripts/check-design-system.mjs`: 56/56 vistas previas.
- No comprobado: en un iPhone real ni en Safari de verdad (solo WebKit de Playwright).

Primera tanda (2026-12-04):

- `npm test` 109/109; `npm run typecheck` sin errores; `npm run test:e2e` 357/357 en Chromium y
  350/350 en WebKit.
- Prueba en negativo del barrido (el mismo código, sobre el sitio de pruebas): con el radio viejo
  de la paleta (10) o un indicador de pestañas de 6, salta con la esquina, el radio y el que toca.
- `node scripts/build-design-system.mjs` y `scripts/check-design-system.mjs`: los radios anidados
  llegan calculados al sistema de diseño y las 56 vistas previas se montan bien (no publicado).

## Bloqueos

- **Juntar con el trabajo de la carpeta principal** (sin guardar el 2026-12-08: `BottomNav`, botones
  y X en la cabecera del `Dialog`, marco de móvil del ejemplo, más pruebas). Probado en una copia
  aparte con los dos trabajos juntos (ver «Verificación»): todo encaja salvo el final de
  `test/e2e.mjs`, donde los dos añadieron un bloque en el mismo sitio (se quedan los dos). La X
  nueva del `Dialog` comparte la regla CSS con la del panel lateral, así que ya hereda
  `radius-xl-control`; su ficha dice «círculo de 40 px» y habrá que cambiarlo al juntar. Hace
  falta decidir el orden: guardar cada trabajo en git y juntarlos (lo decide el usuario).
