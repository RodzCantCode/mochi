"use client";
// La forma de Mochi: una caja que ajusta tamaño y esquinas a su contenido con muelles,
// cambia ese contenido con desenfoque y, al cambiar de tono (negro ↔ blanco), deja crecer
// una copia de sí misma en el tono nuevo desde el centro en vez de fundir colores.
import {
  forwardRef,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type HTMLAttributes,
  type PointerEvent,
  type KeyboardEvent,
  type FocusEvent,
  type ReactNode,
} from "react";
import { useSprings, now } from "../motion/useSprings.js";
import { springs } from "../tokens.js";
import { useElementSize } from "../internal/useElementSize.js";
import { useIsoLayoutEffect } from "../internal/useIsoLayoutEffect.js";
import { mergeRefs } from "../internal/refs.js";
import { cx } from "../internal/cx.js";
import { Swap } from "./Swap.js";

export type Tone = "solid" | "surface" | "accent" | "danger";

export interface MorphBoxProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
  /** Elemento que se renderiza (por defecto `div`; `button` para acciones). */
  as?: ElementType;
  tone?: Tone;
  /** Radio de las esquinas en px, o `"pill"` para media altura. */
  radius?: number | "pill";
  /** Identidad del contenido: al cambiar, el contenido se cambia con desenfoque. */
  contentKey: string | number;
  /** Ancho fijo en px, o `"height"` para que sea igual que su alto (un círculo); si no, el del contenido. */
  width?: number | "height";
  /**
   * Alto fijo en px, o `"css"` si lo pone la hoja de estilos (p. ej. con una variable que cada
   * proyecto ajusta): la forma lo mide y lo sigue, sin escribirlo. Si no, el del contenido.
   */
  height?: number | "css";
  /** Relleno alrededor del contenido (CSS). */
  padding?: string;
  /** Escala al pulsar (p. ej. 0.965). Sin ella, la forma no reacciona a la pulsación. */
  pressScale?: number;
  /** Contenido que no se cambia con desenfoque (p. ej. un nombre accesible oculto). */
  accessory?: ReactNode;
  /**
   * Conserva el hueco: mientras `width` venga fijado (p. ej. un botón cargando, en círculo), la
   * forma ocupa lo mismo que con su contenido y encoge dentro de ese hueco, sin mover lo de al
   * lado. Usa los márgenes laterales de la forma.
   */
  holdSpace?: boolean;
  /**
   * Ocupa todo el ancho que le deja su contenedor (como un bloque), en vez del de su contenido.
   * El ancho lo decide el CSS (`width: 100%`), así que también vale estirarla desde fuera (p. ej.
   * `flex: 1`). Si viene `width`, encoge hasta él y vuelve a ocupar el ancho al soltarlo.
   */
  fullWidth?: boolean;
  children: ReactNode;
  [key: string]: unknown;
}

// Ancho que tendría la forma a todo el ancho y en reposo (lo que le da el contenedor, nunca menos
// que su contenido): se quita un instante lo que escribe el muelle, se mide y se repone, sin que
// llegue a pintarse
function measureFreeWidth(el: HTMLElement, contentWidth: number, rest: FlexRest | null): number {
  const s = el.style;
  const saved = [s.width, s.minWidth, s.flexShrink, s.flexGrow, s.flexBasis, s.marginLeft, s.marginRight] as const;
  // no vacío: cargando y sin medir, el CSS le da el ancho del círculo
  s.width = "100%";
  s.minWidth = `${contentWidth}px`;
  if (rest) [s.flexShrink, s.flexGrow, s.flexBasis] = rest;
  s.marginLeft = "";
  s.marginRight = "";
  const free = el.offsetWidth;
  [s.width, s.minWidth, s.flexShrink, s.flexGrow, s.flexBasis, s.marginLeft, s.marginRight] = saved;
  return free;
}
/** Lo que había en línea en `flex-shrink`, `flex-grow` y `flex-basis` (p. ej. `style={{ flex: 1 }}`) antes de que mandara el muelle. */
type FlexRest = readonly [string, string, string];

const TONE_COLOR: Record<Tone, string> = {
  solid: "var(--mochi-on-solid)",
  surface: "var(--mochi-on-surface)",
  accent: "var(--mochi-on-accent)",
  danger: "var(--mochi-on-danger)",
};

