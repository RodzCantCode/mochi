// Esquinas anidadas: la cuenta del radio de dentro y los tokens que salen de ella.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { nestedRadius, resolveTokens } from "../../scripts/nested-radius.mjs";
import { radius } from "../../dist/tokens.js";

test("los números del vídeo (tarjeta de radio 12)", () => {
  // paso 1: concéntrico, radio de fuera menos relleno
  assert.equal(nestedRadius(12, 4), 8);
  // paso 2: un filo de 1 px que ocupa sitio también cuenta
  assert.equal(nestedRadius(12, 1 + 4), 7);
  // paso 3: nunca por debajo de la mitad (6), hasta 1,25 · 12 = 15
  assert.equal(nestedRadius(12, 9), 6);
  assert.equal(nestedRadius(12, 11), 6);
  assert.equal(nestedRadius(12, 15, 12), 6);
  // y vuelve en línea recta al radio propio, al que llega al doble del radio de fuera
  assert.ok(Math.abs(nestedRadius(12, 19, 12) - 8.67) < 0.01);
  assert.equal(nestedRadius(12, 24, 12), 12);
  assert.equal(nestedRadius(12, 40, 12), 12);
});

test("sin saltos entre un tramo y otro", () => {
  const e = 1e-6;
  for (const R of [12, 22, 32])
    for (const own of [4, R, 2 * R])
      for (const at of [R / 2, 1.25 * R, 2 * R])
        assert.ok(Math.abs(nestedRadius(R, at - e, own) - nestedRadius(R, at + e, own)) < 1e-3, `R=${R} own=${own} d=${at}`);
});

test("dos píldoras una dentro de otra ya son concéntricas", () => {
  // pestañas: pista de 44 (radio 22) y el indicador a 4 px, de 36 (radio 18)
  assert.equal(nestedRadius(22, 4), 36 / 2);
  // aviso con acción: píldora de 52 y botón de 36 a 8 px
  assert.equal(nestedRadius(26, 8), 36 / 2);
});

test("más allá de 1,25 · R hace falta el radio propio", () => {
  assert.throws(() => nestedRadius(12, 16), /own radius/);
});

test("los tokens anidados salen calculados de los que nombran", () => {
  const source = JSON.parse(readFileSync("tokens/tokens.json", "utf8"));
  const nested = source.radius.tokens.filter(t => t.nest);
  assert.ok(nested.length > 0);
  const px = n => parseFloat(source.spacing.tokens.find(t => t.name === n)?.value ?? source.radius.tokens.find(t => t.name === n)?.value ?? n);
  const resolved = resolveTokens(source);
  for (const t of nested) {
    const expected = `${Math.round(nestedRadius(px(t.nest.outer), px(t.nest.gap), t.nest.own === undefined ? undefined : px(t.nest.own)))}px`;
    const out = resolved.radius.tokens.find(x => x.name === t.name);
    assert.equal(out.value, expected, t.name);
    assert.equal(out.nest, undefined, `${t.name}: la copia resuelta va sin «nest»`);
    // y llegan tal cual al paquete
    assert.equal(radius[t.name], expected, `${t.name} en mochi-ui/tokens`);
  }
  assert.equal(radius["radius-row"], "14px");
});

test("el tokens.json del paquete lleva los valores calculados", () => {
  const dist = JSON.parse(readFileSync("dist/tokens.json", "utf8"));
  for (const t of dist.radius.tokens) assert.match(t.value, /^\d+px$/, t.name);
});
