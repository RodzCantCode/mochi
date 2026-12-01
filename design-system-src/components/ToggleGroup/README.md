# ToggleGroup

Botones que se marcan y desmarcan, con selección múltiple: ninguno, uno o varios.

## Cuándo usarlo

Para elegir varias cosas de una lista corta a la vista: los motivos de una revisión, filtros de una lista. Para una sola opción, `RadioGroup` o `SegmentedControl`; para un sí o no, `Switch` o `Checkbox`; para listas largas, casillas.

## Qué pones tú

- `options`: `{ value, label, disabled? }`.
- `value` + `onValueChange` (una lista de valores, en el orden de `options`), o `defaultValue`.
- `label`: el título visible del grupo y su nombre accesible. Sin él, `aria-label`.
- `description` y `error`, bajo los botones, como en `RadioGroup`.
- `name`: en un formulario viaja un valor por cada botón marcado.
- `size`: `"md"` (36 px, por defecto) o `"sm"` (32 px). `disabled` para todo el grupo.

## Reglas

- Sin marcar, píldora `surface`; marcado, en `fill` (negro en claro, blanco roto en oscuro, donde `solid` no se distinguiría): el tono nuevo crece desde el centro, el check se dibuja delante del texto con `draw` y la píldora se ensancha para hacerle sitio con `morph`.
- Cada botón es un Tab y se marca con Espacio o Intro; para lectores de pantalla es un botón con `aria-pressed` dentro de un grupo con nombre.
- Lo desactivado no se marca ni viaja en el formulario. Al reiniciar el formulario vuelven a como empezaron.
- Con error, el filo de los que no están marcados va en `danger` y el mensaje queda enlazado al grupo.
