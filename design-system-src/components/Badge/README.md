# Badge

Etiqueta de estado: una píldora pequeña que no se pulsa («Pending», «Approved»).

## Cuándo usarlo

Para el estado de algo en una lista o una cabecera. No es un botón ni un filtro: para eso, `Button` o `ToggleGroup`.

## Qué pones tú

- `children`: una o dos palabras, en mayúscula inicial.
- `variant`: los tonos de `Button`. `"surface"` (por defecto: blanca con filo, lo neutro), `"solid"`, `"accent"` (matcha, con texto en tinta) o `"danger"` (coral, con texto en tinta). Qué estado lleva cada tono lo decide cada proyecto; no hay ámbar.

## Reglas

- 24 px de alto, texto `label`, plana: sin la sombra que levanta a los botones. La `surface` lleva un filo `surface-border-strong` para verse sobre una tarjeta blanca.
- Si cambia el texto, cambia de ancho con `morph` y el texto se funde; si cambia el tono, el nuevo crece desde el centro. Así un cambio de estado se ve sin llamar la atención.
- Texto y fondo pasan 4,5:1 en los dos temas (las mismas parejas que los botones).
- El estado se lee como texto normal. Si cambia mientras alguien lo usa y tiene que enterarse, anúncialo aparte (p. ej. con un aviso).
