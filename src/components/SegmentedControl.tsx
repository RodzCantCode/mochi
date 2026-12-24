"use client";
// Pestañas con indicador líquido: el borde que va delante tira y el de detrás llega después.
// Las etiquetas cambian de color exactamente por donde pasa el indicador (una copia recortada).
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { now, useSprings, type SpringsHandle } from "../motion/useSprings.js";
import { springs } from "../tokens.js";
import { useControllable } from "../internal/useControllable.js";
import { useIsoLayoutEffect } from "../internal/useIsoLayoutEffect.js";
import { cx } from "../internal/cx.js";

export interface SegmentedOption {
  value: string;
  label: ReactNode;
  /** Id del panel que controla la pestaña, si lo hay. */
  controls?: string;
  /** Id de la pestaña (para que su panel la nombre con aria-labelledby). */
  id?: string;
  disabled?: boolean;
}

export interface SegmentedControlProps {
  options: SegmentedOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  size?: "sm" | "md";
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}

export function SegmentedControl({
  options,
  value,
  defaultValue,
  onValueChange,
  size = "md",
  className,
  ...aria
}: SegmentedControlProps) {
  // sin valor, la primera que se puede elegir
  const [current, setCurrent] = useControllable(value, defaultValue ?? (options.find(o => !o.disabled) ?? options[0])?.value ?? "", onValueChange);
  const index = Math.max(0, options.findIndex(o => o.value === current));
  // donde para Tab: la elegida o, si está desactivada (no se puede enfocar), la primera que no
  const tabStop = options[index]?.disabled ? options.findIndex(o => !o.disabled) : index;
  const baseId = useId();
  const root = useRef<HTMLDivElement>(null);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const indicator = useRef<HTMLSpanElement>(null);
  const hi = useRef<HTMLSpanElement>(null);
  const [geo, setGeo] = useState<{ w: number; h: number; r: number; cells: Array<[number, number]> } | null>(null);

  // posiciones reales de cada pestaña (cambian con la fuente, el ancho o las etiquetas)
  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const read = () => {
      const cells = tabs.current.slice(0, options.length).map(t => (t ? ([t.offsetLeft, t.offsetLeft + t.offsetWidth] as [number, number]) : ([0, 0] as [number, number])));
      // el radio del indicador lo pone el CSS (píldora, o concéntrico con el radio anidado de una
      // ventana o tarjeta): el recorte del texto resaltado lleva el mismo
      const ind = indicator.current;
      const r = Math.min((el.clientHeight - 8) / 2, ind ? parseFloat(getComputedStyle(ind).borderTopLeftRadius) || 0 : Infinity);
      const next = { w: el.clientWidth, h: el.clientHeight, r, cells };
      setGeo(prev => (prev && JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [options.length]);

  const cell = geo?.cells[index] ?? [0, 0];
  // se anima al cambiar de pestaña; si solo cambia la geometría (ancho, fuente), se recoloca al
  // instante. Se compara con lo último que llegó a pintarse: en desarrollo React renderiza dos
  // veces seguidas y, si esto se apuntara al renderizar, la segunda vería el cambio como hecho.
  const everMeasured = useRef(false);
  const paintedIndex = useRef(index);
  const first = !!geo && !everMeasured.current;
  // si las medidas cambian con el indicador en camino (las etiquetas llevan una cuenta que cambia al
  // elegir), no salta a su sitio: sigue el viaje hacia el nuevo
  const moving = useRef<SpringsHandle<"l" | "r"> | null>(null);
  const travelling = () => {
    const s = moving.current?.springs;
    const t = now();
    return !!s && !(s.l.isSettled(t) && s.r.isSettled(t));
  };
  const relayout = everMeasured.current && paintedIndex.current === index && !travelling();
  moving.current = useSprings(
    { l: cell[0], r: cell[1] },
    (key, from, to) => ((key === "r") === to > from ? springs.lead : springs.trail),
    v => {
      if (!geo) return;
      const ind = indicator.current;
      if (ind) {
        ind.style.transform = `translateX(${v.l.toFixed(3)}px)`;
        ind.style.width = `${Math.max(0, v.r - v.l).toFixed(3)}px`;
        ind.style.visibility = "visible";
      }
      if (hi.current) {
        hi.current.style.clipPath = `inset(4px ${(geo.w - v.r).toFixed(3)}px 4px ${v.l.toFixed(3)}px round ${geo.r}px)`;
      }
    },
    { immediate: first || relayout },
  );
  useIsoLayoutEffect(() => {
    paintedIndex.current = index;
    if (geo) everMeasured.current = true;
  });

  const select = (i: number) => {
    const o = options[i];
    if (!o || o.disabled) return;
    setCurrent(o.value);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const last = options.length - 1;
    const move = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    let next = -1;
    if (move) {
      next = index;
      for (let n = 0; n <= last; n++) {
        next = (next + move + options.length) % options.length;
        if (!options[next]?.disabled) break;
      }
    } else if (e.key === "Home" || e.key === "End") {
      // la primera (o la última) que se puede elegir
      const enabled = options.map((o, i) => (o.disabled ? -1 : i)).filter(i => i >= 0);
      next = (e.key === "Home" ? enabled[0] : enabled[enabled.length - 1]) ?? -1;
    }
    if (next < 0) return;
    e.preventDefault();
    select(next);
    tabs.current[next]?.focus();
  };

  return (
    <div
      ref={root}
      role="tablist"
      className={cx("mochi-seg", className)}
      data-size={size}
      onKeyDown={onKeyDown}
      {...aria}
    >
      <span ref={indicator} className="mochi-seg__indicator" aria-hidden="true" />
      {options.map((o, i) => (
        <button
          key={o.value}
          ref={el => {
            tabs.current[i] = el;
          }}
          type="button"
          role="tab"
          id={o.id ?? `${baseId}-${i}`}
          aria-selected={i === index}
          aria-controls={o.controls}
          tabIndex={i === tabStop ? 0 : -1}
          disabled={o.disabled}
          className="mochi-seg__tab"
          onClick={() => select(i)}
        >
          {o.label}
        </button>
      ))}
      {/* copia de las etiquetas en el color de sobre el indicador, recortada a su forma */}
      <span ref={hi} className="mochi-seg__hi" aria-hidden="true">
        {options.map(o => (
          <span key={o.value} className="mochi-seg__tab">
            {o.label}
          </span>
        ))}
      </span>
    </div>
  );
}
