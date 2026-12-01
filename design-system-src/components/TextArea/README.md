# TextArea

El campo de texto de varias líneas: el mismo `TextField` (etiqueta dentro que sube, anillo y mensaje) con forma de tarjeta, que crece con lo que se escribe.

## Cuándo usarlo

Para textos de más de una línea: una nota, un comentario, una descripción. Para un dato de una línea, `TextField`.

## Qué pones tú

- `label`, `value` + `onValueChange` (o `defaultValue`), `description` y `error`, como en `TextField`. El resto de atributos (`name`, `maxLength`, `placeholder`…) llegan al `<textarea>`.
- `minRows`: las líneas que ocupa vacío (3 por defecto).
- `maxRows`: las líneas hasta las que crece (8 por defecto); a partir de ahí se desplaza por dentro.

## Reglas

- Tarjeta `surface` con esquinas `radius-lg` y `shadow-surface`; dentro de un diálogo va en el tono del lienzo y sin sombra, como `TextField`.
- La etiqueta y el anillo se portan como en `TextField`. El texto empieza bajo la etiqueta subida: al desplazarse no pasa por debajo de ella.
- Crece al momento por dentro (lo que se escribe no espera) y la caja lo sigue con `snappy`: la línea nueva se descubre. Al borrar, encoge igual.
- Pulsar en el margen de la tarjeta (arriba, donde va la etiqueta, o abajo) lleva al texto.
- En un formulario se porta como un campo nativo: al reiniciarlo vuelve a su valor inicial.
- Para un límite de caracteres, `maxLength`; si quieres enseñar la cuenta, ponla en `description` («Optional · 120/1000»).
