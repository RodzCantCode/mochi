# Tooltip

Etiqueta pequeña que sale del elemento al pasar el ratón por encima o al enfocarlo con el teclado.

## Cuándo usarlo

Para nombrar lo que no lleva texto (una barra de iconos) o recordar un atajo. No metas dentro información que haga falta para usar la pantalla: en pantallas táctiles no aparece.

## Qué pones tú

- `content`: una o dos palabras («Copy link», «Delete»).
- El elemento como hijo: `<Tooltip content="Copy link"><Button iconOnly aria-label="Copy link"><CopyIcon /></Button></Tooltip>`. Recibe los manejadores de ratón y foco y `aria-describedby` mientras se ve (salvo si el texto es el mismo que su `aria-label`: un lector de pantalla lo diría dos veces).
- `side`: `"top"` (por defecto), `"bottom"`, `"left"` o `"right"`.
- `offset`: la separación con el elemento, en px (8 por defecto). Súbela si el elemento está dentro de algo con margen propio y el globo quedaría montado sobre su borde, como los iconos de una barra lateral plegada.
- `delay`: la espera con el ratón (500 ms por defecto).
- `bubbleClassName`: una clase para el globo mientras es de este tooltip. El resto de atributos (`className` incluido) van al elemento.
- Se puede combinar con `Menu` en los dos sentidos (`<Menu><Tooltip><Button/></Tooltip></Menu>` o al revés): los atributos de uno llegan al botón a través del otro.

## Reglas

- Fondo `thumb` con `on-thumb`, `radius-sm`, `shadow-pop` y texto `label`. Sin flecha.
- Sale del elemento: crece desde el lado que da a él con `snappy`, con un desenfoque corto; se va con `fadeOut`.
- Solo hay uno en pantalla. Si ya se ve uno y pasas a otro elemento, viaja hasta él, cambia de tamaño y cambia el texto con desenfoque, sin espera.
- Con el foco de teclado sale al momento; Esc lo cierra. Se puede pasar el ratón por encima sin que se vaya. Pulsar el elemento o desplazar la página lo cierra.
- Un icono sin texto necesita su propio `aria-label`: el tooltip lo describe, no lo nombra.
