// Los muelles, en manos del sistema. En vez de escribir un estilo por fotograma, se calcula el
// movimiento entero por adelantado y se le da al navegador (`element.animate`): lo mueve él, a los
// fotogramas que dé la pantalla (en el iPhone, 120, y 60 en ahorro de energía; a lo que escribe la
// página solo le deja la mitad), y sigue aunque la página se atasque.
//
// Solo vale para lo que el sistema sabe mover sin la página: `transform`, `opacity` y `filter: blur()`.
// Lo que además cambia de tamaño o se recorta se queda en la página entero: a medias, si se atasca,
// una parte seguiría y la otra no.
import type { Spring } from "./spring.js";

export interface SystemStyle {
  transform?: string;
  opacity?: string;
  filter?: string;
}
type Values<K extends string> = { [P in K]: number };

export interface SystemMotion<K extends string> {
  /**
   * El aspecto de cada pieza con esos valores: siempre las mismas piezas y las mismas propiedades.
   * Con `rest`, el que se queda escrito al terminar (ahí `""` quita la propiedad).
   */
  paint: (values: Values<K>, rest: boolean) => readonly (readonly [Element | null | undefined, SystemStyle])[];
  /** Si ahora mismo puede llevarlo el sistema (p. ej. no mientras se arrastra). */
  ready?: () => boolean;
  /** Valores que solo puede tener quietos: si cambian, el movimiento entero va en la página. */
  still?: readonly K[];
  /** Ya no queda nada que ver (p. ej. al irse): termina ahí sin esperar a que se asiente. */
  done?: (values: Values<K>) => boolean;
}

/** Fotogramas calculados por segundo: los de una pantalla de 120. */
const STEP = 1 / 120;
const MAX = 480;
/**
 * Al cambiar de destino en marcha, el iPhone tarda unos dos fotogramas en enseñar la orden nueva y
 * mientras tanto sigue con la vieja. La nueva empieza repitiendo ese trozo y gira después: si girase ya,
 * al relevarse daría un salto hacia atrás.
 */
const LEAD = 0.034;

/** La curva que llevaba un valor, hasta que gira (`at`). */
interface Turn {
  at: number;
  value: (t: number) => number;
  velocity: (t: number) => number;
}

const frameTime = () => Number(document.timeline.currentTime ?? 0) / 1000;

export class SystemRun<K extends string> {
  private anims: Animation[] = [];
  private base = 0; // la hora de los muelles cuando la animación marca 0
  private turns = new Map<K, Turn>();
  private raf = 0;
  /** Lo que hay en pantalla mientras no se pinta un cambio de destino, desde cuándo, y lo que se ha cambiado. */
  private shown: {
    curves: (readonly [K, Spring, Turn | undefined])[];
    t: number;
    asked: number;
    changes: ((t: number) => void)[];
  } | null = null;

  /** `onEnd`: ha terminado. Los muelles quedan parados en su destino. */
  constructor(
    private springs: { [P in K]: Spring },
    private onEnd: () => void,
  ) {}

  get active(): boolean {
    return this.anims.length > 0;
  }

  /** La hora de los muelles: mientras los lleva el sistema no es la de la página (`now()`). */
  time(): number {
    return this.base + Number(this.anims[0]?.currentTime ?? 0) / 1000;
  }

  read(t = this.time()): Values<K> {
    const out = {} as Values<K>;
    for (const k of this.keys()) {
      const turn = this.turns.get(k);
      out[k] = turn && t < turn.at ? turn.value(t) : this.springs[k].value(t);
    }
    return out;
  }

  /** Si hay algo en la página que llevar: sin ninguna pieza (aún no se ha pintado), cuenta la página. */
  can(motion: SystemMotion<K>): boolean {
    const v = {} as Values<K>;
    for (const k of this.keys()) v[k] = this.springs[k].target;
    return motion.paint(v, false).some(([el]) => el);
  }

  /** Sale del reposo, o sigue lo que llevaba la página: los muelles están en la hora `t`. */
  start(motion: SystemMotion<K>, t: number): void {
    this.turns.clear();
    this.launch(motion, t, false);
  }

