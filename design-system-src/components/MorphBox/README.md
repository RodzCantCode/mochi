# MorphBox

La forma base de Mochi: ajusta tamaño y esquinas a su contenido con muelles, cambia ese contenido con desenfoque y cambia de tono sin pasar por gris.

## Cuándo usarlo

Para construir estados propios con el mismo comportamiento que los componentes (un chip que pasa a confirmación, una tarjeta que cambia de modo). Para cambiar solo un texto dentro de otra pieza, usa `Swap`.

## Qué pones tú

- `contentKey`: la identidad del contenido. Cuando cambia, el contenido anterior sale y el nuevo entra; si no cambia, el contenido se actualiza sin animación.
- `tone`: `"solid"`, `"surface"`, `"accent"` o `"danger"`.
- `radius`: px o `"pill"` (media altura). Si un contenedor fija `--mochi-nested-radius` (ventanas, paneles y tarjetas de Mochi lo hacen), la forma no pasa de ese radio.
- `width` / `height` fijos si los quieres; si no, los del contenido más `padding`.
- `as` (`"button"` para acciones) y `pressScale` si debe hundirse al pulsar.
- `holdSpace`: mientras `width` venga fijado, la forma encoge dentro del hueco que ocupaba con su contenido y lo de al lado no se mueve (así carga `Button`). Usa los márgenes laterales de la forma.

## Reglas

- Tamaño y esquinas con `morph`; contenido con `fadeOut` → `fadeIn` y desenfoque; entre `solid` y `surface`, una copia de la forma en el tono nuevo crece desde el centro con `snappy`.
- El contenido que sale conserva el color de su tono hasta desaparecer.
