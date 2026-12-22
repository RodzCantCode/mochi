# SegmentedControl

Pestañas con un indicador que viaja como un líquido: el borde de delante tira y el de detrás llega después.

## Cuándo usarlo

Para cambiar entre 2 y 5 vistas o rangos del mismo contenido (Day / Week / Month, Light / Dark). Para navegación entre páginas, usa enlaces.

## Qué pones tú

- `options`: `[{ value, label, controls?, disabled? }]`; `controls` es el id del panel que muestra la pestaña.
- `value` + `onValueChange`, o `defaultValue`. Sin ninguno, la elegida es la primera opción que no esté desactivada.
- `aria-label` (o `aria-labelledby`) que diga qué se elige.
- `size`: `"md"` (44 px) o `"sm"` (38 px), ajustables por proyecto (README, «Altos de botones y campos»).

## Reglas

- La pista es `solid`; el indicador, `thumb`. Las etiquetas van en `on-solid-muted` y cambian a `on-thumb` exactamente por donde pasa el indicador.
- Las pestañas se reparten el ancho a partes iguales.
- Es una píldora, salvo dentro de una ventana, un panel o una tarjeta, donde lleva el radio anidado que fija el contenedor (`--mochi-nested-radius`); las pestañas y el indicador, a 4 px, son concéntricos con ella.
- Flechas, Inicio y Fin cambian de pestaña y mueven el foco. Tab para en la elegida (o, si está desactivada, en la primera que no lo esté).
- El HTML del servidor, antes de que llegue JavaScript (o sin él, en una página estática), ya se lee: la elegida va marcada en su propia pestaña.
- Si cambia el ancho (una fuente que carga, la ventana), el indicador se recoloca sin animar; solo se anima al elegir otra pestaña.
