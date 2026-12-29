"use client";
// Cambio de contenido con desenfoque: cuando cambia `id`, el contenido anterior sale deprisa
// y el nuevo entra un poco después y más despacio, para que los textos no se solapen. Con
// `slide`, además se desplazan: el nuevo llega desde un lado y el viejo se va por el otro.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useSprings } from "../motion/useSprings.js";
import type { SystemStyle } from "../motion/system.js";
import { springs, swap as SWAP } from "../tokens.js";
import { useIsoLayoutEffect } from "../internal/useIsoLayoutEffect.js";
import { cx } from "../internal/cx.js";

interface Layer {
  key: string | number;
  node: ReactNode;
  leaving: boolean;
  fresh: boolean; // entra animado (no es el contenido inicial)
  style?: CSSProperties;
  slide: number; // el desplazamiento de su cambio, fijado al empezar
}

export interface SwapProps {
  /** Identidad del contenido: al cambiar, el anterior sale y el nuevo entra. */
  id: string | number;
  children: ReactNode;
  className?: string;
  /** Estilo que se congela en cada capa al crearla (p. ej. su color de texto). */
  layerStyle?: CSSProperties;
  /** Desenfoque máximo en px. */
  blur?: number;
  /** Escala de partida del contenido que entra. */
  enterScale?: number;
  /**
   * `center` (por defecto): capas centradas, para textos e iconos. `start`: ocupan todo el ancho
   * y la que sale se queda arriba a la izquierda, para bloques de contenido (paneles).
   */
  align?: "center" | "start";
  /** Px que se desplaza el cambio: el nuevo entra desde +slide y el viejo sale hacia −slide. */
  slide?: number;
}

export function Swap({ id, children, className, layerStyle, blur = SWAP.blur, enterScale = SWAP.enterScale, align = "center", slide = 0 }: SwapProps) {
  const [layers, setLayers] = useState<Layer[]>(() => [{ key: id, node: children, leaving: false, fresh: false, style: layerStyle, slide: 0 }]);
  // lo último que se pintó en la capa viva: es lo que se ve irse (no lo que tenía al aparecer)
  const shown = useRef<ReactNode>(children);
  useIsoLayoutEffect(() => {
    shown.current = children;
  });

  const current = layers.find(l => !l.leaving);
  if (!current || current.key !== id) {
    // ajuste de estado durante el render (patrón de React para reaccionar a un cambio de props)
    setLayers(prev => {
      const revived = prev.find(l => l.key === id);
      const rest = prev.filter(l => l.key !== id).map(l => (l.leaving ? l : { ...l, leaving: true, slide, node: shown.current }));
      const next: Layer = revived
        ? { ...revived, leaving: false, style: layerStyle, slide }
        : { key: id, node: children, leaving: false, fresh: true, style: layerStyle, slide };
      return [...rest, next];
    });
  }

  const remove = (key: string | number) => setLayers(prev => prev.filter(l => !(l.key === key && l.leaving)));

  return (
    <span className={cx("mochi-swap", className)} data-align={align === "start" ? "start" : undefined}>
      {layers.map(l => (
        <SwapLayer
          key={l.key}
          leaving={l.leaving}
          fresh={l.fresh}
          style={l.style}
          blur={blur}
          enterScale={enterScale}
          centered={align !== "start"}
          slide={l.slide}
          onGone={() => remove(l.key)}
        >
          {/* la capa viva muestra siempre los hijos actuales; las que salen, los que tenían */}
          {l.leaving ? l.node : children}
        </SwapLayer>
      ))}
    </span>
  );
}

function SwapLayer(props: {
  leaving: boolean;
  fresh: boolean;
  style?: CSSProperties;
  blur: number;
  enterScale: number;
  centered: boolean;
  slide: number;
  onGone: () => void;
  children: ReactNode;
}) {
  const { leaving, fresh, style, blur, enterScale, centered, slide, onGone, children } = props;
  const slideRef = useRef(slide);
  slideRef.current = slide;
  const el = useRef<HTMLSpanElement>(null);
  const gone = useRef(false);
  gone.current = gone.current && leaving;
  const onGoneRef = useRef(onGone);
  onGoneRef.current = onGone;

  const look = (v: number, rest: boolean): SystemStyle => {
    const u = Math.min(1, Math.max(0, v));
    const s = enterScale + (1 - enterScale) * u;
    // entra desde +slide; al salir se va hacia −slide
    const x = (leaving ? -1 : 1) * slideRef.current * (1 - u);
    return {
      opacity: u.toFixed(4),
      filter: rest && u > 0.995 ? "" : `blur(${((1 - u) * blur).toFixed(2)}px)`,
      // en reposo, sin transform: si no, sería el bloque de referencia de lo fijo que haya dentro
      transform: rest && !leaving && u > 0.999 ? "" : `${leaving && centered ? "translate(-50%, -50%) " : ""}translateX(${x.toFixed(2)}px) scale(${s.toFixed(4)})`,
    };
  };
  useSprings(
    { v: leaving ? 0 : 1 },
    (_k, from, to) => (to > from ? { config: springs.fadeIn, delay: SWAP.enterDelay } : springs.fadeOut),
    ({ v }) => {
      const e = el.current;
      if (!e) return;
      Object.assign(e.style, look(v, true));
      if (leaving && v <= 0.002 && !gone.current) {
        gone.current = true;
        onGoneRef.current();
      }
    },
    { from: { v: fresh ? 0 : 1 }, system: { paint: ({ v }, rest) => [[el.current, look(v, rest)]], done: ({ v }) => leaving && v <= 0.002 } },
  );

  // mientras sale no se puede usar (ni con Tab ni con un lector de pantalla): si no, el foco
  // podría entrar en ella y acabar en ningún sitio al desmontarse
  useEffect(() => {
    const e = el.current as (HTMLElement & { inert?: boolean }) | null;
    if (e) e.inert = leaving;
  }, [leaving]);

  return (
    <span ref={el} className="mochi-swap__layer" data-leaving={leaving || undefined} aria-hidden={leaving || undefined} style={style}>
      {children}
    </span>
  );
}
