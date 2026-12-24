// Piezas comunes de lo que se abre encima de la página (diálogo, hoja, menú): bloquear el
// desplazamiento, cerrar con Esc solo la capa de arriba, retener el foco y leer de dónde sale
// la forma (el botón que la abre) para crecer desde él.
import { useEffect, useRef, useState, type RefObject } from "react";
import { useIsoLayoutEffect } from "./useIsoLayoutEffect.js";
import { useElementSize } from "./useElementSize.js";

// ---------------------------------------------------------------------------------------
// Desplazamiento bloqueado (con contador: varias capas a la vez)

let locks = 0;
let saved: { overflow: string; paddingRight: string; release: () => void } | null = null;

// Ancho de una barra de desplazamiento clásica (0 donde son flotantes: en el móvil y en macOS por
// defecto). Cambia con el zoom del navegador, que cambia `devicePixelRatio`: entonces se vuelve a medir
let scrollbar: { dpr: number; w: number } | null = null;
function classicScrollbar(): number {
  if (typeof document === "undefined" || !document.body) return 0;
  const dpr = window.devicePixelRatio || 1;
  if (scrollbar && scrollbar.dpr === dpr) return scrollbar.w;
  const probe = document.createElement("div");
  probe.style.cssText = "position:absolute;top:-9999px;left:-9999px;width:100px;height:100px;overflow:scroll;visibility:hidden";
  document.body.appendChild(probe);
  const w = Math.max(0, probe.offsetWidth - probe.clientWidth);
  probe.remove();
  scrollbar = { dpr, w };
  return w;
}

/**
 * Tamaño de la ventana en el que se colocan las capas. `innerWidth` e `innerHeight` solos no
 * valen: en el móvil, mientras la página es más ancha que la pantalla (algo que se sale un
 * momento al cargar), el navegador los agranda en la misma proporción (474 × 1026 en vez de
 * 390 × 844) y al volver no avisa con `resize`. El ancho del documento no se agranda: se toma ese
 * (más la barra clásica, que el bloqueo de desplazamiento quita mientras hay una capa abierta) y
 * el alto se corrige en la misma proporción. En escritorio da lo mismo que antes.
 */
export function viewportSize(): { w: number; h: number } {
  if (typeof window === "undefined") return { w: 1024, h: 768 };
  const iw = window.innerWidth, ih = window.innerHeight;
  const cw = document.documentElement?.clientWidth ?? 0;
  const w = cw > 0 ? Math.min(iw, cw + classicScrollbar()) : iw;
  return { w, h: iw > 0 ? Math.round((ih * w) / iw) : ih };
}

export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active || typeof document === "undefined") return;
    const root = document.documentElement;
    if (locks++ === 0) {
      // sin barra de desplazamiento la página se ensancharía: se compensa justo lo que se
      // ensancha. Medido, no deducido de `innerWidth` (en el móvil puede ir agrandado sin haber
      // barra) ni del CSS (con `scrollbar-gutter: stable`, según el navegador, el hueco se queda o
      // no al bloquear). Y en la caja de la página, no en `clientWidth`: Chromium lo da sin
      // descontar ese hueco, y la página acababa encogiendo lo que no había crecido
      const before = root.getBoundingClientRect().width;
      saved = { overflow: root.style.overflow, paddingRight: root.style.paddingRight, release: watchKeyboardScroll() };
      root.style.overflow = "hidden";
      const bar = root.getBoundingClientRect().width - before;
      if (bar > 0) root.style.paddingRight = `${bar}px`;
    }
    return () => {
      if (--locks === 0 && saved) {
        root.style.overflow = saved.overflow;
        root.style.paddingRight = saved.paddingRight;
        saved.release();
        saved = null;
      }
    };
  }, [active]);
}

const EDITABLE = 'input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="reset"]), textarea, select';
const editableFocused = () => {
  const a = document.activeElement;
  return a instanceof HTMLElement && (a.isContentEditable || a.matches(EDITABLE));
};

