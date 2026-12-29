// Los muelles en manos del sistema: qué curva se le da y qué pasa al cambiar de destino en marcha.
import { test } from "node:test";
import assert from "node:assert/strict";

let clock = 0; // la línea de tiempo del documento, en ms
let raf = null;
Object.defineProperty(globalThis, "document", { value: { timeline: { get currentTime() { return clock; } } }, configurable: true });
globalThis.requestAnimationFrame = cb => ((raf = cb), 1);
globalThis.cancelAnimationFrame = () => (raf = null);
const { SystemRun } = await import("../../dist/motion/system.js");
const { Spring, springs } = await import("../../dist/motion/index.js");
const close = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= eps, `${msg}: ${a} vs ${b} (±${eps})`);

// un elemento que apunta sus animaciones; `y()` es lo que se vería ahora mismo
function fake() {
  const el = { style: {}, live: [] };
  el.animate = (frames, { duration }) => {
    const a = {
      frames, duration, startTime: null, canceled: false,
      get currentTime() { return this.startTime === null ? 0 : clock - this.startTime; },
      cancel() { this.canceled = true; el.live = el.live.filter(x => x !== this); },
    };
    el.live.push(a);
    return a;
  };
  const read = f => parseFloat(f.transform.slice(11));
  el.y = () => {
    const a = el.live.at(-1);
    if (!a || a.currentTime >= a.duration) return read(el.style);
    const at = (a.currentTime / a.duration) * (a.frames.length - 1), i = Math.floor(at);
    return read(a.frames[i]) + (at - i) * (read(a.frames[Math.min(i + 1, a.frames.length - 1)]) - read(a.frames[i]));
  };
  // el navegador la pone en marcha al pintarla
  el.painted = () => el.live.forEach(a => (a.startTime ??= clock));
  return el;
}
function setup() {
  const el = fake(), s = { y: new Spring(700, springs.morph) }, ends = [];
  const motion = { paint: ({ y }) => [[el, { transform: `translateY(${y.toFixed(2)}px)` }]] };
  const run = new SystemRun(s, () => ends.push(s.y.target));
  clock = 5000;
  raf = null;
  s.y.set(0, 10);
  run.start(motion, 10);
  return { el, s, run, motion, ends };
}

test("la animación es la curva del muelle, y lo escrito debajo es el final", () => {
  const { el, run, ends } = setup();
  const ref = new Spring(700, springs.morph);
  ref.set(0, 0);
  assert.equal(el.style.transform, "translateY(0.00px)");
  el.painted();
  const from = clock;
  for (let ms = 0; ms < 700; ms += 7) {
    clock = from + ms;
    close(el.y(), ref.value(ms / 1000), 1.5, `a los ${ms} ms`);
    close(run.read().y, ref.value(ms / 1000), 1e-6, `leído a los ${ms} ms`);
  }
  el.live[0].onfinish();
  assert.deepEqual([ends, run.active, el.live.length], [[0], false, 0]);
});

test("no cuenta hasta que se pinta: un parón antes no se come el arranque", () => {
  const { run } = setup();
  clock += 800;
  close(run.read().y, 700, 1e-9, "sigue en la salida");
});

test("al cambiar de destino sigue la curva vieja dos fotogramas y gira sin salto de posición ni de velocidad", () => {
  const { el, s, run, motion } = setup();
  el.painted();
  clock += 120;
  const old = s.y.clone(), t = run.time();
  run.redirect(motion, at => s.y.set(700, at));
  assert.equal(el.live.length, 1);
  for (let ms = 0; ms <= 33; ms++) close(run.read(t + ms / 1000).y, old.value(t + ms / 1000), 1e-6, `${ms} ms después`);
  const h = 1e-4, at = t + 0.034;
  close((run.read(at + h).y - run.read(at).y) / h, (run.read(at).y - run.read(at - h).y) / h, 25, "misma velocidad al girar");
  assert.equal(s.y.target, 700);
});

