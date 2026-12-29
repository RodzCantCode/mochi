// Genera, desde tokens/tokens.json y tokens/motion.json (la fuente única):
//   src/styles/tokens.css  variables CSS --mochi-* con tema claro y oscuro, y curvas de los muelles
//   src/tokens.ts          los mismos valores para JavaScript (web hoy, móvil mañana)
// No edites esos dos archivos a mano: cambia los JSON y ejecuta `npm run tokens`.
import { readFileSync, writeFileSync } from "node:fs";
import { resolveTokens } from "./nested-radius.mjs";

// los radios anidados (los que llevan `nest`) salen calculados: ver scripts/nested-radius.mjs
const T = resolveTokens(JSON.parse(readFileSync("tokens/tokens.json", "utf8")));
const M = JSON.parse(readFileSync("tokens/motion.json", "utf8"));
const HEAD = "Generado por scripts/build-tokens.mjs desde tokens/*.json. No editar a mano.";

const themes = T.color.themes.map(t => t.id);
const first = themes[0];
const colorOf = (tok, theme) => (typeof tok.value === "string" ? tok.value : tok.value[theme] ?? tok.value[first]);

// alias "{otro-token}" → var(--mochi-otro-token)
const cssColor = v => v.replace(/^\{([^}]+)\}$/, "var(--mochi-$1)");

// Next.js con el paquete `geist` define --font-geist-sans / --font-geist-mono: se usan si existen
const family = (key, v) => {
  const nextVar = key === "sans" ? "--font-geist-sans" : key === "mono" ? "--font-geist-mono" : null;
  return nextVar ? v.replace(/^"Geist( Mono)?"/, m => `var(${nextVar}, ${m})`) : v;
};

// --- muelles → curvas CSS ----------------------------------------------------------------
function step(t, { response, damping }) {
  const w0 = (2 * Math.PI) / response;
  if (damping >= 1) { const u = w0 * t; return 1 - Math.exp(-u) * (1 + u); }
  const wd = w0 * Math.sqrt(1 - damping * damping);
  const e = Math.exp(-damping * w0 * t);
  return 1 - e * (Math.cos(wd * t) + ((damping * w0) / wd) * Math.sin(wd * t));
}
function settleTime(s) {
  // primer instante a partir del cual se queda para siempre a menos de 0,1 % del destino
  let last = 0;
  for (let t = 0; t < 4; t += 0.001) if (Math.abs(1 - step(t, s)) > 0.001) last = t;
  return last + 0.001;
}
// La curva es la cubic-bezier() que más se parece al muelle (a menos de un 2,5 % del recorrido), y no una
// linear() con sus puntos exactos: el iPhone solo mueve por su cuenta, a 120 fotogramas, las que
// entiende su sistema, y linear() no es una de ellas (se queda en 60 y se para si la página se atasca).
function bezier([x1, y1, x2, y2], x) {
  const at = (u, a, b) => 3 * u * (1 - u) ** 2 * a + 3 * u * u * (1 - u) * b + u ** 3;
  let lo = 0, hi = 1;
  for (let i = 0; i < 24; i++) {
    const u = (lo + hi) / 2;
    if (at(u, x1, x2) < x) lo = u;
    else hi = u;
  }
  return at((lo + hi) / 2, y1, y2);
}
function easing(name, s) {
  const d = settleTime(s);
  const goal = Array.from({ length: 59 }, (_, i) => step(((i + 1) / 60) * d, s));
  const error = p => Math.max(...goal.map((g, i) => Math.abs(bezier(p, (i + 1) / 60) - g)));
  // búsqueda a tientas, cada vez más cerca, con un azar que sale siempre igual
  let seed = 1;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647 - 0.5;
  let best = [0.25, 0.3, 0.06, 1.12], err = error(best);
  for (let size = 0.2; size > 0.0005; size *= 0.8)
    for (let n = 0; n < 120; n++) {
      const p = best.map((v, i) => (i % 2 ? v + random() * size : Math.min(1, Math.max(0, v + random() * size))));
      const e = error(p);
      if (e < err) [best, err] = [p, e];
    }
  if (err > 0.025) throw new Error(`La curva de ${name} se aparta un ${(err * 100).toFixed(1)} % de su muelle`);
  return { css: `cubic-bezier(${best.map(v => +v.toFixed(3)).join(", ")})`, ms: Math.round(d * 1000) };
}

