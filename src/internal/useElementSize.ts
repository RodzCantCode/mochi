import { useRef, useState } from "react";
import { useIsoLayoutEffect } from "./useIsoLayoutEffect.js";

/**
 * Tamaño de la caja de un elemento (sin transformaciones), actualizado con ResizeObserver. React lo
 * dibuja cuando le toque; quien tenga que moverse en este mismo fotograma se entera antes con
 * `onResize`, que recibe el alto con decimales (redondeado, lo que va pegado al borde temblaría).
 */
export function useElementSize(el: HTMLElement | null, onResize?: (height: number) => void): { width: number; height: number } | null {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const cb = useRef(onResize);
  cb.current = onResize;
  useIsoLayoutEffect(() => {
    if (!el) return;
    const read = () => {
      const width = el.offsetWidth, height = el.offsetHeight;
      setSize(prev => (prev && prev.width === width && prev.height === height ? prev : { width, height }));
    };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(entries => {
      // un aviso anterior puede haberle cambiado el alto (un AutoHeight que lo sujeta): el medido ya no vale
      const now = el.offsetHeight, seen = entries.at(-1)?.borderBoxSize?.[0]?.blockSize ?? now;
      cb.current?.(Math.abs(seen - now) < 1 ? seen : now);
      read();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);
  return size;
}

/**
 * Alto de un elemento, medido tras cada render (antes de pintar) y cuando cambia solo (una
 * imagen que carga, una fuente). Así quien anima su altura parte siempre de la buena, sin un
 * fotograma con el alto nuevo antes de empezar.
 */
export function useLiveHeight(el: HTMLElement | null, onResize?: (height: number) => void): number | null {
  const [h, setH] = useState<number | null>(null);
  const last = useRef<number | null>(null);
  const cb = useRef(onResize);
  cb.current = onResize;
  useIsoLayoutEffect(() => {
    if (!el) return;
    const v = el.offsetHeight;
    if (v === last.current) return;
    last.current = v;
    setH(v);
  });
  useIsoLayoutEffect(() => {
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      const v = el.offsetHeight;
      if (v === last.current) return;
      // cambió sin render de React (una imagen, un hijo con su estado): React pintará el alto
      // nuevo más tarde, así que quien anima se entera ya, antes de este fotograma
      cb.current?.(v);
      last.current = v;
      setH(v);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);
  return h;
}

/**
 * Marca de «un muelle está moviendo mi alto» (un desplegable que se abre, un AutoHeight que se
 * adapta). Un AutoHeight de fuera que la ve dentro sigue ese crecimiento al momento en vez de
 * animarlo otra vez: un segundo muelle iría detrás y recortaría lo de dentro (esquinas y sombras).
 * Una ventana (Dialog) hace lo mismo.
 */
export const SIZING_ATTR = "data-mochi-sizing";
const sizedFrom = new WeakMap<HTMLElement, number>();
/** Alto escrito de un elemento, con decimales y sin transformaciones. */
const heightOf = (el: HTMLElement) => parseFloat(getComputedStyle(el).height) || 0;
export function markSizing(el: HTMLElement, on: boolean) {
  if (on === el.hasAttribute(SIZING_ATTR)) return;
  if (on) {
    el.setAttribute(SIZING_ATTR, "");
    // al marcarse aún tiene el alto del que parte: su primer fotograma se escribe antes de moverse
    sizedFrom.set(el, heightOf(el));
  } else el.removeAttribute(SIZING_ATTR);
}

/**
 * Cuánto han cambiado de alto, desde la última vez, los elementos de `root` que llevan la marca. El
 * resto de lo que cambie `root` (un bloque que aparece de golpe) no viene de ellos.
 */
export class SizingWatch {
  // de cada uno, su último alto y cuándo tuvo la marca por última vez
  private seen = new Map<HTMLElement, { h: number; t: number }>();

  /** Se llama con cada alto nuevo de `root`, a los `t` segundos. */
  step(root: HTMLElement, t: number): number {
    for (const el of Array.from(root.querySelectorAll<HTMLElement>(`[${SIZING_ATTR}]`))) {
      const s = this.seen.get(el);
      if (s) s.t = t;
      else this.seen.set(el, { h: sizedFrom.get(el) ?? heightOf(el), t });
    }
    let moved = 0;
    for (const [el, s] of this.seen) {
      const gone = !root.contains(el);
      // al acabar de cerrarse se desmontan con un resto de alto; quitados a medias, eso sí es un cambio en seco
      if (gone && s.h <= 1) moved -= s.h;
      // al llegar se quitan la marca, y su último paso viene sin ella: aún cuentan un momento
      if (gone || t - s.t > 0.1) this.seen.delete(el);
    }
    for (const [el, s] of this.seen) {
      const h = heightOf(el);
      let up = el.parentElement;
      while (up && up !== root && !this.seen.has(up)) up = up.parentElement;
      // dentro de otro que también se mueve, ya va en la cuenta del de fuera
      if (!up || up === root) moved += h - s.h;
      s.h = h;
    }
    return moved;
  }
}

/** Relleno y borde verticales de un elemento (con box-sizing: border-box, su alto los incluye). */
export function verticalChrome(el: HTMLElement): number {
  const cs = getComputedStyle(el);
  return (
    (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0) + (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0)
  );
}
