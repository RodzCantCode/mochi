# Avatar

La foto de una persona en un círculo; sin foto, o si no carga, sus iniciales.

## Cuándo usarlo

Para identificar a una persona: una lista de quién ha votado, la cabecera, un equipo. Una pila de avatares superpuestos no existe todavía.

## Qué pones tú

- `name`: el nombre. De él salen las iniciales (primera letra del primer nombre y de la última palabra: «Ada Lovelace» → «AL») y el nombre accesible.
- `src`: la dirección de la foto (opcional).
- `size`: `"sm"` (32 px), `"md"` (40 px, por defecto) o `"lg"` (56 px).
- `alt`: el nombre accesible si no es `name`. Con `alt=""` es decorativo: úsalo cuando el nombre ya va escrito al lado.

## Reglas

- Iniciales en tinta sobre un gris hecho con `on-surface` al 9 % sobre `surface`; un filo `surface-border` por dentro separa una foto clara de un fondo claro.
- La foto que tarda entra con un fundido y desenfoque (`fadeIn`) sobre las iniciales; la que ya estaba (de la caché o antes de hidratar) aparece sin animar. Si falla, quedan las iniciales.
- Sin JavaScript, la foto se ve si carga y, si falla, quedan las iniciales debajo.
- Para lectores de pantalla es una imagen con el nombre de la persona (o nada, con `alt=""`).
