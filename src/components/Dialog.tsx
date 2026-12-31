"use client";
// Diálogo y hoja. En pantallas anchas es una ventana centrada que crece desde el botón que la
// abre: la forma del botón se estira hasta la ventana, su tono cambia sin pasar por gris y el
// contenido entra con desenfoque; al cerrar vuelve a encogerse en el botón. En pantallas
// estrechas es una hoja que sube desde abajo y se cierra arrastrándola hacia abajo.
// Esc, clic en el fondo y foco retenido dentro; al cerrar, el foco vuelve a donde estaba.
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { useSprings, now, type SpringsHandle } from "../motion/useSprings.js";
import type { SystemMotion } from "../motion/system.js";
import { wallNow } from "../motion/clock.js";
import { releaseVelocity, rubberBand } from "../motion/spring.js";
import { prefersReducedMotion } from "../motion/reducedMotion.js";
import { springs, swap as SWAP } from "../tokens.js";
import { useIsoLayoutEffect } from "../internal/useIsoLayoutEffect.js";
import { SizingWatch, useElementSize } from "../internal/useElementSize.js";
import { cx } from "../internal/cx.js";
import { CloseIcon } from "../icons/index.js";
import {
  classBackground,
  clamp01,
  focusables,
  focusedTrigger,
  ghostOf,
  hideOrigin,
  isGone,
  nearRect,
  paintGrow,
  readOrigin,
  showOrigin,
  trapTab,
  useEscapeLayer,
  useOriginOnClose,
  useInertWhileClosing,
  useLostOpener,
  useScrollLock,
  useViewport,
  useVisualViewport,
  type Origin,
  type Rect,
} from "../internal/overlay.js";

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Título (también es el nombre accesible). */
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** Botones de abajo, p. ej. Cancelar y Confirmar. */
  actions?: ReactNode;
  /** Controles a la derecha del título, p. ej. un `Menu` con su botón «…». */
  headerActions?: ReactNode;
  /** Una X de cerrar a la derecha del título (cierra aunque `dismissible` sea `false`). */
  showClose?: boolean;
  /** Lo que oye un lector de pantalla en la X. */
  closeLabel?: string;
  /** Botón desde el que crece la ventana (y al que vuelve el foco). */
  origin?: RefObject<HTMLElement | null>;
  /** `auto`: hoja en pantallas de menos de 640 px y ventana centrada en el resto. */
  presentation?: "auto" | "center" | "sheet";
  /** Ancho máximo de la ventana centrada, en px. */
  width?: number;
  /**
   * Qué se queda quieto en la ventana centrada si, ya abierta, cambia el alto de lo de dentro: el
   * centro (`center`) o el borde de abajo, con los botones (`bottom`), para que no se mueva lo que se
   * acaba de pulsar. Si por arriba no cabe, baja lo justo. En la hoja siempre es el de abajo.
   */
  pin?: "center" | "bottom";
  /** Esc, clic en el fondo y arrastrar la hoja la cierran. */
  dismissible?: boolean;
  role?: "dialog" | "alertdialog";
  /** Qué recibe el foco al abrir; si no, el primer control del contenido. */
  initialFocus?: RefObject<HTMLElement | null>;
  className?: string;
}

const SHEET_BREAKPOINT = 640;
const RADIUS = 32; // radius-xl
const EDGE = 8; // margen de la hoja con los bordes

export function Dialog(props: DialogProps) {
  const { open } = props;
  const [mounted, setMounted] = useState(open);
  const [client, setClient] = useState(false);
  useEffect(() => setClient(true), []);
  if (open && !mounted) setMounted(true);
  if (!mounted || !client) return null;
  return createPortal(<Panel {...props} onGone={() => setMounted(false)} />, document.body);
}

type Values = { x: number; y: number; w: number; h: number; r: number; p: number; o: number; g: number; s: number; f: number };