/**
 * Safari de iOS desplaza la página al sacar el teclado aunque esté bloqueada; al soltar, la
 * página vuelve a donde la dejó la app. Solo se deshace lo del teclado: lo que se desplazó con
 * un campo enfocado o mientras cambiaba la parte visible, y solo si la parte visible cambió (sin
 * teclado no hay nada que deshacer). Lo que mueve la app (p. ej. `scrollIntoView()` al elegir
 * una orden) se queda: también si lo hace justo antes de soltar, aún sin evento de scroll.
 */
function watchKeyboardScroll(): () => void {
  const vv = window.visualViewport;
  const pos = () => ({ x: window.scrollX, y: window.scrollY });
  let target = pos();
  let seen = target;
  let resized = false;
  let resizedAt = -Infinity;
  const onResize = () => {
    resized = true;
    resizedAt = performance.now();
  };
  const onScroll = () => {
    seen = pos();
    if (!editableFocused() && performance.now() - resizedAt > 500) target = seen;
  };
  vv?.addEventListener("resize", onResize);
  window.addEventListener("scroll", onScroll, { passive: true });
  return () => {
    vv?.removeEventListener("resize", onResize);
    window.removeEventListener("scroll", onScroll);
    const now = pos();
    const unseen = now.x !== seen.x || now.y !== seen.y;
    if (resized && !unseen && (now.x !== target.x || now.y !== target.y)) window.scrollTo(target.x, target.y);
  };
}

// ---------------------------------------------------------------------------------------
// Esc cierra solo la capa de arriba

const stack: Array<{ current: () => void }> = [];
let listening = false;
function onKey(e: KeyboardEvent) {
  // quien ya lo gestionó (p. ej. la paleta de comandos en su buscador) lo marca con preventDefault
  if (e.key !== "Escape" || e.defaultPrevented) return;
  const top = stack[stack.length - 1];
  if (!top) return;
  e.preventDefault();
  top.current();
}

/** Registra una capa abierta; Esc llama a `onEscape` de la última que se abrió. */
export function useEscapeLayer(active: boolean, onEscape: () => void) {
  const ref = useRef(onEscape);
  ref.current = onEscape;
  useEffect(() => {
    if (!active) return;
    const entry = { current: () => ref.current() };
    stack.push(entry);
    if (!listening) {
      document.addEventListener("keydown", onKey);
      listening = true;
    }
    return () => {
      const i = stack.indexOf(entry);
      if (i >= 0) stack.splice(i, 1);
    };
  }, [active]);
}

// ---------------------------------------------------------------------------------------
// Foco retenido

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

export function focusables(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    el => el.tabIndex >= 0 && el.getClientRects().length > 0 && !el.closest("[inert]"),
  );
}

/** Tab y Mayús+Tab dan la vuelta dentro de `root`. Devuelve true si movió el foco. */
export function trapTab(e: { key: string; shiftKey: boolean; preventDefault: () => void }, root: HTMLElement): boolean {
  if (e.key !== "Tab") return false;
  const list = focusables(root);
  if (!list.length) {
    e.preventDefault();
    root.focus();
    return true;
  }
  const first = list[0]!, last = list[list.length - 1]!;
  const active = document.activeElement;
  if (e.shiftKey && (active === first || active === root || !root.contains(active))) {
    e.preventDefault();
    last.focus();
    return true;
  }
  if (!e.shiftKey && (active === last || !root.contains(active))) {
    e.preventDefault();
    first.focus();
    return true;
  }
  keepTabInside(e, root);
  return false;
}

/**
 * Safari, por defecto, se salta con Tab lo que no es un campo: desde un control de en medio el
 * foco saldría de la capa hacia la página de detrás (o a ningún sitio). Tras un Tab que deja
 * hacer al navegador, si el foco ha acabado fuera, pasa al control siguiente (o anterior) de la
 * capa. Donde Tab ya se queda dentro (Chromium, Firefox) no cambia nada.
 */
