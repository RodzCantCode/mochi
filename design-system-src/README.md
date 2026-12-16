Mochi es un sistema de interfaz con una idea: **una sola forma que se transforma**. Cada control es la misma pieza que cambia de tamaño, esquinas y color con muelles suaves, y que cambia su contenido con un desenfoque corto. Negro, blanco y un único verde matcha.

## Principios

- **Una forma, sin cortes.** Un estado no sustituye a otro: lo transforma. El botón se encoge a círculo para cargar y se abre de nuevo al terminar; la island se abre en reproductor; el toast se transforma en el siguiente toast; el «…» se convierte en su menú, el selector en su lista, el botón de un panel flotante en el panel y el botón que abre un diálogo crece hasta ser la ventana; el tooltip viaja de un elemento a otro; el check de una casilla se transforma en la raya del estado mixto y el anillo de progreso, al terminar, en un check.
- **Muelles, con un rebote mínimo.** Nada frena con una curva fija ni rebota: todo va con muelles cuyo rebote se queda por debajo del 1 %.
- **El contenido no se solapa.** Lo que sale se va deprisa y lo que entra llega 60 ms después, con desenfoque. Nunca hay dos textos legibles a la vez en el mismo sitio.
- **Blanco y negro, un acento.** El matcha es la única nota de color: interruptor encendido, línea de la gráfica, comando activo. Si todo es verde, nada lo es. El rojo no es un acento: solo aparece cuando algo va mal o no tiene vuelta atrás.
- **Esquinas que encajan.** Una forma redondeada que llega a la esquina de otra comparte su centro: el hueco entre las dos es igual en la curva que en los lados. Su radio no se elige a ojo, se calcula (ver «Esquinas anidadas»). Vale para todo componente nuevo y para lo que cada proyecto monte con Mochi.

## Contenido

- Frases cortas y en voz activa. Un botón dice lo que hace («Save», «Get started») y el aviso confirma lo que pasó («Changes saved»).
- Mayúscula solo al principio («Invite teammate», no «Invite Teammate»).
- Sin emoji, ni como iconos ni como adorno.
- Los números se alinean con cifras tabulares (`font-variant-numeric: tabular-nums`): tiempos, importes, porcentajes.

## Color

- Pon la página sobre `canvas`. Nunca pongas texto directamente sobre `canvas` salvo con `on-canvas` u `on-canvas-muted`.
- `solid` es la forma de Mochi: botones, island y reproductor, interruptor apagado, pestañas, tarjeta de gráfica, toast, casilla marcada y botón de opción elegido. Texto encima en `on-solid`; lo secundario en `on-solid-muted`.
- `surface` es la superficie tranquila: paleta de comandos, pista del slider, tecla ⌘K, menús, paneles flotantes y laterales. Texto encima en `on-surface` y `on-surface-muted`, separadores en `surface-border`.
- `thumb` es lo que se desplaza encima de `solid`: la bolita del interruptor, el indicador de las pestañas, el tooltip. Texto encima en `on-thumb`.
- `fill` es el relleno del slider sobre `surface` y el de la barra y el anillo de progreso: negro en claro, blanco roto en oscuro. Iconos encima en `on-fill`.
- `accent` es un matcha pastel. Va siempre con texto `on-accent` (tinta) encima o sobre `solid` (la línea de la gráfica); sobre el lienzo claro solo, se pierde. Úsalo en una sola cosa por pantalla.
- `accent-strong` es el matcha profundo, para el verde que va solo sobre el lienzo o la superficie: el interruptor encendido, el check de «correcto».
- `danger` es un rojo coral suave para lo que va mal o no tiene vuelta atrás: el anillo de un campo con error, el icono de alerta, el resaltado de una opción destructiva, el botón «Delete», el toast de un error. Lleva `on-danger` (tinta) encima.
- `danger-strong` es el rojo del texto de error sobre el lienzo o la superficie: mensajes, etiquetas con error, opciones destructivas de un menú.
- `focus-ring` marca el foco de teclado de todo lo interactivo: contorno de 2 px, separado 3 px. En un campo de texto es el anillo interior de 2 px mientras escribes.
- El resaltado al pasar el ratón solo existe con ratón (`@media (hover: hover)`): en una pantalla táctil se quedaría pegado tras el toque. Lo que marca la página o la opción actual no cambia al pasar por encima.
- En oscuro, `solid` y `surface` se separan de `canvas` con un filo (`solid-border`, `surface-border`); en claro ese filo es invisible. Dentro de una ventana, hoja o panel (sobre `surface`), el botón `solid` va invertido en oscuro: `fill` con texto `on-fill`, porque el `solid` oscuro casi no se distingue de la superficie.
- Lo que se abre desde un botón (ventana, panel, menú) vuelve a él al cerrarse tal como está en ese momento: si el botón ha cambiado de texto, tono o ancho mientras estaba abierto, aterriza en su aspecto nuevo. Si el botón ya no está (lo quitaron, lo ocultaron o está saliendo), no viaja a su hueco: se desvanece donde está, y el foco pasa al control que le seguía en la página.
- Con colores forzados (el alto contraste del sistema) mandan los colores del sistema: lo que era sombra o solo fondo (bordes de botones, campos, paneles, la island) pasa a contorno, y lo encendido, elegido o resaltado toma su color de resaltado.
- Negro y blanco no se funden nunca entre sí (pasarían por gris): una copia de la forma en el tono nuevo crece desde su centro y el tono viejo se queda en un borde que se estrecha. Cuando una ventana o un panel crece así desde un botón, la forma va ligeramente desenfocada mientras queda ese borde, y llega nítida.

