"use client";
// Píldora de navegación inferior para el móvil: enlaces con icono y nombre, y un indicador que
// viaja hasta la página actual con el borde de delante tirando y el de detrás llegando después
// (como las pestañas). El color cambia justo por donde pasa el indicador: encima va una copia de
// las opciones recortada a su forma. A la derecha cabe una acción aparte en círculo (el «+»).
import { useRef, useState, type ElementType, type ReactNode } from "react";
import { useSprings, now, type SpringsHandle } from "../motion/useSprings.js";
import { springs } from "../tokens.js";
import { useIsoLayoutEffect } from "../internal/useIsoLayoutEffect.js";
import { cx } from "../internal/cx.js";

export interface BottomNavItem {
  /** Adónde lleva. */
  href: string;
  label: string;
  icon: ReactNode;
  /** Contador sobre el icono (p. ej. pendientes). Con 0 o sin él, nada; de 100 en adelante, «99+». */
  count?: number;
  /** Lo que oye un lector de pantalla del contador (p. ej. «3 pendientes»); si no, el número. */
  countLabel?: string;
  /** Identidad de la opción para `current`; por defecto, `href`. */
  id?: string;
}

export interface BottomNavProps {
  items: BottomNavItem[];
  /** La opción de la página actual (su `id` o su `href`). Sin ella, ninguna: pantallas que no son pestañas. */
  current?: string | null;
  /** Nombre de la navegación para lectores de pantalla (p. ej. «Principal»). */
  "aria-label": string;
  /** El componente de enlace del framework (p. ej. `Link` de Next.js); por defecto, `<a>`. */
  as?: ElementType;
  /**
   * `indicator` (por defecto): la opción actual va sobre una píldora clara, como las pestañas.
   * `bubble`: del tono de la píldora, levantada solo con sombra, con el icono en acento y el
   * nombre en negrita (su tono se ajusta con `--mochi-bottomnav-bubble`).
   */
  variant?: "indicator" | "bubble";
  /** Una acción aparte, a la derecha, en círculo (p. ej. `<Button iconOnly size="lg">`). */
  action?: ReactNode;
  /**
   * `fixed` (por defecto): pegada abajo, centrada y por encima de la zona segura del iPhone. No
   * la pongas dentro de nada animado con `transform`: dejaría de estar fija a la pantalla.
   * `inline`: donde la pongas, para colocarla tú.
   */
  placement?: "fixed" | "inline";
  className?: string;
}

const keyOf = (it: BottomNavItem) => it.id ?? it.href;
const countText = (n: number) => (n > 99 ? "99+" : String(n));

