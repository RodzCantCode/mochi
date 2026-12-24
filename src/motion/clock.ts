// El reloj de los muelles. Mientras algo se anima, el tiempo que la pantalla ha estado congelada
// (el iPhone sacando el teclado, una pantalla pesada que se monta) no cuenta: la animación espera
// y sigue por donde iba. Con el reloj de la pared, el primer fotograma tras el parón ya iba por la
// mitad o por el final, y lo que tenía que desvanecerse desaparecía de golpe.
//
// El parón se mide entre fotogramas, no entre lecturas: una pantalla que monta cien piezas de Mochi
// lee el reloj cien veces mientras está congelada.

/** Un fotograma que tarda más que esto es un parón. A 30 por segundo son 33 ms, y tiemblan. */
const LONG = 0.045;
/** Lo que cuenta un parón suelto: un fotograma. */
const FRAME = 1 / 60;

/** Reloj de la pared, en segundos: para medir gestos (la velocidad del dedo), no para muelles. */
export const wallNow = (): number => (typeof performance !== "undefined" ? performance.now() : Date.now()) / 1000;

let clock = 0; // lo que marcaba en `wall`: el último fotograma o, en reposo, la última lectura
let wall: number | null = null;
let stalled = false;
let running = false;
let lastFrame = NaN;
const pending = new Set<number>();

/** Reloj de los muelles, en segundos. Todo lo que toca un muelle a mano usa este. */
export function now(): number {
  const t = wallNow();
  if (wall === null) clock = wall = t;
  const dt = Math.max(0, t - wall);
  // entre dos fotogramas avanza como mucho uno: si es un parón, ya se verá en el siguiente
  if (running || pending.size) return clock + Math.min(dt, FRAME);
  wall = t;
  return (clock += dt);
}

function onFrame(id: number) {
  // varios bucles en el mismo fotograma: ya está contado
  if (id === lastFrame) return;
  lastFrame = id;
  const t = wallNow();
  const dt = Math.max(0, t - wall!);
  const long = dt > LONG;
  // varios seguidos no son un parón sino un aparato que no da para más: cuentan más, para que la
  // animación no se eternice
  clock += long ? (stalled ? LONG : FRAME) : dt;
  stalled = long;
  wall = t;
}

/** `requestAnimationFrame` para los muelles: mientras haya alguno pedido, los parones no cuentan. */
export function requestFrame(cb: () => void): number {
  if (!running && !pending.size) {
    now(); // lo que haya pasado hasta aquí en reposo sí cuenta
    stalled = false;
  }
  const id = requestAnimationFrame(time => {
    onFrame(time ?? NaN);
    pending.delete(id);
    running = true;
    try {
      cb();
    } finally {
      running = false;
    }
  });
  pending.add(id);
  return id;
}

export function cancelFrame(id: number): void {
  if (!id) return;
  cancelAnimationFrame(id);
  if (!pending.has(id)) return;
  // el último: lo que llevara congelado tampoco cuenta al volver al reposo
  const t = now();
  pending.delete(id);
  if (!running && !pending.size) {
    clock = t;
    wall = wallNow();
  }
}