export const MorphBox = forwardRef<HTMLElement, MorphBoxProps>(function MorphBox(props, ref) {
  const {
    as: As = "div",
    tone = "solid",
    radius = "pill",
    contentKey,
    width: widthProp,
    height: heightProp,
    padding,
    pressScale,
    accessory,
    holdSpace,
    fullWidth,
    className,
    children,
    onPointerDown,
    onPointerUp,
    onPointerLeave,
    onPointerCancel,
    onKeyDown,
    onKeyUp,
    onBlur,
    style,
    ...rest
  } = props as MorphBoxProps & Record<string, never>;

  const shape = useRef<HTMLElement | null>(null);
  const reveal = useRef<HTMLSpanElement>(null);
  const [contentEl, setContentEl] = useState<HTMLSpanElement | null>(null);
  const size = useElementSize(contentEl);
  // con el alto en manos del CSS, se mide la forma: así sigue también a una regla @media
  const cssHeight = heightProp === "css";
  const [shapeEl, setShapeEl] = useState<HTMLElement | null>(null);
  useIsoLayoutEffect(() => setShapeEl(shape.current));
  const shapeSize = useElementSize(cssHeight ? shapeEl : null);
  // escondida (display: none) mide 0, y eso no es un alto: vale el último bueno. Si no, al volver
  // a verse crecería desde nada
  const lastHeight = useRef<number | undefined>(undefined);
  if (shapeSize?.height) lastHeight.current = shapeSize.height;
  const height = cssHeight ? lastHeight.current : heightProp;
  // el círculo espera a esa medida: mientras tanto su ancho también es el del CSS
  const square = widthProp === "height";
  const width = square ? height : widthProp;
  // a todo el ancho: el ancho libre lo da el contenedor (nunca menos que el contenido)
  const contentW = size?.width ?? 0;
  const [freeW, setFreeW] = useState<number | null>(null);
  const fullTarget = fullWidth && freeW !== null ? freeW : undefined;
  const tw = width ?? (fullWidth ? fullTarget : size?.width);
  const th = height ?? size?.height;
  const measured = tw !== undefined && th !== undefined && !(cssHeight && height === undefined);
  const everMeasured = useRef(false);
  // a todo el ancho y en reposo, el ancho lo pone el CSS (se apunta al pintar): si entonces cambia
  // el contenedor, la forma ya está en su sitio y el muelle solo se pone al día, sin animar
  const cssWidth = useRef(false);
  const flexRest = useRef<FlexRest | null>(null);
  const ownsMinWidth = useRef(false);
  const lastTw = useRef(tw);
  const followsContainer = !!fullWidth && width === undefined && cssWidth.current && tw !== lastTw.current;
  // ancho del contenido la última vez que no había `width` fijado (se apunta al pintar). Al
  // soltar `width`, la medida del contenido nuevo llega un fotograma después: hasta entonces la
  // medida es la de antes y se mantiene el hueco reservado
  const freeWidth = useRef<number | null>(null);
  const fixedSize = useRef<typeof size>(null);
  const stale = width === undefined && size !== null && size === fixedSize.current;
  const footprint = holdSpace ? (fullWidth ? fullTarget : width !== undefined || stale ? freeWidth.current ?? tw : tw) : undefined;

  // tono pintado debajo; mientras difiere de `tone`, la copia del tono nuevo está creciendo
  const [baseTone, setBaseTone] = useState<Tone>(tone);
  const revealing = baseTone !== tone;
  // si vuelve atrás antes de llenarla, la copia se recoge con el tono que llevaba
  const copyTone = useRef<Tone>(tone);
  if (revealing) copyTone.current = tone;
  const [pressed, setPressed] = useState(false);
  // el ancho o el alto fijados van ya en el primer pintado (también en el HTML del servidor);
  // luego los escriben los muelles. Sin esto, hasta medirse saldría con el alto de su texto (y
  // saltaría al hidratar), o con ancho 0 si los dos están fijados
  const [initialSize] = useState(() => ({ width, height }));
  // al pasar de un alto escrito a uno del CSS, fuera el que dejó el muelle: mandaría él
  useIsoLayoutEffect(() => {
    if (cssHeight && shape.current) shape.current.style.height = "";
  }, [cssHeight]);

  const handle = useSprings(
    {
      w: tw ?? 0,
      h: th ?? 0,
      r: typeof radius === "number" ? radius : 0,
      p: revealing ? 1.06 : 0,
    },
    k => (k === "p" ? springs.snappy : springs.morph),
    v => {
      const el = shape.current;
      if (!el || !measured) return;
      const w = Math.max(0, v.w), h = Math.max(0, v.h);
      const r = radius === "pill" ? h / 2 : Math.min(v.r, h / 2, w / 2);
      if (fullWidth) {
        // en reposo manda el CSS (ancho del contenedor, al menos el del contenido); mientras
        // encoge o vuelve, el muelle: la forma ni cede ancho a sus vecinas en una fila flex ni se
        // estira (con `flex: 1` desde fuera, el ancho del muelle no se vería), y al volver se
        // repone lo que hubiera en línea
        const byCss = width === undefined && fullTarget !== undefined && Math.abs(v.w - fullTarget) < 0.5;
        cssWidth.current = byCss;
        ownsMinWidth.current = true;
        const st = el.style;
        if (byCss) {
          if (flexRest.current) [st.flexShrink, st.flexGrow, st.flexBasis] = flexRest.current;
          flexRest.current = null;
          st.width = "";
          st.minWidth = `${contentW}px`;
        } else {
          flexRest.current ??= [st.flexShrink, st.flexGrow, st.flexBasis];
          st.width = `${w}px`;
          st.minWidth = "";
          st.flexShrink = "0";
          st.flexGrow = "0";
          st.flexBasis = "auto";
        }
      } else el.style.width = `${w}px`;
      if (!cssHeight) el.style.height = `${h}px`;
      // dentro de una ventana, un panel o una tarjeta, el radio anidado que fija el contenedor
      // (--mochi-nested-radius) es el tope: la píldora pasa a sus esquinas
      el.style.borderRadius = `min(${r}px, var(--mochi-nested-radius, ${r}px))`;
      if (holdSpace) {
        // encoge dentro de su hueco: el margen repone lo que le falta hasta el ancho reservado
        const m = footprint !== undefined ? Math.max(0, (footprint - w) / 2) : 0;
        const mm = m > 0.01 ? `${m.toFixed(2)}px` : "";
        el.style.marginLeft = mm;
        el.style.marginRight = mm;
      }
      const rv = reveal.current;
      if (rv) {
        if (v.p > 0.001) {
          const p = Math.min(v.p, 1.06);
          rv.style.display = "block";
          rv.style.width = `${w * p}px`;
          rv.style.height = `${h * p}px`;
          rv.style.left = `${(w - w * p) / 2}px`;
          rv.style.top = `${(h - h * p) / 2}px`;
          rv.style.borderRadius = `min(${r * p}px, calc(var(--mochi-nested-radius, ${r}px) * ${p}))`;
        } else rv.style.display = "none";
      }
      if (revealing && v.p >= 1) {
        handle.springs.p.jump(0, now());
        setBaseTone(tone);
      }
    },
    // hasta tener todas las medidas (llegan en renders distintos) no se anima ninguna: el ancho
    // saldría hacia su sitio desde 0 mientras se espera al alto
    { immediate: !everMeasured.current || followsContainer },
  );
  // la pulsación va aparte: es solo una escala desde el centro, y así la mueve el sistema
  const pressLook = (s: number, rest: boolean) => ({ transform: rest && s === 1 ? "" : `scale(${s.toFixed(4)})` });
  useSprings(
    { s: pressed && pressScale ? pressScale : 1 },
    (_k, from, to) => (to < from ? springs.press : springs.snappy),
    ({ s }) => {
      if (shape.current) Object.assign(shape.current.style, pressLook(s, true));
    },
    { system: { paint: ({ s }, rest) => [[shape.current, pressLook(s, rest)]] } },
  );
  // se apunta cuando ya se ha pintado: en desarrollo React renderiza dos veces seguidas y, si se
  // apuntara al renderizar, la segunda pasada animaría la primera medida desde ancho 0
  useIsoLayoutEffect(() => {
    if (measured) everMeasured.current = true;
    if (width !== undefined) fixedSize.current = size;
    else if (size && size !== fixedSize.current) freeWidth.current = size.width;
    lastTw.current = tw;
  });
  // el ancho libre se mide al montar y cada vez que cambia la forma o su contenedor (mientras
  // encoge, su propio tamaño no dice nada del hueco: por eso también el contenedor)
  useIsoLayoutEffect(() => {
    const el = shape.current;
    if (!fullWidth || !el) {
      // al dejar de estar a todo el ancho (también a mitad de un cambio), fuera lo que solo
      // servía para eso y vuelve lo que hubiera en línea
      if (el && ownsMinWidth.current) el.style.minWidth = "";
      if (el && flexRest.current) [el.style.flexShrink, el.style.flexGrow, el.style.flexBasis] = flexRest.current;
      ownsMinWidth.current = false;
      flexRest.current = null;
      cssWidth.current = false;
      setFreeW(null);
      return;
    }
    // si cambia el contenido en reposo, su ancho mínimo también
    if (cssWidth.current) el.style.minWidth = `${contentW}px`;
    const read = () => {
      const v = measureFreeWidth(el, contentW, flexRest.current);
      setFreeW(prev => (prev === v ? prev : v));
    };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    if (el.parentElement) ro.observe(el.parentElement);
    return () => ro.disconnect();
  }, [fullWidth, contentW]);
  // el hueco reservado puede cambiar sin que cambie ningún destino del muelle (el contenedor
  // cambia mientras carga): se repinta con él
  useIsoLayoutEffect(() => {
    if (holdSpace && measured) handle.kick();
  }, [footprint]);

  // soltar no depende de `pressScale`: un botón que pasa a cargar con la tecla aún pulsada la
  // pierde, y al volver se quedaría hundido
  const press = (on: boolean) => setPressed(on && !!pressScale);

  return (
    <As
      ref={mergeRefs(ref, shape)}
      className={cx("mochi-morph", className)}
      data-tone={baseTone}
      data-measured={measured || undefined}
      data-full-width={fullWidth || undefined}
      style={{ ...initialSize, ...(style as CSSProperties | undefined) }}
      onPointerDown={(e: PointerEvent<HTMLElement>) => {
        // un botón desactivado también recibe el puntero, pero no se hunde
        if (e.button === 0 && !e.currentTarget.matches(":disabled")) press(true);
        onPointerDown?.(e);
      }}
      onPointerUp={(e: PointerEvent<HTMLElement>) => {
        press(false);
        onPointerUp?.(e);
      }}
      onPointerLeave={(e: PointerEvent<HTMLElement>) => {
        press(false);
        onPointerLeave?.(e);
      }}
      onPointerCancel={(e: PointerEvent<HTMLElement>) => {
        press(false);
        onPointerCancel?.(e);
      }}
      onKeyDown={(e: KeyboardEvent<HTMLElement>) => {
        // un enlace se sigue con Enter; Espacio desplaza la página, no lo pulsa
        if (e.key === "Enter" || (e.key === " " && e.currentTarget.tagName !== "A")) press(true);
        onKeyDown?.(e);
      }}
      onKeyUp={(e: KeyboardEvent<HTMLElement>) => {
        press(false);
        onKeyUp?.(e);
      }}
      // Espacio pulsado y Tab: la tecla se suelta ya en otro sitio y no llega aquí
      onBlur={(e: FocusEvent<HTMLElement>) => {
        press(false);
        onBlur?.(e);
      }}
      {...rest}
    >
      <span ref={reveal} className="mochi-morph__reveal" data-tone={copyTone.current} data-undone={revealing ? undefined : ""} aria-hidden="true" />
      <span ref={setContentEl} className="mochi-morph__content" style={{ padding }}>
        <Swapper contentKey={contentKey} tone={tone}>
          {children}
        </Swapper>
      </span>
      {accessory}
    </As>
  );
});

// el color de texto se congela en cada capa: el contenido que sale conserva el de su tono. Un
// cambio de tono también cambia de capa: el texto se funde al color nuevo mientras el tono
// nuevo crece desde el centro (si no, se quedaría con el color del tono anterior)
function Swapper({ contentKey, tone, children }: { contentKey: string | number; tone: Tone; children: ReactNode }) {
  return (
    <Swap id={`${contentKey}:${tone}`} layerStyle={{ color: TONE_COLOR[tone] }}>
      {children}
    </Swap>
  );
}
