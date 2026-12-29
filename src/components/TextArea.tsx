"use client";
// Campo de texto de varias líneas: el mismo campo que TextField (etiqueta dentro que sube, anillo
// de foco y de error, mensaje que entra con desenfoque) con forma de tarjeta. Crece con el texto,
// con un muelle, desde `minRows` hasta `maxRows` líneas; a partir de ahí se desplaza por dentro.
import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type PointerEvent,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";
import { useSprings } from "../motion/useSprings.js";
import { springs } from "../tokens.js";
import { useControllable } from "../internal/useControllable.js";
import { useIsoLayoutEffect } from "../internal/useIsoLayoutEffect.js";
import { markSizing } from "../internal/useElementSize.js";
import { FieldMessage, hasFieldMessage } from "../internal/fieldMessage.js";
import { mergeRefs } from "../internal/refs.js";
import { cx } from "../internal/cx.js";

export interface TextAreaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "defaultValue" | "children" | "rows"> {
  /** Etiqueta visible (dentro del campo) y nombre accesible. */
  label: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Ayuda bajo el campo cuando no hay error. */
  description?: ReactNode;
  /** Error: con texto, se muestra bajo el campo; con `true`, solo se marca el campo. */
  error?: ReactNode;
  /** Líneas que ocupa vacío (por defecto 3). */
  minRows?: number;
  /** Líneas hasta las que crece; a partir de ahí se desplaza por dentro (por defecto 8). */
  maxRows?: number;
  /** Clase del contenedor (la del <textarea> va en `inputClassName`). */
  className?: string;
  inputClassName?: string;
}

