# Toast

Aviso que confirma lo que acaba de pasar, o dice que no ha podido ser. Con una línea es una píldora; con más, crece en alto. Si llega otro, la forma se transforma en el nuevo.

## Cuándo usarlo

- Para confirmar una acción que no deja otra huella visible («Changes saved», «Link copied»), con una acción para deshacer si procede.
- Con `tone: "danger"`, para decir que algo no ha salido («The designs couldn’t be shared out»), con una acción para reintentar si tiene sentido. El error de un campo va en el campo, y lo que hay que decidir antes de seguir, en un `Dialog`: un aviso se va solo.

## Qué pones tú

- Un `<Toaster />` por página: arriba o abajo con `position`; a `offset` del borde, en px o con un valor CSS (`"calc(env(safe-area-inset-bottom) + 6rem)"`), y con `label`, el nombre de la zona para lectores de pantalla («Notifications» si no se dice).
- `toast("Link copied")` o `toast({ title, description?, tone?, icon?, action?, duration?, id? })` desde cualquier sitio.
  - `description`: una segunda línea con el detalle.
  - `tone`: `"danger"` para errores.
  - `icon`: `"success"` (el check, por defecto), `"none"` o un icono propio. Un error lleva la alerta si no se dice otra cosa.
  - `action`: `{ label: "Undo", onClick }`.
  - `duration` en ms: 3000 por defecto, 6000 en un error; `Infinity` para que se quede.
  - `id`: un nombre propio para lo que puede repetirse. Con el mismo `id`, el aviso se actualiza en su sitio y su cuenta vuelve a empezar.
- `toast.dismiss(id?)` para quitarlo, con su `id` o con el número que devolvió `toast()`.

## Reglas

- Una línea: píldora `solid` de 52 px, texto `body-lg`, acción en una píldora `solid-subtle`. Varias líneas: la misma forma con `radius-lg` y la acción en `radius-row`. El ancho sale del texto, hasta 440 px o hasta dejar 16 px a cada lado.
- La acción va a la derecha, centrada en el alto. Si al texto le quedaran menos de 120 px, baja a su propia fila.
- La descripción va en `body`, en `on-solid-muted`. Sobre `danger`, en `on-danger`, como el resto: un texto apagado no se leería.
- Un error no depende solo del color: lleva su icono y se anuncia con prioridad (`role="alert"`). Los demás se anuncian sin interrumpir. Ninguno roba el foco.
- Solo hay uno a la vez: el nuevo cambia el contenido con desenfoque y la forma se ajusta a su tamaño.
- Un error se queda al menos 4 s a la vista. Lo que llegue mientras espera: los demás errores, todos y en orden; un aviso normal, solo si no llega nada detrás (a la vista también cede el sitio al siguiente).
- Entra desde el borde con `morph` y sale con `fadeOut`. La cuenta atrás se para mientras el puntero o el foco están encima. Al pulsar la acción con el teclado, el foco vuelve a donde estaba antes de entrar en el aviso.
- Se ve por encima de ventanas, hojas, paneles y menús; pulsarlo no los cierra ni les quita el foco.