export function keepTabInside(e: { key: string; shiftKey: boolean }, root: HTMLElement) {
  if (e.key !== "Tab") return;
  const from = document.activeElement;
  const back = e.shiftKey;
  setTimeout(() => {
    const now = document.activeElement;
    if (!root.isConnected || (root as HTMLElement & { inert?: boolean }).inert || (now && root.contains(now))) return;
    const list = focusables(root);
    const i = from instanceof HTMLElement ? list.indexOf(from) : -1;
    (back ? list[i - 1] ?? list[list.length - 1] : list[i + 1] ?? list[0])?.focus();
  }, 0);
}

/**
 * Mientras se cierra (sale animada) no se puede usar: ni con Tab ni con un lector de pantalla.
 * Va después del efecto que devuelve el foco: si lo tenía dentro, primero sale.
 */
export function useInertWhileClosing(open: boolean, el: RefObject<HTMLElement | null>) {
  useIsoLayoutEffect(() => {
    const e = el.current as (HTMLElement & { inert?: boolean }) | null;
    if (e) e.inert = !open;
  }, [open]);
}

// ---------------------------------------------------------------------------------------
// El botón que abrió la capa ya no está

/** Lo que no se puede usar o está saliendo (un Presence o una capa de Swap que se va). */
const GONE = '[inert], .mochi-presence[data-state="leaving"], .mochi-swap__layer[data-leaving]';

/** Desmontado, o dentro de algo inerte o que sale. No mide: se puede mirar en cada fotograma. */
const isDetached = (el: Element) => !el.isConnected || el.closest(GONE) !== null;

/** `el` ya no está: desmontado, oculto (sin caja), inerte o saliendo. */
export function isGone(el: Element | null | undefined): boolean {
  return !el || isDetached(el) || el.getClientRects().length === 0;
}

// los hermanos que seguían a un elemento y a cada antepasado suyo: si lo quitan, dicen dónde estaba
const places = new WeakMap<Element, Element[]>();
export function rememberPlace(el: Element | null | undefined) {
  if (!el?.isConnected) return;
  const after: Element[] = [];
  for (let n: Element | null = el; n && n !== document.body; n = n.parentElement) if (n.nextElementSibling) after.push(n.nextElementSibling);
  places.set(el, after);
}

/**
 * El foco se quedaría sin sitio porque `el` (a quien volvía) ya no está: pasa al control que le
 * seguía en la página o, si era el último, al anterior. Un foco que ya está en otro sitio que
 * sigue en pie no se toca (lo habrá movido la app).
 */
export function focusNear(el: Element | null | undefined, layer?: Element | null) {
  if (!el) return;
  const a = document.activeElement;
  if (a && a !== document.body && !layer?.contains(a) && !isGone(a)) return;
  const ref = el.isConnected ? el : places.get(el)?.find(n => n.isConnected);
  if (!ref) return;
  const list = focusables(document.body).filter(f => !f.closest(GONE) && !layer?.contains(f) && !el.contains(f));
  const next =
    list.find(f => f === ref || ref.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_FOLLOWING) ??
    list.reverse().find(f => ref.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_PRECEDING);
  next?.focus({ preventScroll: true });
}

/**
 * Vigila al elemento que abrió la capa (al que vuelve el foco y, si la forma crece desde él, a
 * donde vuelve la forma). Si al cerrar ya no está, el foco pasa al control que le seguía y
 * `lost` es true: quien pinta la capa la desvanece donde está en vez de llevarla a un hueco
 * vacío. `watch` es la misma comprobación sin medir, para cada fotograma del cierre (puede
 * irse a mitad).
 */
