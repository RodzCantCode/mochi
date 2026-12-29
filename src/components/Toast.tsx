"use client";
// Avisos: `toast("Changes saved")` desde cualquier sitio y un <Toaster /> en la página.
// Se muestra uno cada vez; si llega otro, la forma se transforma en el nuevo. Con una línea es una
// píldora; si el texto no cabe, se parte en líneas y la forma crece en alto con esquinas de panel.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useSprings } from "../motion/useSprings.js";
import type { SystemStyle } from "../motion/system.js";
import { springs, swap as SWAP } from "../tokens.js";
import { cx } from "../internal/cx.js";
import { isGone } from "../internal/overlay.js";
import { useElementSize } from "../internal/useElementSize.js";
import { AlertIcon, CheckCircleIcon } from "../icons/index.js";
import { MorphBox } from "./MorphBox.js";
import { EMPTY, drop, find, push, type ToastQueue } from "./toastQueue.js";

export interface ToastOptions {
  title: ReactNode;
  /** Segunda línea, opcional: el detalle (qué ha pasado, qué hacer). */
  description?: ReactNode;
  /**
   * `danger` para errores: la forma en rojo, con el icono de alerta, 6 s en vez de 3 y anunciada con
   * prioridad. No se quita para poner otro aviso hasta que ha dado tiempo a leerla (4 s).
   */
  tone?: "solid" | "danger";
  /** "success" muestra el check (en un error, por defecto, la alerta); "none", nada; o un icono propio. */
  icon?: "success" | "none" | ReactNode;
  action?: { label: string; onClick: () => void };
  /** Milisegundos visible (se pausa mientras el puntero o el foco están encima). */
  duration?: number;
  /**
   * Nombre propio, para lo que puede repetirse: con el mismo `id`, el aviso que está a la vista se
   * actualiza en su sitio y su cuenta vuelve a empezar, en vez de entrar otro.
   */
  id?: string;
}
interface ToastItem extends ToastOptions {
  key: number;
  duration: number;
}

export interface ToasterProps {
  position?: "top" | "bottom";
  /** Distancia al borde: px, o un valor CSS (p. ej. `"calc(env(safe-area-inset-bottom) + 6rem)"`). */
  offset?: number | string;
  /** Lo que oye un lector de pantalla al llegar a la zona de los avisos. */
  label?: string;
  className?: string;
}

const LINE = 52; // alto con una sola línea
const PANEL_RADIUS = 22; // radius-lg: las esquinas con varias líneas
const READ_FOR = 4000; // ms que un error tiene asegurados a la vista