const LIFT = -8; // la etiqueta sube hasta 9 px del borde, como en TextField
const SHRINK = 0.75; // y se queda en 12 px
const PAD_TOP = 25; // el texto empieza bajo la etiqueta subida (lo que se desplaza no pasa por debajo)
const PAD_BOTTOM = 12;

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea(
  {
    label,
    value,
    defaultValue = "",
    onValueChange,
    description,
    error,
    minRows = 3,
    maxRows = 8,
    className,
    inputClassName,
    id: idProp,
    disabled,
    placeholder,
    onChange,
    onFocus,
    onBlur,
    style,
    "aria-describedby": describedBy,
    ...rest
  },
  ref,
) {
  const autoId = useId();
  const id = idProp ?? `${autoId}-input`;
  const msgId = `${autoId}-msg`;
  const [text, setText] = useControllable(value, defaultValue, onValueChange);
  const [focused, setFocused] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const box = useRef<HTMLDivElement>(null);

  const invalid = error !== undefined && error !== null && error !== false;
  const floated = focused || text !== "";
  const hasMessage = hasFieldMessage(description, error);
  const lo = Math.max(1, Math.floor(minRows));
  const hi = Math.max(lo, Math.floor(maxRows));

  // la etiqueta sube y se encoge con un muelle, como en TextField
  const labelEl = useRef<HTMLLabelElement>(null);
  const [initial] = useState(() => (floated ? `translateY(${LIFT}px) scale(${SHRINK})` : ""));
  const lifted = (f: number) => ({ transform: `translateY(${(LIFT * f).toFixed(3)}px) scale(${(1 - (1 - SHRINK) * f).toFixed(4)})` });
  useSprings(
    { f: floated ? 1 : 0 },
    springs.snappy,
    ({ f }) => {
      if (labelEl.current) Object.assign(labelEl.current.style, lifted(f));
    },
    { system: { paint: ({ f }) => [[labelEl.current, lifted(f)]] } },
  );

  // alto del texto entre `minRows` y `maxRows` líneas. El <textarea> toma su alto al momento (lo que
  // se escribe no espera a nadie) y la caja lo sigue con un muelle: la línea nueva se descubre
  const [height, setHeight] = useState<number | null>(null);
  const fit = () => {
    const el = area.current;
    if (!el) return;
    const lh = parseFloat(getComputedStyle(el).lineHeight) || 22;
    const top = el.scrollTop;
    el.style.height = "0px";
    const content = el.scrollHeight;
    const h = Math.min(Math.max(content, lo * lh), hi * lh);
    el.style.height = `${h}px`;
    el.style.overflowY = content > hi * lh + 0.5 ? "auto" : "hidden";
    el.scrollTop = top;
    setHeight(prev => (prev === h ? prev : h));
  };
  const fitRef = useRef(fit);
  fitRef.current = fit;
  // tras cada cambio de texto (antes de pintar) y cuando cambia el ancho (el texto se reparte en
  // otras líneas) o llega la fuente
  useIsoLayoutEffect(() => fit(), [text, lo, hi]);
  useIsoLayoutEffect(() => {
    const el = area.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let w = el.offsetWidth;
    const ro = new ResizeObserver(() => {
      if (el.offsetWidth === w) return;
      w = el.offsetWidth;
      fitRef.current();
    });
    ro.observe(el);
    document.fonts?.ready.then(() => fitRef.current());
    return () => ro.disconnect();
  }, []);
  const target = height === null ? null : height + PAD_TOP + PAD_BOTTOM;
  const measured = useRef(false);
  useSprings(
    { h: target ?? 0 },
    springs.snappy,
    ({ h }) => {
      const el = box.current;
      if (!el || target === null) return;
      el.style.height = `${Math.max(0, h).toFixed(2)}px`;
      // donde no hay `overflow: clip`, el navegador desplazaría la caja para enseñar el cursor en
      // la línea nueva (y con ella la etiqueta y el anillo)
      if (el.scrollTop) el.scrollTop = 0;
      markSizing(el, Math.abs(h - target) >= 0.5);
    },
    { immediate: target !== null && !measured.current },
  );
  useEffect(() => {
    if (target !== null) measured.current = true;
  });

  // como un campo nativo: al reiniciar su formulario vuelve a como empezó
  const startText = useRef(text);
  const setTextRef = useRef(setText);
  setTextRef.current = setText;
  useEffect(() => {
    const form = area.current?.form;
    if (!form) return;
    const onReset = () => setTextRef.current(startText.current);
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, []);

  return (
    <div
      className={cx("mochi-field mochi-textarea", className)}
      data-floated={floated || undefined}
      data-focused={focused || undefined}
      data-invalid={invalid || undefined}
      data-disabled={disabled || undefined}
    >
      <div
        ref={box}
        className="mochi-field__box mochi-textarea__box"
        // el margen de arriba (donde va la etiqueta) y el de abajo también llevan al texto
        onPointerDown={(e: PointerEvent<HTMLDivElement>) => {
          const el = area.current;
          if (e.target !== e.currentTarget || !el || disabled) return;
          e.preventDefault();
          el.focus();
        }}
      >
        <textarea
          {...rest}
          ref={mergeRefs(ref, area)}
          id={id}
          // las líneas del texto (las que separa un salto) ya en el HTML del servidor; lo que se
          // reparte en más líneas por el ancho, donde existe `field-sizing`, también (ver CSS)
          rows={Math.min(hi, Math.max(lo, text.split("\n").length))}
          className={cx("mochi-textarea__input", inputClassName)}
          style={{ minHeight: `${lo}lh`, maxHeight: `${hi}lh`, ...style }}
          value={text}
          disabled={disabled}
          placeholder={placeholder}
          aria-invalid={invalid || undefined}
          aria-describedby={cx(describedBy, hasMessage && msgId) || undefined}
          onChange={(e: ChangeEvent<HTMLTextAreaElement>) => {
            setText(e.target.value);
            onChange?.(e);
          }}
          onFocus={(e: FocusEvent<HTMLTextAreaElement>) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e: FocusEvent<HTMLTextAreaElement>) => {
            setFocused(false);
            onBlur?.(e);
          }}
        />
        <label ref={labelEl} htmlFor={id} className="mochi-field__label" style={{ left: 22, transform: initial || undefined }}>
          {label}
        </label>
        <span className="mochi-field__ring" aria-hidden="true" />
      </div>
      <FieldMessage id={msgId} description={description} error={error} />
    </div>
  );
});