export function useLostOpener(open: boolean, el: Element | null | undefined, layer: RefObject<HTMLElement | null>) {
  const [lost, setLost] = useState(false);
  const mark = () => {
    setLost(true);
    focusNear(el, layer.current);
  };
  useIsoLayoutEffect(() => {
    if (open) {
      if (lost) setLost(false);
      rememberPlace(el);
    } else if (el && !lost && isGone(el)) mark();
  });
  const watch = () => {
    if (!open && el && !lost && isDetached(el)) mark();
  };
  return { lost, watch };
}

// ---------------------------------------------------------------------------------------
// De dónde sale la forma

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
}

export interface Origin {
  el: HTMLElement;
  rect: Rect;
  /** Color de fondo del botón; null si es transparente. */
  background: string | null;
}

export function readOrigin(el: HTMLElement | null | undefined): Origin | null {
  if (!el || typeof window === "undefined" || !el.isConnected) return null;
  const b = el.getBoundingClientRect();
  if (b.width < 1 || b.height < 1) return null;
  const cs = getComputedStyle(el);
  const r = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, b.height / 2, b.width / 2);
  // un botón de Mochi que está cambiando de tono: manda el tono al que va (el de su copia que crece)
  const toward = el.querySelector<HTMLElement>(":scope > .mochi-morph__reveal");
  // (recogiéndose tras arrepentirse lleva el tono abandonado: manda el del botón)
  const growing = toward && !("undone" in toward.dataset);
  const bg = growing ? getComputedStyle(toward).backgroundColor : cs.backgroundColor;
  const transparent = !bg || bg === "transparent" || /rgba\([^)]*,\s*0\)$/.test(bg);
  return { el, rect: { x: b.left, y: b.top, w: b.width, h: b.height, r }, background: transparent ? null : bg };
}

/** El elemento enfocado, si es un botón o enlace (del que puede salir la forma). */
export function focusedTrigger(): HTMLElement | null {
  if (typeof document === "undefined") return null;
  const el = document.activeElement;
  return el instanceof HTMLElement && el.matches('button, a[href], [role="button"]') ? el : null;
}

// Ocultar el botón mientras la forma es él. Con contador: un menú y el diálogo que abre pueden
// salir del mismo botón a la vez.
const hidden = new WeakMap<HTMLElement, { count: number; opacity: string }>();
export function hideOrigin(el: HTMLElement) {
  const h = hidden.get(el);
  if (h) h.count++;
  else {
    hidden.set(el, { count: 1, opacity: el.style.opacity });
    el.style.opacity = "0";
  }
}
export function showOrigin(el: HTMLElement) {
  const h = hidden.get(el);
  if (!h) return;
  if (--h.count > 0) return;
  el.style.opacity = h.opacity;
  hidden.delete(el);
}

/** Copia del botón para que su contenido se desvanezca dentro de la forma que crece. */
export function ghostOf(el: HTMLElement): HTMLElement {
  const g = el.cloneNode(true) as HTMLElement;
  g.removeAttribute("id");
  for (const n of Array.from(g.querySelectorAll("[id]"))) n.removeAttribute("id");
  // si el botón está a medio cambiar, la copia es como va a quedar: sin el contenido que sale,
  // sin su tono nuevo creciendo y con el contenido nuevo entero
  for (const n of Array.from(g.querySelectorAll(".mochi-morph__reveal, [data-leaving]"))) n.remove();
  for (const n of Array.from(g.querySelectorAll<HTMLElement>(".mochi-swap__layer"))) {
    n.style.opacity = "";
    n.style.filter = "";
    n.style.transform = "";
  }
  g.setAttribute("aria-hidden", "true");
  g.setAttribute("tabindex", "-1");
  g.setAttribute("inert", "");
  g.style.cssText += ";position:absolute;left:0;top:0;margin:0;opacity:1;transform:none;background:transparent;box-shadow:none;pointer-events:none;";
  return g;
}

/**
 * Al cerrar, el botón puede haber cambiado (su texto, su tono o su ancho, p. ej. «Filters» →
 * «Filters · 2»): la copia se rehace con su aspecto de ahora y, mientras cambie de tamaño, se
 * vuelve a pintar para que la forma aterrice en él y no en como era al abrir.
 */
