// Esquinas anidadas (radio concéntrico): el radio de una forma que va dentro de otra se calcula,
// no se escribe a mano. La regla y su porqué están en design-system-src/README.md, «Esquinas
// anidadas». La usan build-tokens, build-css y build-design-system para resolver los tokens de
// radio que llevan `nest` en tokens/tokens.json, y las pruebas unitarias.

/**
 * Radio de la forma de dentro.
 *   outer: radio de la forma de fuera (R).
 *   gap:   distancia entre los dos contornos (d): el borde de fuera, si ocupa sitio, más el relleno.
 *          Los filos de Mochi son sombras interiores y no suman: ya están dentro del relleno.
 *   own:   radio propio de la forma de dentro (r₀), el que tendría suelta. Solo cuenta cuando
 *          los contornos se separan más de 1,25·R; antes no hace falta.
 */
export function nestedRadius(outer, gap, own) {
  const R = outer, d = gap;
  // 1. concéntrico: mismo centro, el hueco es igual en todo el contorno
  if (d <= R / 2) return R - d;
  // 2. nunca por debajo de la mitad del radio de fuera: más cerrada, dejan de leerse como pareja
  if (d <= 1.25 * R) return R / 2;
  if (own === undefined) throw new Error(`nestedRadius: a gap of ${d} (over 1.25 × ${R}) needs the inner shape's own radius`);
  // 3. ya separadas del todo (el doble del radio de fuera): cada una con su radio
  if (d >= 2 * R) return own;
  // y entre medias, vuelta en línea recta de R/2 a r₀ (la segunda mitad del tramo R/2…2R)
  return R / 2 + ((own - R / 2) * (d - 1.25 * R)) / (0.75 * R);
}

/**
 * Copia de tokens.json con el valor de cada radio anidado calculado. Un token anidado lleva
 * `nest: { outer, gap, own? }` en vez de `value`; cada medida es un nombre de token (de radio o
 * de espaciado), un valor en px o una lista que se suma (p. ej. ["1px", "space-1"]). Se
 * redondea al píxel. La copia sale sin `nest`, en el formato de Claude Design.
 */
export function resolveTokens(tokens) {
  const T = structuredClone(tokens);
  const known = new Map();
  for (const t of T.spacing.tokens) known.set(t.name, t.value);
  for (const t of T.radius.tokens) if (t.value !== undefined) known.set(t.name, t.value);
  const px = (v, where) => {
    if (Array.isArray(v)) return v.reduce((sum, x) => sum + px(x, where), 0);
    const raw = known.get(v) ?? v;
    const m = /^(-?\d+(?:\.\d+)?)px$/.exec(String(raw));
    if (!m) throw new Error(`${where}: "${v}" is not a radius or spacing token nor a px value`);
    return Number(m[1]);
  };
  for (const t of T.radius.tokens) {
    if (!t.nest) continue;
    const { outer, gap, own } = t.nest;
    const r = nestedRadius(px(outer, t.name), px(gap, t.name), own === undefined ? undefined : px(own, t.name));
    t.value = `${Math.round(r)}px`;
    delete t.nest;
    known.set(t.name, t.value);
  }
  return T;
}