## Tipografía

- Todo va en Geist (`sans`). Tracking de −0,01 em en interfaz y −0,025 em en `display`.
- `body` para la mayoría de textos (filas, pestañas, botones medianos); `body-lg` para el cuadro de búsqueda y los avisos; `label` para tiempos, variaciones y botones pequeños; `caption` para ejes de gráficas y fechas; `title` para el título del reproductor; `display` para la cifra principal de una tarjeta.

## Forma, espacio y sombra

- Por defecto, las formas son píldoras (`radius-full`): botones, interruptor, pestañas, slider, campos de texto y selectores, toast de una línea, island. Dentro de una ventana, una hoja, un panel o una tarjeta, los botones y las pestañas dejan de serlo y llevan el radio anidado del contenedor (ver «Esquinas anidadas»). Las tarjetas, los diálogos y el panel lateral usan `radius-xl`; la paleta, los menús, las listas de los selectores, los paneles flotantes, los acordeones y el toast de varias líneas, `radius-lg`; el bloque del esqueleto, `radius-md`; el tooltip, `radius-sm`, y el esqueleto por defecto, `radius-xs`. Lo que va dentro de otra forma y llega a su esquina lleva un radio anidado, calculado: el resaltado de la opción activa en menús, selectores y paleta, y la acción de un toast de varias líneas, `radius-row`; la carátula del reproductor abierto, `radius-player-art`, y la de la island, `radius-island-art` (un círculo); los botones, las pestañas y la X dentro de diálogos, hojas, paneles laterales y tarjetas de `radius-xl`, `radius-xl-control`, y dentro de paneles flotantes y tarjetas de `radius-lg`, `radius-lg-control`, como la tecla «esc» en la esquina de la paleta. La casilla lleva 7 px (6 px en `sm`); el botón de opción y el anillo de progreso son círculos.
- Los rellenos siguen la escala de espaciado: `space-1` es el margen de las bolitas e indicadores dentro de su pista, `space-5` el relleno de tarjetas.
- `shadow-surface` levanta `solid` y `surface` del lienzo; `shadow-thumb`, bolitas e indicadores; `shadow-pop`, el tooltip; `shadow-overlay`, la paleta, los menús, los paneles y los diálogos sobre `scrim`.

## Esquinas anidadas

Cuando una forma redondeada va dentro de otra y llega a su esquina (la opción activa dentro del menú, la carátula dentro del reproductor, un botón al pie de una tarjeta), las dos curvas se leen como pareja. Si las dos llevan el mismo radio, el hueco entre ellas es más ancho en la curva que en los lados, y eso es lo que se ve raro. Tres reglas lo arreglan, con R el radio de fuera y d la separación entre los dos contornos:

- **Mismo centro.** El radio de dentro es R − d: así el hueco es d en todo el contorno. El menú (22) con la opción a 8 px: 14.
- **La separación es todo lo que hay entre los dos contornos.** Un borde que ocupa sitio suma: una tarjeta de 12 con borde de 1 y relleno de 4 da 12 − 1 − 4 = 7. Los filos de Mochi son sombras por dentro y no suman: ya están dentro del relleno.
- **Nunca por debajo de la mitad.** Con mucha separación la resta deja una esquina casi recta y las dos dejan de leerse como pareja: el radio de dentro no baja de R/2. Se queda ahí hasta que la separación llega a 1,25·R; desde ahí vuelve en línea recta al radio propio de la forma de dentro (el que tendría suelta), al que llega cuando la separación es 2·R. Más lejos, cada una con el suyo.

Con los valores de hoy:

| Separación | Dentro de `radius-lg` (22) | Dentro de `radius-xl` (32) |
| --- | --- | --- |
| 4 (`space-1`) | 18 | 28 |
| 8 (`space-2`) | 14 | 24 |
| 12 (`space-3`) | 11 | 20 |
| 16, 20 o 24 (`space-4` a `space-6`) | 11 | 16 |