export function useOriginOnClose(open: boolean, origin: Origin | null, ghostBox: RefObject<HTMLDivElement | null>) {
  // mientras vuelve, cada cambio de tamaño del botón repinta; la copia se rehace con él (con su
  // ancho de ese momento, para que no se recorte)
  const size = useElementSize(!open && origin ? origin.el : null);
  const first = useRef(true);
  useIsoLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const gb = ghostBox.current;
    if (gb && origin && origin.el.isConnected) gb.replaceChildren(ghostOf(origin.el));
  }, [open, size]);
}

/**
 * La parte de la ventana que se ve de verdad. En iOS, al salir el teclado, la ventana no cambia
 * de tamaño pero la parte visible sí (y a veces se desplaza): lo fijo en pantalla se queda
 * debajo del teclado o da un salto. Con esto, una capa se coloca justo sobre la parte visible.
 */
export function useVisualViewport(active: boolean): { top: number; height: number } | null {
  const [box, setBox] = useState<{ top: number; height: number } | null>(null);
  useIsoLayoutEffect(() => {
    const vv = typeof window !== "undefined" ? window.visualViewport : null;
    if (!active || !vv) return;
    const read = () =>
      setBox(prev => (prev && prev.top === vv.offsetTop && prev.height === vv.height ? prev : { top: vv.offsetTop, height: vv.height }));
    read();
    vv.addEventListener("resize", read);
    vv.addEventListener("scroll", read);
    return () => {
      vv.removeEventListener("resize", read);
      vv.removeEventListener("scroll", read);
      setBox(null);
    };
  }, [active]);
  return box;
}

/** Si se cumple una media query (p. ej. "(pointer: coarse)"). En el servidor, false. */
export function useMediaQuery(query: string): boolean {
  const [match, setMatch] = useState(false);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mql = window.matchMedia(query);
    const on = () => setMatch(mql.matches);
    on();
    mql.addEventListener("change", on);
    return () => mql.removeEventListener("change", on);
  }, [query]);
  return match;
}

/** Tamaño de la ventana (ver `viewportSize`), al día al redimensionar. */
export function useViewport() {
  const [vp, setVp] = useState(viewportSize);
  useEffect(() => {
    const on = () => setVp(prev => {
      const n = viewportSize();
      return n.w === prev.w && n.h === prev.h ? prev : n;
    });
    window.addEventListener("resize", on);
    // lo que cambiara entre el primer render y ahora no llegó con ningún `resize` escuchado
    on();
    return () => window.removeEventListener("resize", on);
  }, []);
  return vp;
}

// ---------------------------------------------------------------------------------------
// Pintar un fotograma de la forma que crece desde el botón

export interface GrowElements {
  shape: HTMLElement;
  shadow?: HTMLElement | null;
  reveal?: HTMLElement | null;
  ghost?: HTMLElement | null;
  content?: HTMLElement | null;
}
export interface GrowFrame {
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
  /** Tamaño de la copia del tono nuevo (0 a 1,06). */
  p: number;
  /** Visibilidad del contenido. */
  o: number;
  /** Visibilidad de la copia del botón. */
  g: number;
}

/**
 * Coloca la forma en (x, y, w, h, r). El contenido se queda quieto en su sitio final (`to`) y la
 * forma lo va descubriendo. Si el botón era de otro tono (`tint`), ese tono queda debajo y el de
 * la superficie crece desde el centro, para no fundir negro con blanco.
 */