function Panel({
  open,
  onOpenChange,
  title,
  description,
  children,
  actions,
  headerActions,
  showClose,
  closeLabel = "Close",
  origin: originRef,
  presentation = "auto",
  width = 440,
  pin = "center",
  dismissible = true,
  role = "dialog",
  initialFocus,
  className,
  onGone,
}: DialogProps & { onGone: () => void }) {
  const titleId = useId();
  const descId = useId();
  const vp = useViewport();
  const sheet = presentation === "sheet" || (presentation === "auto" && vp.w < SHEET_BREAKPOINT);
  // en vertical manda la parte que se ve: en Safari de iOS el teclado la tapa sin cambiar el alto
  // de la ventana, y la hoja tiene que subir con él
  const visual = useVisualViewport(true);
  const viewTop = visual?.top ?? 0;
  const viewH = visual?.height ?? vp.h;
  const close = () => onOpenChange(false);

  // el botón de origen, leído al abrir (y de nuevo al cerrar, por si se movió)
  const restore = useRef<Element | null>(null);
  const [origin, setOrigin] = useState<Origin | null>(() => {
    restore.current = typeof document !== "undefined" ? document.activeElement : null;
    return readOrigin(originRef?.current ?? focusedTrigger());
  });
  // si se vuelve a abrir mientras se cerraba, quizá desde otro botón
  const wasOpen = useRef(open);
  useIsoLayoutEffect(() => {
    if (open && !wasOpen.current) {
      restore.current = document.activeElement;
      const next = readOrigin(originRef?.current ?? focusedTrigger());
      if (next?.el !== origin?.el) setOrigin(next);
    }
    wasOpen.current = open;
  }, [open]);
  const shape = useRef<HTMLDivElement>(null);
  // si al cerrar el botón ya no está (lo quitaron, lo ocultaron o está saliendo), no hay a dónde
  // volver: se cierra como una ventana sin botón, desvaneciéndose en su sitio
  const { lost, watch } = useLostOpener(open, origin?.el ?? restore.current, shape);
  const grows = !sheet && origin !== null;
  const growing = grows && !lost;
  const originNow = !open && growing ? readOrigin(origin.el) ?? origin : origin;

  // tamaño final: el contenido medido al ancho definitivo
  const [contentEl, setContentEl] = useState<HTMLDivElement | null>(null);
  // si lo de dentro ya mueve su alto con un muelle (un hueco que se abre), la ventana se corre con él
  // en el mismo fotograma. Con el suyo iría detrás: recortaba lo de abajo y lo empujaba más allá de su
  // sitio. Lo demás que cambie sí va con su muelle, que así solo lleva eso
  const [sizing] = useState(() => new SizingWatch());
  const lastH = useRef<number | null>(null);
  const size = useElementSize(contentEl, height => {
    const last = lastH.current;
    lastH.current = height;
    let moved = sizing.step(contentEl!, wallNow());
    if (last === null || !moved || height === last || !open || !reached.current || dragging.current) return;
    // parte de lo que se mueve dentro puede no notarse fuera: huecos en columnas, o no cabía entero
    const change = height - last;
    if (change * moved > 0 && Math.abs(moved) > Math.abs(change)) moved = change;
    const exact = (h: number) => place(Math.min(h, maxH), v => v);
    const a = exact(last), b = exact(last + moved);
    const rest = place(Math.min(Math.round(height), maxH));
    toRef.current = rest;
    handle.take();
    const t = now();
    for (const k of ["y", "h"] as const) {
      handle.springs[k].offset(b[k] - a[k]);
      handle.springs[k].set(rest[k], t, springs.morph);
    }
    handle.repaint();
    handle.kick();
  });
  const W = sheet ? vp.w - EDGE * 2 : Math.min(width, vp.w - 32);
  const maxH = sheet ? viewH - 56 : viewH - 48;
  const H = Math.min(size?.height ?? 0, maxH);
  // la ventana ya llegó a su sitio desde el botón (a partir de ahí el contenido va con la forma)
  const reached = useRef(false);
  // el alto con el que se abrió: con `pin="bottom"`, de él sale dónde se queda el borde de abajo
  const openedH = useRef(0);
  const baseH = openedH.current > 0 && (reached.current || !open) ? Math.min(openedH.current, maxH) : H;
  useIsoLayoutEffect(() => {
    if (open && !reached.current) openedH.current = H;
  }, [open, H]);
  /** Dónde va la ventana con un alto `h`. */
  const place = (h: number, round = Math.round): Rect => {
    if (sheet) return { x: EDGE, y: viewTop + viewH - EDGE - h, w: W, h, r: RADIUS };
    const centered = (v: number, r: (n: number) => number) => Math.max(24, r((viewH - v) * 0.44));
    const y = pin === "bottom" ? Math.max(24, centered(baseH, Math.round) + baseH - h) : centered(h, round);
    return { x: Math.round((vp.w - W) / 2), y: viewTop + y, w: W, h, r: RADIUS };
  };
  const to = place(H);
  // la hoja sale y entra por debajo de la pantalla entera, no de la parte que deja el teclado:
  // si se cierra con el teclado abierto, baja hasta salir aunque el teclado se vaya después
  const from: Rect = sheet
    ? { ...to, y: Math.max(viewTop + viewH, vp.h) + EDGE }
    : growing
      ? originNow!.rect
      : { x: to.x + to.w * 0.02, y: to.y + 10, w: to.w * 0.96, h: to.h * 0.96, r: RADIUS };

  // primero se coloca en `from` sin animar y en el mismo fotograma arranca hacia `to`
  const measured = size !== null;
  const [armed, setArmed] = useState(false);
  useIsoLayoutEffect(() => {
    if (measured && !armed) setArmed(true);
  }, [measured, armed]);
  // mientras se arrastra la hoja, su posición la manda el dedo (aunque React vuelva a pintar)
  const dragOff = useRef(0);
  const dragging = useRef(false);
  const at = open && armed ? { ...to, y: to.y + (dragging.current ? dragOff.current : 0) } : from;

  const root = useRef<HTMLDivElement>(null);
  const shadow = useRef<HTMLDivElement>(null);
  const reveal = useRef<HTMLSpanElement>(null);
  const ghostBox = useRef<HTMLDivElement>(null);
  const scrim = useRef<HTMLDivElement>(null);
  const surfaceColor = useRef<string | null>(null);
  const toRef = useRef(to);
  toRef.current = to;

  const handle: SpringsHandle<keyof Values> = useSprings<keyof Values>(
    {
      x: at.x,
      y: at.y,
      w: at.w,
      h: at.h,
      r: at.r,
      p: open && armed ? 1.06 : 0,
      o: open && armed ? 1 : 0,
      g: open && armed ? 0 : 1,
      s: open && armed ? 1 : 0,
      // la forma entera, cuando se desvanece porque su botón ya no está
      f: lost ? 0 : 1,
    },
    (key, f, t) => {
      const opening = t > f;
      if (key === "f") return springs.fadeOut;
      if (key === "o") return opening ? { config: springs.fadeIn, delay: grows ? 0.12 : SWAP.enterDelay } : springs.fadeOut;
      if (key === "g") return opening ? { config: springs.fadeIn, delay: 0.16 } : springs.fadeOut;
      if (key === "s") return springs.color;
      return springs.morph;
    },
    v => paint(v),
    {
      immediate: measured && !armed,
      // la hoja solo sube y baja; la ventana cambia de tamaño y se queda en la página, igual que la hoja
      // si cambia lo de dentro. Con el dedo encima manda él, y eso también lo escribe la página
      system: sheet ? { paint: lookSheet, ready: () => measured && !dragging.current, still: ["x", "w", "h", "r"], done: gone } : undefined,
    },
  );

  /** El fondo, en la hoja: sigue a la posición (también al arrastrar). */
  function scrimOf(y: number) {
    return clamp01((from.y - y) / Math.max(1, from.y - toRef.current.y)).toFixed(4);
  }
  function lookSheet(v: Values): ReturnType<SystemMotion<keyof Values>["paint"]> {
    const transform = `translate(${v.x.toFixed(2)}px, ${v.y.toFixed(2)}px)`;
    return [
      [shape.current, { transform }],
      [shadow.current, { transform }],
      [scrim.current, { opacity: scrimOf(v.y) }],
    ];
  }
  // la ventana lo mira en cada fotograma que pinta; la hoja, que la mueve el sistema, aparte
  useIsoLayoutEffect(() => {
    if (!sheet || open) return;
    let raf = requestAnimationFrame(function look() {
      watch();
      raf = requestAnimationFrame(look);
    });
    return () => cancelAnimationFrame(raf);
  });
  function gone(v: Values) {
    return !open && v.y >= from.y - 0.5;
  }

  function paint(v: Values) {
    const el = shape.current;
    if (!el || !measured) return;
    const T = toRef.current;
    if (!open) {
      reached.current = false;
      watch();
    } else if (nearRect(v, T)) reached.current = true;
    // el contenido: mientras crece desde el botón se queda en su sitio final y la forma lo va
    // descubriendo; en el resto (la hoja, y la ventana ya abierta que se recoloca porque sale el
    // teclado o cambia lo de dentro) va pegado a la forma, arriba y centrado, y no salta
    const anchor = growing && !reached.current ? T : { ...T, x: v.x + (v.w - T.w) / 2, y: v.y };
    // cuánto ha crecido (0 = botón, 1 = ventana): la sombra grande aparece con él
    const q = growing ? clamp01((v.w - from.w) / Math.max(1, T.w - from.w)) : 1;
    // al cerrar vuelve al botón tal como está ahora (su tono puede haber cambiado)
    const o = open ? origin : originNow;
    const tint = growing && o?.background && o.background !== surfaceColor.current ? o.background : null;
    // sin botón del que crecer, la forma entera aparece y se va con un fundido
    const fade = clamp01(lost ? v.f : v.o);
    paintGrow({ shape: el, shadow: shadow.current, reveal: reveal.current, ghost: ghostBox.current, content: contentEl }, v, {
      to: anchor,
      tint,
      shadow: sheet ? 1 : growing ? q : fade,
      fadeContent: !sheet,
      ghost: growing && o ? o.rect : null,
      blur: SWAP.blur,
      opacity: !sheet && !growing ? fade : 1,
    });
    if (scrim.current) scrim.current.style.opacity = sheet ? scrimOf(v.y) : clamp01(v.s).toFixed(4);
    if (!open) {
      const done = sheet ? gone(v) : growing ? nearRect(v, from) && v.o < 0.002 : fade < 0.002;
      if (done) onGone();
    }
  }

  // el botón de origen desaparece mientras la ventana es él
  useIsoLayoutEffect(() => {
    if (!growing || !origin) return;
    hideOrigin(origin.el);
    return () => showOrigin(origin.el);
  }, [growing, origin?.el]);

  // copia del contenido del botón, que se desvanece dentro de la forma
  useIsoLayoutEffect(() => {
    const gb = ghostBox.current;
    if (!gb || !grows || !origin) return;
    const g = ghostOf(origin.el);
    gb.replaceChildren(g);
    return () => gb.replaceChildren();
  }, [grows, origin?.el]);

  useOriginOnClose(open, growing ? origin : null, ghostBox);

  useIsoLayoutEffect(() => {
    if (shape.current && surfaceColor.current === null) surfaceColor.current = classBackground(shape.current);
  }, []);

  // foco: dentro al abrir, de vuelta al cerrar
  useIsoLayoutEffect(() => {
    if (!armed) return;
    if (open) {
      const c = contentEl;
      const active = document.activeElement;
      // p. ej. un campo con autoFocus: React lo enfoca al montarse
      const already = c && active instanceof HTMLElement && c.contains(active) ? active : null;
      const target =
        initialFocus?.current ??
        already ??
        c?.querySelector<HTMLElement>("[data-autofocus]") ??
        (c?.querySelector(".mochi-dialog__body") ? focusables(c.querySelector(".mochi-dialog__body") as HTMLElement)[0] : undefined) ??
        // los botones de abajo antes que los de la cabecera; y si no hay más que estos, la propia
        // ventana (la X o el «…» no son por donde se empieza)
        (c?.querySelector(".mochi-dialog__actions") ? focusables(c.querySelector(".mochi-dialog__actions") as HTMLElement)[0] : undefined) ??
        shape.current;
      // si se reabre mientras se cerraba, aún es inerte: así no se podría enfocar nada dentro
      if (shape.current) (shape.current as HTMLElement & { inert?: boolean }).inert = false;
      target?.focus({ preventScroll: true });
    } else {
      // si ya no está, useLostOpener deja el foco en el control que le seguía
      const el = (origin?.el ?? restore.current) as HTMLElement | null;
      if (el && typeof el.focus === "function" && !isGone(el)) el.focus({ preventScroll: true });
    }
  }, [open, armed]);
  useInertWhileClosing(open, shape);

  useScrollLock(open);
  useEscapeLayer(open, dismissible ? close : () => {});

  // arrastrar la hoja hacia abajo para cerrarla
  const drag = useRef<{ id: number; y0: number; lastY: number; lastT: number; v: number } | null>(null);
  const onGrabDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!sheet || !dismissible || !open || e.button !== 0) return;
    if ((e.target as Element).closest("button, a, input, textarea, select, [contenteditable]")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, y0: e.clientY, lastY: e.clientY, lastT: wallNow(), v: 0 };
    handle.take();
    dragging.current = true;
    dragOff.current = 0;
    handle.kick();
  };
  const onGrabMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const t = now();
    const wall = wallNow();
    const dt = Math.max(1e-3, wall - d.lastT);
    d.v = 0.7 * ((e.clientY - d.lastY) / dt) + 0.3 * d.v;
    d.lastY = e.clientY;
    d.lastT = wall;
    const dy = e.clientY - d.y0;
    const off = dy >= 0 ? dy : rubberBand(dy, H);
    dragOff.current = off;
    handle.springs.y.jump(to.y + off, t);
    handle.kick();
  };
  const onGrabUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    dragging.current = false;
    const t = now();
    const y = handle.springs.y.value(t);
    const dy = y - to.y;
    const v = releaseVelocity(d.v, wallNow() - d.lastT);
    handle.springs.y.setState(y, v, t);
    // vuelve con la velocidad que llevaba; si se cierra, React la redirige hacia abajo desde ahí
    if (prefersReducedMotion()) handle.springs.y.jump(to.y, t);
    else handle.springs.y.set(to.y, t, springs.back);
    handle.kick();
    if (dy > H * 0.3 || (v > 900 && dy > 12)) close();
  };

  const downOnScrim = useRef(false);
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const el = shape.current;
    // el Tab puede venir de una capa hija (un menú) que ya devolvió el foco a su botón de aquí
    if (!el || e.defaultPrevented || !(el.contains(e.target as Node) || el.contains(document.activeElement))) return;
    trapTab(e, el);
  };

  return (
    <div ref={root} className={cx("mochi-dialog-root", className)} data-state={open ? "open" : "closed"} data-presentation={sheet ? "sheet" : "center"}>
      <div
        ref={scrim}
        className="mochi-dialog-scrim"
        style={{ opacity: 0 }}
        // cierra con el clic de un toque que empezó en el fondo: el toque no atraviesa a la página
        onPointerDown={() => (downOnScrim.current = true)}
        onClick={() => {
          if (dismissible && downOnScrim.current) close();
          downOnScrim.current = false;
        }}
      />
      <div ref={shadow} className="mochi-dialog__shadow" aria-hidden="true" style={{ opacity: 0 }} />
      <div
        ref={shape}
        role={role}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className="mochi-dialog"
        style={{ opacity: 0 }}
        onKeyDown={onKeyDown}
      >
        <span ref={reveal} className="mochi-dialog__reveal" aria-hidden="true" />
        <div ref={ghostBox} className="mochi-dialog__ghost" aria-hidden="true" />
        <div ref={setContentEl} className="mochi-dialog__content" style={{ width: W, maxHeight: maxH }}>
          <div className="mochi-dialog__grab" onPointerDown={onGrabDown} onPointerMove={onGrabMove} onPointerUp={onGrabUp} onPointerCancel={onGrabUp}>
            {sheet ? <span className="mochi-dialog__handle" aria-hidden="true" /> : null}
            <div className="mochi-dialog__head">
              <h2 id={titleId} className="mochi-dialog__title">
                {title}
              </h2>
              {headerActions || showClose ? (
                <div className="mochi-dialog__tools">
                  {headerActions}
                  {showClose ? (
                    <button type="button" className="mochi-dialog__close" aria-label={closeLabel} onClick={() => onOpenChange(false)}>
                      <CloseIcon size={20} />
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
            {description ? (
              <p id={descId} className="mochi-dialog__desc">
                {description}
              </p>
            ) : null}
          </div>
          {children ? <div className="mochi-dialog__body">{children}</div> : null}
          {actions ? <div className="mochi-dialog__actions">{actions}</div> : null}
        </div>
      </div>
    </div>
  );
}