  /** Cambia los destinos en marcha. `change` los cambia a la hora que recibe. */
  redirect(motion: SystemMotion<K>, change: (t: number) => void): void {
    // aún no se ha pintado: en pantalla no hay nada que relevar
    if (this.pending()) {
      const t = this.time();
      this.settleTurns(t);
      change(t);
      this.launch(motion, t, false);
      return;
    }
    const t = this.time();
    // dos cambios en el mismo fotograma: en pantalla sigue lo de antes del primero
    const shown = this.shown ?? {
      curves: this.keys().map(k => [k, this.springs[k].clone(), this.turns.get(k)] as const),
      t,
      asked: frameTime(),
      changes: [],
    };
    shown.changes.push(change);
    this.turn(t, change);
    this.launch(motion, t, true);
    if (!this.active) return;
    this.shown = shown;
    // si la página se atasca antes de pintarlo, en pantalla la vieja ha seguido: se gira desde donde va
    this.raf = requestAnimationFrame(() => {
      this.raf = 0;
      this.shown = null;
      const late = frameTime() - shown.asked;
      if (late <= LEAD) return;
      this.turns.clear();
      for (const [k, spring, turn] of shown.curves) {
        this.springs[k].copy(spring);
        if (turn) this.turns.set(k, turn);
      }
      // todos, y no solo el último: cada uno cambia sus valores
      this.turn(shown.t + late, at => shown.changes.forEach(c => c(at)));
      this.launch(motion, shown.t + late, true);
    });
  }

  /** Mismo movimiento con otras medidas (cambió la ventana, p. ej.). */
  repaint(motion: SystemMotion<K>): void {
    this.launch(motion, this.time(), !this.pending());
  }

  /** Lo devuelve a la página, que va por la hora `t`: los muelles siguen con lo que llevaban. */
  stop(t: number): void {
    if (!this.active) return;
    const at = this.time();
    this.settleTurns(at);
    for (const k of this.keys()) this.springs[k].shift(t - at);
    this.clear();
  }

  private keys(): K[] {
    return Object.keys(this.springs) as K[];
  }

  private pending(): boolean {
    return this.anims[0]?.startTime === null;
  }

  private turn(t: number, change: (t: number) => void) {
    const at = t + LEAD;
    for (const k of this.keys()) {
      const old = this.turns.get(k);
      const curve = this.springs[k].clone();
      const pick = <T>(tt: number, a: (o: Turn) => T, b: () => T) => (old && tt < old.at ? a(old) : b());
      this.turns.set(k, {
        at,
        value: tt => pick(tt, o => o.value(tt), () => curve.value(tt)),
        velocity: tt => pick(tt, o => o.velocity(tt), () => curve.velocity(tt)),
      });
    }
    change(at);
  }

  /** Los que estaban a punto de girar giran ya, con la posición y la velocidad que llevan. */
  private settleTurns(t: number) {
    for (const [k, turn] of this.turns) {
      if (t >= turn.at) continue;
      const s = this.springs[k], to = s.target;
      s.setState(turn.value(t), turn.velocity(t), t);
      s.set(to, t);
    }
    this.turns.clear();
  }

  private launch(motion: SystemMotion<K>, t: number, moving: boolean) {
    const keys = this.keys();
    const settled = (tt: number) => keys.every(k => tt >= (this.turns.get(k)?.at ?? -Infinity) && this.springs[k].isSettled(tt));
    const end = {} as Values<K>;
    for (const k of keys) end[k] = this.springs[k].target;

    const frames: ReturnType<SystemMotion<K>["paint"]>[] = [];
    for (let n = 0; n < MAX; n++) {
      const v = this.read(t + n * STEP);
      if (settled(t + n * STEP) || motion.done?.(v)) break;
      frames.push(motion.paint(v, false));
    }
    const last = motion.paint(end, false);
    // los del final que ya se ven como el último sobran
    const same = (f: typeof last) => f.every(([, s], i) => (Object.keys(s) as (keyof SystemStyle)[]).every(p => s[p] === last[i]![1][p]));
    while (frames.length && same(frames[frames.length - 1]!)) frames.pop();
    frames.push(last);

    const old = this.anims;
    this.forget();
    this.base = t;
    this.anims = [];
    if (frames.length > 1) {
      const rest = motion.paint(end, true);
      last.forEach(([el], i) => {
        if (!el) return;
        Object.assign((el as HTMLElement).style, rest[i]![1]);
        this.anims.push(el.animate(frames.map(f => f[i]![1] as Keyframe), { duration: (frames.length - 1) * STEP * 1000 }));
      });
    }
    // en marcha, la nueva empieza donde iba la vieja y no cuando se llegue a pintar
    if (moving) for (const a of this.anims) a.startTime = document.timeline.currentTime;
    for (const a of old) a.cancel();
    const first = this.anims[0];
    if (!first) this.end();
    else first.onfinish = () => this.anims[0] === first && this.end();
  }

  private forget() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.shown = null;
  }

  private end() {
    for (const k of this.keys()) this.springs[k].jump(this.springs[k].target, 0);
    this.clear();
    this.onEnd();
  }

  private clear() {
    const old = this.anims;
    this.anims = [];
    this.turns.clear();
    this.forget();
    for (const a of old) a.cancel();
  }
}

/** Si el navegador puede llevarlo (un entorno de pruebas sin `animate` no puede). */
export const systemCan = (): boolean =>
  typeof Element !== "undefined" && typeof Element.prototype.animate === "function" && document.timeline?.currentTime != null;
