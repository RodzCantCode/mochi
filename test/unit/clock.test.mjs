// El reloj de los muelles: un parón de la pantalla no se come el arranque de una animación.
import { test } from "node:test";
import assert from "node:assert/strict";

let wall = 1000;
let queue = new Map(), id = 0;
Object.defineProperty(globalThis, "performance", { value: { now: () => wall }, configurable: true });
globalThis.requestAnimationFrame = cb => (queue.set(++id, cb), id);
globalThis.cancelAnimationFrame = i => queue.delete(i);
const { now, requestFrame, cancelFrame } = await import("../../dist/motion/clock.js");
const { Spring, springs } = await import("../../dist/motion/index.js");
const frame = ms => { wall += ms; const q = [...queue.values()]; queue = new Map(); q.forEach(f => f()); };
const close = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= eps, `${msg}: ${a} vs ${b}`);
// anima un muelle con estos huecos entre fotogramas y devuelve lo que se pinta en cada uno
const run = (config, gaps) => {
  const s = new Spring(1, config), out = [];
  s.set(0, now());
  const tick = () => { out.push(s.value(now())); again = requestFrame(tick); };
  let again = requestFrame(tick);
  gaps.forEach(frame);
  cancelFrame(again);
  return out;
};

test("en reposo cuenta el tiempo real", () => {
  const a = now();
  wall += 5000;
  close(now() - a, 5, 1e-9, "5 s parado");
});

test("a 60, 30 y 120 fotogramas por segundo va a su velocidad", () => {
  for (const ms of [1000 / 60, 1000 / 30, 1000 / 120]) {
    const a = now(), n = 30;
    const out = run(springs.morph, Array(n).fill(ms));
    assert.equal(out.length, n);
    close(now() - a, (n * ms) / 1000, 1e-6, `${ms} ms`);
  }
});

test("un parón de 400 ms al empezar cuenta como un fotograma: el fundido se ve", () => {
  const smooth = run(springs.fadeOut, [16.7, 16.7, 16.7]);
  const stalled = run(springs.fadeOut, [400, 16.7, 16.7]);
  smooth.forEach((v, i) => close(stalled[i], v, 0.01, `fotograma ${i}`));
  assert.ok(stalled[0] > 0.75, `el primero sigue viéndose: ${stalled[0]}`);
});

test("un parón a mitad (el teclado llega después del primer fotograma) tampoco salta", () => {
  const out = run(springs.fadeOut, [16.7, 400, 16.7]);
  assert.ok(out[0] - out[1] < 0.35, `${out}`);
});

test("redirigir un muelle justo después de un parón no lo deja esperando", () => {
  const s = new Spring(1, springs.fadeOut);
  s.set(0, now());
  let seen, r = requestFrame(() => {});
  wall += 400;
  s.set(1, now()); // un toque atendido antes del siguiente fotograma
  requestFrame(() => { seen = now(); });
  frame(16);
  assert.ok(s.value(seen) > 0 && now() === seen, "el reloj no va hacia atrás");
  assert.ok(s.isSettled(seen + 1), "llega");
  void r;
});

test("un aparato que siempre va lento no eterniza la animación", () => {
  const a = now();
  run(springs.morph, Array(20).fill(60));
  assert.ok(now() - a > 0.6, `en 1,2 s reales avanza ${now() - a}`);
});

test("un parón con el reloj leído muchas veces (una pantalla que monta cien piezas) tampoco cuenta", () => {
  let seen;
  requestFrame(() => {});
  frame(16);
  const a = now();
  requestFrame(() => { seen = now(); });
  for (let i = 0; i < 100; i++) { wall += 3; now(); }
  frame(0);
  assert.ok(seen - a < 0.02, `300 ms congelada: avanza ${seen - a}`);
});

test("a 30 por segundo con temblor va a su velocidad", () => {
  const a = now(), gaps = Array.from({ length: 30 }, (_, i) => (i % 2 ? 30 : 37));
  run(springs.morph, gaps);
  close(now() - a, 1.005, 1e-6, "1 s");
});

test("anular un fotograma desde dentro de él no descuenta otro", () => {
  let id = 0;
  id = requestFrame(() => cancelFrame(id));
  const other = requestFrame(() => {});
  frame(16);
  const a = now();
  wall += 1000;
  close(now() - a, 1, 1e-9, "ya en reposo, cuenta el tiempo real");
  void other;
});
