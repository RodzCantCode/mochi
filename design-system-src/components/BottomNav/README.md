# BottomNav

La navegación inferior del móvil: una píldora con las secciones de la app y un indicador que viaja hasta la actual.

## Cuándo usarlo

En pantallas de móvil, con 5 secciones de primer nivel o menos y sin subsecciones. Con más, o con subsecciones, un `Drawer` con la lista. En escritorio, la navegación va en la página (la barra lateral está en diseño).

## Qué pones tú

- `items`: `{ href, label, icon, count?, countLabel?, id? }`. Son enlaces de verdad.
- `current`: el `id` (o el `href`) de la sección actual; sin él, ninguna (pantallas que no son secciones: una ficha, un formulario). Mochi no conoce el router: la actual la dice el proyecto.
- `aria-label`: el nombre de la navegación («Main», «Principal»).
- `as`: el enlace del framework, p. ej. `Link` de Next.js (no hace falta que pase la `ref`).
- `variant`: `"indicator"` (por defecto) o `"bubble"`.
- `action`: una acción aparte, a la derecha, en círculo: `<Button size="lg" iconOnly aria-label="Create">`.
- `placement`: `"fixed"` (por defecto, pegada abajo) o `"inline"` (la colocas tú).

## Reglas

- Píldora `solid` de 56 px con `shadow-surface`; cada sección, icono de 22 px y nombre de 11 px en `on-solid-muted`.
- El indicador viaja como el de `SegmentedControl`: el borde de delante con `lead`, el de detrás con `trail`, y se estira por el camino. El color cambia justo por donde pasa (una copia recortada a su forma).
- `indicator`: la actual va sobre una píldora `thumb` con `shadow-thumb` y texto `on-thumb`. `bubble`: del tono de la píldora (`--mochi-bottomnav-bubble`, un 9 % más claro por defecto; un proyecto con píldora blanca lo redefine en `:root` igual que ella) levantada solo con sombra, con el icono en `accent` y el nombre en negrita; sin JavaScript se ve igual.
- La actual no se hunde al pulsarla; las demás sí, a 0,94.
- Sin sección actual, el indicador se desvanece donde estaba; al volver a haberla, aparece ya en su sitio, sin viajar.
- El contador va sobre el icono, en `accent` con texto `on-accent`; de 100 en adelante, «99+». El lector de pantalla lo oye una vez, tras el nombre (`countLabel` si lo das, p. ej. «3 to review»).
- Fija: abajo y centrada con su acción, 12 px por encima de la zona segura del iPhone (con `viewport-fit=cover`). No la metas dentro de nada animado con `transform`: en iOS dejaría de estar fija a la pantalla. Deja abajo en la página un hueco de unos `calc(80px + env(safe-area-inset-bottom))` para que no tape lo último.
- Sin JavaScript, la actual se marca en su propia sección. Con «reducir movimiento», el indicador salta y las secciones no se hunden al pulsarlas.