export function BottomNav({ items, current, as: Link = "a", variant = "indicator", action, placement = "fixed", className, ...aria }: BottomNavProps) {
  const index = current == null ? -1 : items.findIndex(it => keyOf(it) === current);
  const root = useRef<HTMLElement>(null);
  const cellsRef = useRef<Array<HTMLElement | null>>([]);
  const indicator = useRef<HTMLSpanElement>(null);
  const hi = useRef<HTMLSpanElement>(null);
  const [geo, setGeo] = useState<{ w: number; h: number; cells: Array<[number, number]> } | null>(null);

  // posiciones reales de cada opción (cambian con el ancho de la pantalla o la fuente)
  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const read = () => {
      const cells = cellsRef.current.slice(0, items.length).map(c => (c ? ([c.offsetLeft, c.offsetLeft + c.offsetWidth] as [number, number]) : ([0, 0] as [number, number])));
      const next = { w: el.clientWidth, h: el.clientHeight, cells };
      setGeo(prev => (prev && JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [items.length]);

  // sin página actual, el indicador se desvanece donde estaba; al volver a haberla, aparece ya en
  // su sitio (no viaja desde el último). Se anima al cambiar de opción; si solo cambia la geometría
  // (y el indicador está quieto), se recoloca al instante. Mientras la celda de la opción nueva no
  // está medida (llega en la misma actualización), se queda donde iba. Lo pintado se apunta en un
  // efecto (en desarrollo React renderiza dos veces y la segunda vería el cambio como hecho)
  const last = useRef<[number, number] | null>(null);
  const targeted = useRef(-1); // la opción cuya celda medida es el destino del indicador
  const cell = (index >= 0 ? geo?.cells[index] : undefined) ?? last.current;
  const everMeasured = useRef(false);
  const painted = useRef({ shown: index >= 0 });
  const pos = useRef<SpringsHandle<"l" | "r"> | null>(null);
  const t = now();
  const moving = !!pos.current && !(pos.current.springs.l.isSettled(t) && pos.current.springs.r.isSettled(t));
  const first = !!geo && !everMeasured.current;
  const relayout = everMeasured.current && targeted.current === index && !moving;
  const appearing = index >= 0 && !painted.current.shown;
  pos.current = useSprings(
    { l: cell?.[0] ?? 0, r: cell?.[1] ?? 0 },
    (key, from, to) => ((key === "r") === to > from ? springs.lead : springs.trail),
    v => {
      if (!geo) return;
      const ind = indicator.current;
      if (ind) {
        ind.style.transform = `translateX(${v.l.toFixed(3)}px)`;
        ind.style.width = `${Math.max(0, v.r - v.l).toFixed(3)}px`;
        // oculto solo hasta colocarse (sin JavaScript la actual se marca sola); su opacidad la
        // lleva el otro muelle, que no escribe nada si no cambia
        ind.style.visibility = "visible";
      }
      if (hi.current) {
        const radius = (geo.h - 8) / 2;
        hi.current.style.clipPath = `inset(4px ${(geo.w - v.r).toFixed(3)}px 4px ${v.l.toFixed(3)}px round ${radius}px)`;
      }
    },
    { immediate: first || relayout || appearing },
  );
  useSprings(
    { o: index >= 0 ? 1 : 0 },
    springs.snappy,
    ({ o }) => {
      if (!geo) return;
      const op = Math.max(0, Math.min(1, o)).toFixed(3);
      if (indicator.current) indicator.current.style.opacity = op;
      if (hi.current) hi.current.style.opacity = op;
    },
    { immediate: first },
  );
  useIsoLayoutEffect(() => {
    if (index >= 0 && geo?.cells[index]) {
      last.current = geo.cells[index]!;
      targeted.current = index;
    }
    painted.current = { shown: index >= 0 };
    if (geo) everMeasured.current = true;
  });

  const content = (it: BottomNavItem) => (
    <>
      <span className="mochi-bottomnav__icon">
        {it.icon}
        {it.count ? (
          <span className="mochi-bottomnav__count" aria-hidden="true">
            {countText(it.count)}
          </span>
        ) : null}
      </span>
      <span className="mochi-bottomnav__label">{it.label}</span>
    </>
  );

  return (
    <div className={cx("mochi-bottomnav", className)} data-placement={placement} data-variant={variant}>
      <nav ref={root} className="mochi-bottomnav__pill" style={{ ["--mochi-bottomnav-n" as string]: items.length }} {...aria}>
        <span ref={indicator} className="mochi-bottomnav__indicator" aria-hidden="true" />
        <ul className="mochi-bottomnav__list">
          {items.map((it, i) => (
            <li
              key={keyOf(it)}
              className="mochi-bottomnav__cell"
              // se mide la fila, que es nuestra: el enlace del framework puede no pasar la ref
              ref={el => {
                cellsRef.current[i] = el;
              }}
            >
              <Link
                href={it.href}
                className="mochi-bottomnav__item"
                aria-current={i === index ? "page" : undefined}
              >
                {content(it)}
                {it.count ? <span className="mochi-sr">{`, ${it.countLabel ?? countText(it.count)}`}</span> : null}
              </Link>
            </li>
          ))}
        </ul>
        {/* copia de las opciones en el color de sobre el indicador, recortada a su forma */}
        <span ref={hi} className="mochi-bottomnav__hi" aria-hidden="true">
          {items.map(it => (
            <span key={keyOf(it)} className="mochi-bottomnav__item">
              {content(it)}
            </span>
          ))}
        </span>
      </nav>
      {action ? <div className="mochi-bottomnav__action">{action}</div> : null}
    </div>
  );
}