// --- CSS -------------------------------------------------------------------------------
const lines = [];
const decl = (k, v) => `  --mochi-${k}: ${v};`;
const colorBlock = theme => T.color.tokens.map(tok => decl(tok.name, cssColor(colorOf(tok, theme))));

lines.push(`/* ${HEAD} */`, "");
lines.push(":root,", '[data-theme="light"] {', "  color-scheme: light;", ...colorBlock("light"), "}", "");
lines.push('[data-theme="dark"] {', "  color-scheme: dark;", ...colorBlock("dark"), "}", "");
lines.push("/* data-theme=\"system\": sigue la preferencia del sistema operativo */");
lines.push('[data-theme="system"] {', "  color-scheme: light;", ...colorBlock("light"), "}");
lines.push("@media (prefers-color-scheme: dark) {", '  [data-theme="system"] {', "    color-scheme: dark;",
  ...colorBlock("dark").map(l => "  " + l), "  }", "}", "");

lines.push(":root {");
for (const [k, v] of Object.entries(T.type.families)) lines.push(decl(`font-${k}`, family(k, v)));
for (const g of T.type.groups)
  for (const s of g.styles)
    lines.push(decl(`text-${s.name}`, `${s.fontWeight} ${s.fontSize}/${s.lineHeight} var(--mochi-font-${g.family})`));
for (const fam of ["spacing", "radius", "shadow"]) for (const tok of T[fam].tokens) lines.push(decl(tok.name, tok.value));
const kebab = s => s.replace(/[A-Z]/g, c => "-" + c.toLowerCase());
for (const [name, s] of Object.entries(M.springs)) {
  const { css, ms } = easing(name, s);
  lines.push(decl(`ease-${kebab(name)}`, css), decl(`duration-${kebab(name)}`, `${ms}ms`));
}
lines.push("}", "");
writeFileSync("src/styles/tokens.css", lines.join("\n"));

// --- TypeScript ------------------------------------------------------------------------
const colors = Object.fromEntries(themes.map(th => [th, Object.fromEntries(T.color.tokens.map(tok => [tok.name, colorOf(tok, th)]))]));
const text = Object.fromEntries(T.type.groups.flatMap(g => g.styles.map(s => [s.name, { family: g.family, fontSize: s.fontSize, lineHeight: s.lineHeight, fontWeight: s.fontWeight }])));
const list = fam => Object.fromEntries(T[fam].tokens.map(t => [t.name, t.value]));
const springs = Object.fromEntries(Object.entries(M.springs).map(([k, s]) => [k, { response: s.response, damping: s.damping }]));
const ts = `// ${HEAD}
export const colors = ${JSON.stringify(colors, null, 2)} as const;
export const fontFamilies = ${JSON.stringify(T.type.families, null, 2)} as const;
export const text = ${JSON.stringify(text, null, 2)} as const;
export const space = ${JSON.stringify(list("spacing"), null, 2)} as const;
export const radius = ${JSON.stringify(list("radius"), null, 2)} as const;
export const shadow = ${JSON.stringify(list("shadow"), null, 2)} as const;
export const springs = ${JSON.stringify(springs, null, 2)} as const;
export const swap = ${JSON.stringify({ enterDelay: M.swap.enterDelay, blur: M.swap.blur, enterScale: M.swap.enterScale }, null, 2)} as const;
export type ThemeName = keyof typeof colors;
export type ColorToken = keyof (typeof colors)["light"];
export type SpringName = keyof typeof springs;
`;
writeFileSync("src/tokens.ts", ts);
console.log(`tokens: ${T.color.tokens.length} colores × ${themes.length} temas, ${Object.keys(M.springs).length} muelles → src/styles/tokens.css, src/tokens.ts`);
