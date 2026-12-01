"use client";
// Botones que se marcan y desmarcan, con selección múltiple (motivos, filtros). Cada uno es la forma
// de Mochi: al marcarlo, su tono (negro; en oscuro, claro) crece desde el centro, el check se dibuja
// delante del texto y la píldora se ensancha para hacerle sitio. Cada botón es un Tab y se marca con
// Espacio o Intro.
import { useEffect, useId, useRef, type ReactNode } from "react";
import { MorphBox } from "./MorphBox.js";
import { CheckMark } from "./Button.js";
import { useControllable } from "../internal/useControllable.js";
import { cx } from "../internal/cx.js";
import { ChoiceMessage, hasContent, readError } from "../internal/choice.js";

export interface ToggleOption {
  value: string;
  /** Texto del botón. */
  label: ReactNode;
  disabled?: boolean;
}

export interface ToggleGroupProps {
  options: ToggleOption[];
  /** Los valores marcados, en el orden de `options`. */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** Título visible del grupo y su nombre accesible. Sin él, pon `aria-label`. */
  label?: ReactNode;
  /** Ayuda bajo los botones cuando no hay error. */
  description?: ReactNode;
  /** Error: con texto, se muestra bajo los botones; con `true`, solo se marca el grupo. */
  error?: ReactNode;
  /** Nombre en un formulario: viaja un valor por cada botón marcado (salvo los desactivados). */
  name?: string;
  /** 32 o 36 px de alto. */
  size?: "sm" | "md";
  disabled?: boolean;
  id?: string;
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}

const SIZES = {
  sm: { h: 32, px: 13, check: 14 },
  md: { h: 36, px: 16, check: 16 },
} as const;
const EMPTY: string[] = [];

export function ToggleGroup({
  options,
  value,
  defaultValue = EMPTY,
  onValueChange,
  label,
  description,
  error,
  name,
  size = "md",
  disabled,
  id,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
}: ToggleGroupProps) {
  const [current, setCurrent] = useControllable<string[]>(value, defaultValue, onValueChange);
  const baseId = useId();
  const labelId = `${baseId}-label`;
  const msgId = `${baseId}-msg`;
  const { invalid, showsError } = readError(error);
  const hasMessage = hasContent(showsError ? error : description);
  const hasLabel = hasContent(label);
  const root = useRef<HTMLDivElement>(null);

  // como unas casillas nativas: al reiniciar su formulario vuelve a como empezó
  const startValue = useRef(current);
  const setCurrentRef = useRef(setCurrent);
  setCurrentRef.current = setCurrent;
  useEffect(() => {
    const form = root.current?.closest("form");
    if (!form) return;
    const onReset = () => setCurrentRef.current(startValue.current);
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, []);

  const off = (o: ToggleOption) => !!disabled || !!o.disabled;
  const toggle = (o: ToggleOption) => {
    if (off(o)) return;
    const on = new Set(current);
    if (on.has(o.value)) on.delete(o.value);
    else on.add(o.value);
    // en el orden de las opciones, no en el de los clics
    setCurrent(options.filter(x => on.has(x.value)).map(x => x.value));
  };
  const { h, px, check } = SIZES[size];

  return (
    <div ref={root} className={cx("mochi-toggle-group", className)} data-size={size} data-invalid={invalid || undefined} data-disabled={disabled || undefined}>
      {hasLabel ? (
        <div id={labelId} className="mochi-toggle-group__label">
          {label}
        </div>
      ) : null}
      <div
        id={id}
        role="group"
        aria-label={ariaLabel}
        aria-labelledby={labelledBy ?? (hasLabel && !ariaLabel ? labelId : undefined)}
        aria-describedby={hasMessage ? msgId : undefined}
        className="mochi-toggle-group__list"
      >
        {options.map(o => {
          const on = current.includes(o.value);
          return (
            <MorphBox
              key={o.value}
              as="button"
              type="button"
              tone={on ? "solid" : "surface"}
              radius="pill"
              contentKey={on ? "on" : "off"}
              height={h}
              padding={`0 ${px}px`}
              pressScale={0.965}
              className="mochi-toggle"
              data-size={size}
              aria-pressed={on}
              disabled={off(o)}
              onClick={() => toggle(o)}
              // el texto visible se cambia con desenfoque (dos copias un instante): el nombre va aparte
              accessory={<span className="mochi-sr">{o.label}</span>}
            >
              <span className="mochi-toggle__label" aria-hidden="true">
                {on ? <CheckMark size={check} strokeWidth={1.9} /> : null}
                {o.label}
              </span>
            </MorphBox>
          );
        })}
      </div>
      <ChoiceMessage id={msgId} description={description} error={error} />
      {/* como una casilla nativa desactivada, lo desactivado no viaja */}
      {name
        ? options.filter(o => !off(o) && current.includes(o.value)).map(o => <input key={o.value} type="hidden" name={name} value={o.value} />)
        : null}
    </div>
  );
}