export function paintGrow(
  els: GrowElements,
  v: GrowFrame,
  opts: {
    to: Rect;
    tint: string | null;
    shadow: number;
    fadeContent: boolean;
    ghost: { w: number; h: number } | null;
    blur: number;
    /** Opacidad de la forma entera (1 si no se indica). */
    opacity?: number;
  },
) {
  const { shape, shadow, reveal, ghost, content } = els;
  const w = Math.max(0, v.w), h = Math.max(0, v.h);
  const r = Math.min(v.r, h / 2, w / 2);
  for (const e of [shape, shadow]) {
    if (!e) continue;
    e.style.transform = `translate(${v.x.toFixed(2)}px, ${v.y.toFixed(2)}px)`;
    e.style.width = `${w.toFixed(2)}px`;
    e.style.height = `${h.toFixed(2)}px`;
    e.style.borderRadius = `${r.toFixed(2)}px`;
  }
  shape.style.opacity = (opts.opacity ?? 1).toFixed(4);
  const sb = opts.tint ? growBlur(v.p) : 0;
  shape.style.filter = sb > 0.05 ? `blur(${sb.toFixed(2)}px)` : "";
  // un foco dentro antes de crecer (autoFocus) puede haber desplazado la forma, que recorta
  if (shape.scrollTop) shape.scrollTop = 0;
  if (shape.scrollLeft) shape.scrollLeft = 0;
  if (shadow) shadow.style.opacity = clamp01(opts.shadow).toFixed(3);
  if (reveal) {
    if (opts.tint && v.p < 1) {
      shape.style.background = opts.tint;
      const p = Math.max(0, Math.min(v.p, 1.06));
      reveal.style.display = p > 0.001 ? "block" : "none";
      reveal.style.width = `${w * p}px`;
      reveal.style.height = `${h * p}px`;
      reveal.style.left = `${(w - w * p) / 2}px`;
      reveal.style.top = `${(h - h * p) / 2}px`;
      reveal.style.borderRadius = `${r * p}px`;
    } else {
      if (shape.style.background) shape.style.background = "";
      reveal.style.display = "none";
    }
  }
  if (content) {
    content.style.transform = `translate(${(opts.to.x - v.x).toFixed(2)}px, ${(opts.to.y - v.y).toFixed(2)}px)`;
    const o = opts.fadeContent ? clamp01(v.o) : 1;
    content.style.opacity = o.toFixed(4);
    const b = (1 - o) * opts.blur;
    content.style.filter = b > 0.05 ? `blur(${b.toFixed(2)}px)` : "";
  }
  if (ghost && opts.ghost) {
    const g = clamp01(v.g);
    ghost.style.opacity = g.toFixed(4);
    ghost.style.transform = `translate(${((w - opts.ghost.w) / 2).toFixed(2)}px, ${((h - opts.ghost.h) / 2).toFixed(2)}px)`;
    const b = (1 - g) * opts.blur;
    ghost.style.filter = b > 0.05 ? `blur(${b.toFixed(2)}px)` : "";
  }
}

/**
 * Desenfoque de la forma mientras crece desde un botón de otro tono (negro → blanco): sin él, el
 * aro del tono viejo que rodea al nuevo tiene bordes muy marcados. Sigue a la copia del tono
 * nuevo (p, de 0 a 1,06): nace en el botón sin desenfoque, sube deprisa y se va mientras el tono
 * nuevo acaba de cubrirlo todo. Al cerrar, igual al revés.
 */
const GROW_BLUR = 6;
const growBlur = (p: number) => GROW_BLUR * Math.min(1, Math.max(0, p) / 0.15) * clamp01((1.06 - p) / 0.26);

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const nearRect = (v: { x: number; y: number; w: number; h: number }, r: Rect, eps = 0.5) =>
  Math.abs(v.x - r.x) < eps && Math.abs(v.y - r.y) < eps && Math.abs(v.w - r.w) < eps && Math.abs(v.h - r.h) < eps;

/** Color de fondo que tendría `el` sin estilo en línea (el de su clase). */
export function classBackground(el: HTMLElement): string {
  const inline = el.style.background;
  el.style.background = "";
  const bg = getComputedStyle(el).backgroundColor;
  el.style.background = inline;
  return bg;
}