let seq = 0;
let queue: ToastQueue<ToastItem> = EMPTY;
const listeners = new Set<() => void>();
const update = (next: ToastQueue<ToastItem>) => {
  if (next === queue) return;
  queue = next;
  listeners.forEach(l => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Muestra un aviso. Devuelve su número, que sirve para quitarlo. */
export function toast(options: ToastOptions | string): number {
  const o = typeof options === "string" ? { title: options } : options;
  const danger = o.tone === "danger";
  const item: ToastItem = {
    ...o,
    // después de lo recibido: `icon: undefined` es no haberlo puesto, no pedir que no haya
    icon: o.icon === undefined ? (danger ? <AlertIcon size={22} /> : "success") : o.icon,
    duration: o.duration ?? (danger ? 6000 : 3000),
    key: ++seq,
  };
  update(push(queue, item));
  // al repetir un `id`, el número es el que ya tenía
  return find(queue, item.id ?? item.key)!.key;
}
/** Quita el aviso con ese número o ese `id` (o el que haya) y da paso al que esperara. */
toast.dismiss = (id?: number | string) => update(drop(queue, id));

export function Toaster({ position = "bottom", offset = 24, label = "Notifications", className }: ToasterProps) {
  const { current: item, waiting } = useSyncExternalStore(subscribe, () => queue, () => EMPTY as ToastQueue<ToastItem>);
  const [shown, setShown] = useState<ToastItem | null>(item);
  if (item && item !== shown) setShown(item);
  const [client, setClient] = useState(false);
  useEffect(() => setClient(true), []);

  const wrap = useRef<HTMLDivElement>(null);
  const look = (o: number, rest: boolean): SystemStyle => {
    const u = Math.min(1, Math.max(0, o));
    const dir = position === "bottom" ? 1 : -1;
    return {
      opacity: u.toFixed(4),
      transform: `translateY(${((1 - u) * 16 * dir).toFixed(2)}px) scale(${(0.9 + 0.1 * u).toFixed(4)})`,
      filter: rest && u > 0.995 ? "" : `blur(${((1 - u) * SWAP.blur).toFixed(2)}px)`,
    };
  };
  useSprings(
    { o: item ? 1 : 0 },
    (_k, from, to) => (to > from ? springs.morph : springs.fadeOut),
    ({ o }) => {
      if (!wrap.current) return;
      Object.assign(wrap.current.style, look(o, true));
      if (!item && o <= 0.002) setShown(null);
    },
    { from: { o: 0 }, system: { paint: ({ o }, rest) => [[wrap.current, look(o, rest)]], done: ({ o }) => !item && o <= 0.002 } },
  );

  // más de una línea: deja de ser una píldora (a media altura saldría un óvalo). Al irse, el contenido
  // anterior suelta su ref; manda el que ha entrado
  const [body, setBody] = useState<HTMLElement | null>(null);
  const bodyRef = useCallback((el: HTMLElement | null) => {
    if (el) setBody(el);
  }, []);
  const tall = (useElementSize(body)?.height ?? 0) > LINE;

  // cuenta atrás con pausa. `seen`: lo que lleva a la vista este aviso, sin las pausas; `since`: lo
  // que llevaba cuando se puso o se actualizó, que es desde donde cuenta su duración
  const [paused, setPaused] = useState(false);
  const seen = useRef(0);
  const since = useRef(0);
  const key = item?.key;
  const queued = waiting.length > 0;
  useEffect(() => {
    seen.current = 0;
  }, [key]);
  useEffect(() => {
    since.current = seen.current;
  }, [item]);
  useEffect(() => {
    if (!item || paused) return;
    const started = Date.now();
    // con otro esperando, un error se va en cuanto ha dado tiempo a leerlo. Cuenta desde que salió, no
    // desde que se actualizó: si se repite cada poco, lo que espera no se queda esperando para siempre
    let end = since.current + item.duration;
    if (queued && item.tone === "danger") end = Math.min(end, READ_FOR);
    const t = Number.isFinite(end) ? setTimeout(() => toast.dismiss(item.key), end - seen.current) : undefined;
    return () => {
      clearTimeout(t);
      seen.current += Date.now() - started;
    };
  }, [item, paused, queued]);
  // si la píldora se va con el puntero o el foco encima (p. ej. al pulsar su acción), no llega
  // el aviso de que salieron: sin esto la pausa se quedaría puesta para los avisos siguientes
  const gone = shown === null;
  useEffect(() => {
    if (gone) setPaused(false);
  }, [gone]);
  // de dónde vino el foco al entrar en el aviso con el teclado: vuelve ahí al pulsar la acción
  const cameFrom = useRef<Element | null>(null);

  if (!client) return null;
  const danger = shown?.tone === "danger";
  const icon = shown?.icon === "success" ? <CheckCircleIcon size={22} /> : shown?.icon === "none" ? null : shown?.icon;
  return createPortal(
    <div className={cx("mochi-toaster", className)} data-position={position} style={{ [position]: offset }} role="region" aria-label={label}>
      {/* un error lleva su propia zona con prioridad (role="alert"): esta calla para no decirlo dos veces */}
      <div aria-live={danger ? "off" : "polite"} aria-atomic="true">
        {shown ? (
          <div
            ref={wrap}
            className="mochi-toast-wrap"
            onPointerEnter={() => setPaused(true)}
            onPointerLeave={() => setPaused(false)}
            onFocus={e => {
              setPaused(true);
              if (!e.currentTarget.contains(e.relatedTarget)) cameFrom.current = e.relatedTarget;
            }}
            onBlur={() => setPaused(false)}
            // con una ventana o un menú abiertos, pulsar el aviso no les quita el foco: caería en la
            // página de detrás y el tabulador se saldría de la ventana
            onMouseDown={e => {
              if (document.activeElement?.closest('[role="dialog"], [role="alertdialog"], [role="menu"]')) e.preventDefault();
            }}
          >
            <MorphBox tone={shown.tone ?? "solid"} radius={tall ? PANEL_RADIUS : LINE / 2} contentKey={shown.key} className="mochi-toast">
              <span
                ref={bodyRef}
                className="mochi-toast__body"
                role={danger ? "alert" : undefined}
                data-tone={danger ? "danger" : undefined}
                data-tall={tall || undefined}
                data-action={shown.action ? "" : undefined}
              >
                {icon ? <span className="mochi-toast__icon">{icon}</span> : null}
                <span className="mochi-toast__text">
                  <span className="mochi-toast__title">{shown.title}</span>
                  {shown.description ? <span className="mochi-toast__desc">{shown.description}</span> : null}
                </span>
                {shown.action ? (
                  <button
                    type="button"
                    className="mochi-toast__action"
                    onClick={() => {
                      shown.action!.onClick();
                      // si la acción lo ha actualizado (el mismo `id`: «Subiendo…»), se queda
                      if (queue.current === shown) toast.dismiss(shown.key);
                      // el aviso se va: si el foco sigue en él, vuelve a donde estaba antes
                      const from = cameFrom.current as HTMLElement | null;
                      if (wrap.current?.contains(document.activeElement) && !isGone(from)) from!.focus({ preventScroll: true });
                    }}
                  >
                    {shown.action.label}
                  </button>
                ) : null}
              </span>
            </MorphBox>
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