- Solo cuenta lo que llega a la esquina: a menos de 2·R de los dos lados que la forman. Si las dos separaciones son distintas, manda la menor.
- Dos píldoras una dentro de otra, con el mismo hueco por todos lados, ya son concéntricas solas: el indicador de las pestañas, la bolita del interruptor, el botón de un aviso de una línea.
- Si el radio que sale pasa de la mitad del alto de la forma de dentro, se queda en píldora o en círculo: no se puede redondear más.
- Los dibujos y las fotos de personas no son formas de la interfaz: el disco de la carátula sin imagen sigue siendo un disco y un avatar (o el hueco que lo espera mientras carga) sigue siendo redondo.
- Por qué la vuelta es una recta que empieza en 1,25·R: es la que dibuja el vídeo del que sale la regla (con R = 12 se queda en 6 hasta d = 15 y llega a 12 en d = 24), y parte el tramo entre R/2 y 2·R en dos mitades iguales, una quieta y otra de vuelta. Recta y no con la forma de un muelle porque aquí nada se mueve: es una tabla de valores fijos, y una recta da números que se calculan de cabeza. Los muelles deciden cómo cambia algo en el tiempo, no la forma que tiene en reposo.
- El radio de dentro no se escribe a mano: en los valores del sistema se declara de qué forma sale y a qué distancia va (`nest`), y se calcula al compilar. Las pruebas miden cada esquina anidada de Mochi en el sitio de pruebas.
- Dentro de una ventana, una hoja, un panel lateral, un panel flotante o una tarjeta, lo de dentro se adapta y el contenedor no cambia: los botones y las pestañas dejan de ser píldoras y llevan el radio anidado del contenedor, estén o no en la esquina (así todos los de una ventana se ven iguales). La X del panel lateral, igual. Decidido el 2026-12-07.
- En una tarjeta tuya, los botones y las pestañas de Mochi encajan si le pones `--mochi-nested-radius` con su radio anidado: un token (`--mochi-radius-xl-control` en una tarjeta de `radius-xl` con 16 a 40 px de relleno) o la cuenta en CSS, `max(R - d, R / 2)` (vale mientras la separación no pase de 1,25·R). Lo demás que llegue a la esquina (una portada, una imagen) lleva ese mismo radio.

## Movimiento

No hay valores de movimiento en la tabla de tokens: viven en el código (`mochi-ui/motion`) y en CSS como `--mochi-ease-<nombre>` y `--mochi-duration-<nombre>` (curvas `linear()` que reproducen cada muelle).

| Muelle | Periodo | Amortiguación | Para qué |
| --- | --- | --- | --- |
| `morph` | 0,42 s | 0,86 | Tamaño, esquinas y posición de la forma |
| `snappy` | 0,26 s | 0,88 | Cambios pequeños: soltar, un punto que aparece |
| `press` | 0,14 s | 0,95 | Hundirse al pulsar (escala 0,965) |
| `lead` | 0,20 s | 0,86 | Borde que va delante en lo que se desplaza |
| `trail` | 0,42 s | 0,88 | Borde que va detrás: por eso se estira |
| `fadeIn` | 0,24 s | 1 | Entrada de contenido, 60 ms después de la salida |
| `fadeOut` | 0,13 s | 1 | Salida de contenido |
| `draw` | 0,62 s | 1 | Trazos que se dibujan: línea de la gráfica, check |
| `back` | 0,34 s | 0,84 | Vuelta del estirón elástico al soltar |
| `color` | 0,30 s | 1 | Cambio de color dentro del mismo tono (negro → verde) |

- Lo que se desplaza (indicador de pestañas, bolita del interruptor) mueve sus dos bordes con muelles distintos: el de delante en `lead` y el de detrás en `trail`.
- En los arrastres manda el puntero: mientras está pulsado, el valor (o la fila de una lista que se reordena, o el panel lateral) sale de su posición, sin muelle. Al pasar de un límite, la forma se estira con resistencia creciente; al soltar vuelve con `back` y la velocidad que llevaba.
- Lo que aparece en línea (un aviso, una fila nueva, una sección que se abre) abre primero su hueco con `morph` y el contenido entra 60 ms después; al irse, el contenido sale con `fadeOut` y el hueco se cierra. Lo de alrededor se desliza, nunca salta.
- Lo que cambia de sitio en un sentido (pestañas) se desplaza en ese sentido: el contenido nuevo llega desde donde va el indicador.
- Todo se puede interrumpir a mitad sin saltos.
- Lo que espera sin final conocido va en bucle, sin muelle y a ritmo constante: el arco que gira del botón que carga, el progreso sin valor (un tramo que cruza la barra; un arco que gira alargándose y acortándose) y el brillo del esqueleto de carga, una banda que recorre la pantalla.
- Con «reducir movimiento» activado, los muelles saltan al destino, el esqueleto no brilla y el progreso sin valor se queda quieto y respira.

## Temas

Dos temas: `light` y `dark`. En código se eligen con `data-theme="light" | "dark" | "system"` en `<html>` (no en un contenedor: lo que se abre encima se pinta al final de `<body>` y no lo heredaría); `system` sigue la preferencia del sistema operativo.

## Iconografía

- Iconos propios en una cuadrícula de 24, trazo único de 1,6 px reales a cualquier tamaño, extremos y uniones redondeados (`ArrowRightIcon`, `SearchIcon`, `MoreIcon`, `TrashIcon`, `VolumeIcon`…).
- Los controles de reproducción (play, pausa, anterior, siguiente) van rellenos, como es costumbre; también los de puntos (`MoreIcon`, `GripIcon`, el asa para arrastrar).
- Un icono junto a texto se alinea al centro y deja `space-2` de separación.
- Los SVG del grupo Icons están dibujados en tinta `#0D0D0E` (el `on-surface` claro); en código heredan el color del texto.