test("si la página se atasca al cambiar de destino, gira desde donde ha seguido la vieja", () => {
  const { el, s, run, motion } = setup();
  el.painted();
  clock += 60;
  const old = s.y.clone(), t = run.time();
  run.redirect(motion, at => s.y.set(700, at));
  clock += 200;
  raf();
  close(el.y(), old.value(t + 0.2), 1.5, "sin salto");
  assert.equal(el.live.length, 1);
  assert.equal(s.y.target, 700);
});

test("dos cambios antes de pintar: manda el último y se releva lo que hay en pantalla", () => {
  const { el, s, run, motion } = setup();
  el.painted();
  clock += 60;
  const old = s.y.clone(), t = run.time();
  run.redirect(motion, at => s.y.set(700, at));
  run.redirect(motion, at => s.y.set(300, at));
  clock += 200;
  raf();
  close(el.y(), old.value(t + 0.2), 1.5, "sin salto");
  assert.equal(s.y.target, 300);
});

test("dos cambios antes de pintar, cada uno de un valor, con un parón: valen los dos", () => {
  const el = fake(), s = { y: new Spring(700, springs.morph), f: new Spring(1, springs.fadeOut) };
  const motion = { paint: ({ y, f }) => [[el, { transform: `translateY(${y.toFixed(2)}px)`, opacity: f.toFixed(4) }]] };
  const run = new SystemRun(s, () => {});
  clock = 5000;
  s.y.set(0, 10);
  run.start(motion, 10);
  el.painted();
  clock += 150;
  run.redirect(motion, at => s.y.set(700, at));
  run.redirect(motion, at => s.f.set(0, at));
  clock += 80;
  raf();
  assert.deepEqual([s.y.target, s.f.target], [700, 0]);
  assert.equal(el.style.transform, "translateY(700.00px)");
});

test("sin ninguna pieza en la página no hay nada que llevar", () => {
  const s = { y: new Spring(700, springs.morph) };
  const run = new SystemRun(s, () => {});
  const el = fake(), motion = { paint: ({ y }) => [[null, { transform: `translateY(${y}px)` }]] };
  assert.equal(run.can(motion), false);
  assert.equal(run.can({ paint: ({ y }) => [[el, { transform: `translateY(${y}px)` }]] }), true);
});

test("al devolverlo a la página conserva posición, velocidad y destino, también a punto de girar", () => {
  for (const wait of [0, 20, 90]) {
    const { el, s, run, motion } = setup();
    el.painted();
    clock += 100;
    run.redirect(motion, at => s.y.set(700, at));
    clock += wait;
    const t = run.time(), h = 1e-5, y = run.read().y, v = (run.read(t + h).y - run.read(t - h).y) / (2 * h);
    run.stop(77);
    assert.equal(run.active, false);
    close(s.y.value(77), y, 1e-6, `posición, ${wait} ms`);
    close(s.y.velocity(77), v, 5, `velocidad, ${wait} ms`);
    assert.equal(s.y.target, 700);
  }
});

test("termina en cuanto no queda nada que ver, y si no hay nada que mover, al momento", () => {
  const { el, s, run, ends } = setup();
  run.stop(0);
  s.y.jump(0, 0);
  s.y.set(700, 0);
  run.start({ paint: ({ y }) => [[el, { transform: `translateY(${y.toFixed(2)}px)` }]], done: ({ y }) => y >= 699.5 }, 0);
  assert.ok(el.live[0].duration < 700, `${el.live[0].duration} ms`);
  run.stop(0);
  s.y.jump(5, 0);
  s.y.set(5.001, 0);
  const n = ends.length;
  run.start({ paint: ({ y }) => [[el, { transform: `translateY(${y.toFixed(2)}px)` }]] }, 0);
  assert.deepEqual([run.active, ends.length], [false, n + 1]);
});
