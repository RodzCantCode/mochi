# SearchField

El buscador: un campo compacto con su lupa y un aspa para vaciarlo. Donde falta sitio es solo la lupa, y el campo sale de ella.

## Cuándo usarlo

Para filtrar o buscar en lo que hay en pantalla. Con `collapse`, en una barra con más mandos que no caben a la vez en el móvil. Para buscar acciones en toda la app, `CommandPalette`.

## Qué pones tú

- `label`: su nombre accesible («Search projects»). No se ve; `placeholder` sí (sin él, enseña `label`).
- `value` + `onValueChange`, o `defaultValue`. El resto de atributos llegan al `<input>`.
- `collapse`: `true`, siempre una lupa; `"sm"`, `"md"` o `"lg"`, solo por debajo de 640, 768 o 1024 px. Desde ahí es un campo más de la fila.
- `children`: con `collapse`, lo que comparte la fila con la lupa y se aparta al abrirse.
- `className` para el campo y `asideClassName` para lo de al lado . Un ancho propio, solo desde donde deja de ser una lupa (`md:w-64`, no `w-64`): si no, el campo no crece.
- `openLabel`, `clearLabel`, `closeLabel`: los nombres de la lupa y del aspa.
- `icon`: otra lupa, de 18 px. Vale para el botón y para el campo.

## Reglas

- Cerrado, el campo mide lo mismo que la lupa y está debajo de ella: al tocarla no cambia nada de sitio, la forma crece hacia la izquierda con `morph`.
- Lo de al lado sale con `fadeOut` y desenfoque, sin perder su hueco; el texto del campo entra 60 ms después con `fadeIn`.
- El aspa vacía y cierra; Esc, también, y devuelve el foco a la lupa. Sin lupa, Esc vacía; dentro de una ventana, la primera vez vacía y la segunda cierra la ventana. Vacío, se cierra solo al salir de él.
- Con texto está siempre abierto: no se puede estar filtrando sin que se vea.
- El foco llega al campo dentro del mismo toque, así que el iPhone saca el teclado. Aunque la pantalla se congele al sacarlo, la animación no se salta su arranque.
