"use client";
// Anima varios valores con muelles y escribe cada fotograma directamente en el DOM
// (a través de `onFrame`), sin volver a renderizar React en cada fotograma. Con `system`, los lleva el
// sistema a los fotogramas que dé la pantalla (ver system.ts), y `onFrame` solo se llama al colocarlos
// sin animar, al terminar y cuando no puede llevarlos él.
import { useRef } from "react";
import { cancelFrame, now, requestFrame } from "./clock.js";
import { Spring, type SpringConfig } from "./spring.js";
import { SystemRun, systemCan, type SystemMotion } from "./system.js";
import { prefersReducedMotion } from "./reducedMotion.js";
import { useIsoLayoutEffect } from "../internal/useIsoLayoutEffect.js";

export type SpringValues<K extends string> = { [P in K]: number };
export interface SpringPlan {
  config: SpringConfig;
  /** Segundos de espera antes de arrancar. */
  delay?: number;
}
/** Un muelle para todo, o uno por valor y cambio (p. ej. el borde que va delante y el que va detrás). */
export type SpringConfigFor<K extends string> = SpringConfig | ((key: K, from: number, to: number) => SpringConfig | SpringPlan);

export { now };

export interface SpringsHandle<K extends string> {
  springs: { [P in K]: Spring };
  /** Arranca el bucle tras cambiar muelles a mano (p. ej. en un gestor de arrastre). */
  kick: () => void;
  /** Valores actuales. */
  read: () => SpringValues<K>;
  /**
   * Con `system`: antes de cambiar los muelles a mano, los devuelve a la página. Sin esto, lo que se
   * escribiera quedaría por debajo de lo que mueve el sistema.
   */
  take: () => void;
  /** Vuelve a pintar donde esté: ha cambiado algo de lo que usa `onFrame` que no es un muelle. */
  repaint: () => void;
}

interface State<K extends string> {
  springs: { [P in K]: Spring };
  raf: number;
  onFrame: (v: SpringValues<K>) => void;
  system: SystemMotion<K> | undefined;
  run: SystemRun<K>;
  mounted: boolean;
}

export function useSprings<K extends string>(
  targets: SpringValues<K>,
  config: SpringConfigFor<K>,
  onFrame: (values: SpringValues<K>) => void,
  options: { immediate?: boolean; from?: Partial<SpringValues<K>>; system?: SystemMotion<K> } = {},
): SpringsHandle<K> {
  const ref = useRef<State<K> | null>(null);
  const handleRef = useRef<SpringsHandle<K> | null>(null);
  const keys = Object.keys(targets) as K[];

  if (!ref.current) {
    const cfg0 = typeof config === "function" ? undefined : config;
    const springs = {} as { [P in K]: Spring };
    for (const k of keys) {
      const start = options.from?.[k] ?? targets[k];
      springs[k] = new Spring(Number.isFinite(start) ? start : 0, cfg0 ?? { response: 0.42, damping: 0.86 });
    }
    const run = new SystemRun<K>(springs, () => ref.current!.onFrame(run.read(0)));
    ref.current = { springs, raf: 0, onFrame, system: undefined, run, mounted: false };
  }
  const st = ref.current;
  st.onFrame = onFrame;
  st.system = options.system;

  if (!handleRef.current) {
    const read = () => {
      if (st.run.active) return st.run.read();
      const t = now();
      const out = {} as SpringValues<K>;
      for (const k of Object.keys(st.springs) as K[]) out[k] = st.springs[k].value(t);
      return out;
    };
    const tick = () => {
      const t = now();
      const out = {} as SpringValues<K>;
      let settled = true;
      for (const k of Object.keys(st.springs) as K[]) {
        const sp = st.springs[k];
        if (sp.isSettled(t)) out[k] = sp.target;
        else {
          out[k] = sp.value(t);
          settled = false;
        }
      }
      st.onFrame(out);
      st.raf = settled ? 0 : requestFrame(tick);
    };
    const kick = () => {
      if (typeof window === "undefined") return;
      if (st.run.active) return;
      const t = now();
      if (systemReady(st) && Object.values<Spring>(st.springs).some(s => !s.isSettled(t))) {
        cancelFrame(st.raf);
        st.raf = 0;
        st.run.start(st.system!, t);
      } else if (!st.raf) st.raf = requestFrame(tick);
    };
    const take = () => {
      if (!st.run.active) return;
      st.run.stop(now());
      st.onFrame(read());
    };
    const repaint = () => {
      if (st.run.active && systemReady(st)) st.run.repaint(st.system!);
      else st.onFrame(read());
    };
    handleRef.current = { springs: st.springs, kick, read, take, repaint };
  }
  const handle = handleRef.current;

  useIsoLayoutEffect(() => {
    // un destino que no es un número (p. ej. 0/0) no mueve nada: un muelle que lo recibiera se
    // quedaría en NaN para siempre, sin asentarse y pidiendo fotogramas sin fin
    const moved = keys.filter(k => Number.isFinite(targets[k]) && (!st.mounted || st.springs[k].target !== targets[k]));
    const changed = !st.mounted || moved.length > 0;
    st.mounted = true;
    if (!changed) return;
    const reduce = options.immediate || prefersReducedMotion();
    const change = (t: number) => {
      for (const k of moved) {
        const sp = st.springs[k];
        const to = targets[k];
        const from = sp.value(t);
        if (reduce || !Number.isFinite(from)) {
          sp.jump(to, t);
          continue;
        }
        const plan = typeof config === "function" ? config(k, from, to) : config;
        const p: SpringPlan = "config" in plan ? plan : { config: plan };
        if (from === to && sp.isSettled(t)) sp.jump(to, t);
        else sp.set(to, t, p.config, p.delay ?? 0);
      }
    };
    const system = !reduce && systemReady(st) && !st.system!.still?.some(k => moved.includes(k) && st.springs[k].target !== targets[k]);
    if (system && st.run.active) {
      st.run.redirect(st.system!, change);
      return;
    }
    // a la página: sigue por donde lo llevara el sistema
    st.run.stop(now());
    change(now());
    // si puede ser, lo mueve el sistema desde aquí; si no, primer fotograma ya, antes de pintar, y el
    // resto en el bucle
    if (system) handle.kick();
    if (!st.run.active) {
      st.onFrame(handle.read());
      handle.kick();
    }
  });

  useIsoLayoutEffect(() => {
    // al (re)montar sigue animando lo que quedara a medias (StrictMode desmonta y monta en desarrollo)
    handle.kick();
    return () => {
      st.run.stop(now());
      cancelFrame(st.raf);
      st.raf = 0;
    };
  }, []);

  return handle;
}

/** Si el movimiento puede llevarlo el sistema tal como están las cosas. */
function systemReady<K extends string>(st: State<K>): boolean {
  const m = st.system;
  if (!m || !systemCan() || m.ready?.() === false || !st.run.can(m)) return false;
  if (!m.still) return true;
  const t = st.run.active ? st.run.time() : now();
  return m.still.every(k => st.springs[k].isSettled(t));
}
