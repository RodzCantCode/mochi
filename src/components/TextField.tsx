"use client";
// Campo de texto: una píldora con la etiqueta dentro que sube y se encoge al enfocar o al
// escribir. El anillo cambia con el estado (foco, error), el mensaje de ayuda o de error entra
// con desenfoque y la fila crece con un muelle, y «correcto» dibuja un check. En contraseñas,
// un botón muestra u oculta lo escrito.
import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type AnimationEvent,
  type ChangeEvent,
  type FocusEvent,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import { useIsoLayoutEffect } from "../internal/useIsoLayoutEffect.js";
import { useSprings } from "../motion/useSprings.js";
import { springs } from "../tokens.js";
import { useControllable } from "../internal/useControllable.js";
import { FieldMessage, hasFieldMessage } from "../internal/fieldMessage.js";
import { mergeRefs } from "../internal/refs.js";
import { cx } from "../internal/cx.js";
import { EyeIcon, EyeOffIcon } from "../icons/index.js";
import { CheckMark } from "./Button.js";
import { Swap } from "./Swap.js";

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "size" | "value" | "defaultValue" | "children"> {
  /** Etiqueta visible (dentro del campo) y nombre accesible. */
  label: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Ayuda bajo el campo cuando no hay error. */
  description?: ReactNode;
  /** Error: con texto, se muestra bajo el campo; con `true`, solo se marca el campo. */
  error?: ReactNode;
  /** Muestra el check de «correcto» a la derecha. */
  valid?: boolean;
  /** Icono a la izquierda (p. ej. <SearchIcon />). */
  icon?: ReactNode;
  /**
   * `md`: la etiqueta va dentro y sube al escribir. `sm`: compacto, para barras de herramientas
   * (un buscador): la etiqueta no se ve, solo nombra el campo, y `placeholder` está siempre a la
   * vista (sin él, enseña la etiqueta).
   */
  size?: "md" | "sm";
  /** Clase del contenedor (la del <input> va en `inputClassName`). */
  className?: string;
  inputClassName?: string;
  showPasswordLabel?: string;
  hidePasswordLabel?: string;
}

// el alto lo pone el CSS (`--mochi-field-height`), y de él salen los márgenes de dentro
const LIFT = -8; // lo que sube la etiqueta (con 56 px de alto, hasta 9 del borde)
const SHRINK = 0.75; // y se queda en 12 px

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  {
    label,
    value,
    defaultValue = "",
    onValueChange,
    description,
    error,
    valid,
    icon,
    size = "md",
    className,
    inputClassName,
    showPasswordLabel = "Show password",
    hidePasswordLabel = "Hide password",
    type = "text",
    id: idProp,
    disabled,
    placeholder,
    onChange,
    onFocus,
    onBlur,
    onAnimationStart,
    style,
    "aria-describedby": describedBy,
    "aria-label": ariaLabel,
    ...rest
  },
  ref,
) {
  const autoId = useId();
  const id = idProp ?? `${autoId}-input`;
  const msgId = `${autoId}-msg`;
  const [text, setText] = useControllable(value, defaultValue, onValueChange);
  const [focused, setFocused] = useState(false);
  const [autofilled, setAutofilled] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const invalid = error !== undefined && error !== null && error !== false;
  const password = type === "password";
  const floated = focused || text !== "" || autofilled;

  // la etiqueta sube y se encoge; con un muelle, así se puede enfocar y desenfocar a mitad
  const labelEl = useRef<HTMLLabelElement>(null);
  const [initial] = useState(() => (floated ? `translateY(${LIFT}px) scale(${SHRINK})` : ""));
  const lifted = (f: number) => ({ transform: `translateY(${(LIFT * f).toFixed(3)}px) scale(${(1 - (1 - SHRINK) * f).toFixed(4)})` });
  const lift = useSprings(
    { f: floated ? 1 : 0 },
    springs.snappy,
    ({ f }) => {
      if (labelEl.current) Object.assign(labelEl.current.style, lifted(f));
    },
    { system: { paint: ({ f }) => [[labelEl.current, lifted(f)]] } },
  );
  // al pasar de compacto a normal la etiqueta es nueva: se pone donde va el muelle
  const compact = size === "sm";
  useIsoLayoutEffect(() => lift.repaint(), [compact]);

  // la fila del mensaje crece o se recoge con la forma; el texto entra con desenfoque
  const hasMessage = hasFieldMessage(description, error);

  // como un campo nativo: al reiniciar su formulario vuelve a como empezó
  const startText = useRef(text);
  const setTextRef = useRef(setText);
  setTextRef.current = setText;
  useEffect(() => {
    const form = input.current?.form;
    if (!form) return;
    const onReset = () => setTextRef.current(startText.current);
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, []);

  const side = compact ? 16 : 22;
  const left = icon ? (compact ? 42 : 50) : side;
  const trailing = (password ? 40 : 0) + (valid ? 30 : 0);
  return (
    <div
      className={cx("mochi-field", className)}
      data-size={size}
      data-floated={floated || undefined}
      data-focused={focused || undefined}
      data-invalid={invalid || undefined}
      data-valid={valid || undefined}
      data-disabled={disabled || undefined}
    >
      <div className="mochi-field__box mochi-field__line">
        <input
          {...rest}
          ref={mergeRefs(ref, input)}
          id={id}
          type={password && revealed ? "text" : type}
          className={cx("mochi-field__input", inputClassName)}
          style={{ ...style, paddingLeft: left, paddingRight: side + trailing }}
          value={text}
          disabled={disabled}
          placeholder={placeholder ?? (compact ? label : undefined)}
          aria-label={ariaLabel ?? (compact ? label : undefined)}
          aria-invalid={invalid || undefined}
          aria-describedby={cx(describedBy, hasMessage && msgId) || undefined}
          onChange={(e: ChangeEvent<HTMLInputElement>) => {
            setText(e.target.value);
            if (autofilled && e.target.value === "") setAutofilled(false);
            onChange?.(e);
          }}
          onFocus={(e: FocusEvent<HTMLInputElement>) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e: FocusEvent<HTMLInputElement>) => {
            setFocused(false);
            onBlur?.(e);
          }}
          // el autorrelleno del navegador no avisa con onChange: lo delata esta animación (ver CSS)
          onAnimationStart={(e: AnimationEvent<HTMLInputElement>) => {
            if (e.animationName === "mochi-autofill") setAutofilled(true);
            else if (e.animationName === "mochi-autofill-out") setAutofilled(false);
            onAnimationStart?.(e);
          }}
        />
        {icon ? (
          <span className="mochi-field__icon" aria-hidden="true">
            {icon}
          </span>
        ) : null}
        {compact ? null : (
          <label ref={labelEl} htmlFor={id} className="mochi-field__label" style={{ left, transform: initial || undefined }}>
            {label}
          </label>
        )}
        <span className="mochi-field__ring" aria-hidden="true" />
        <span className="mochi-field__trail" style={{ right: password ? 48 : 16 }} aria-hidden="true">
          <Swap id={valid ? "ok" : "none"}>{valid ? <CheckMark size={20} strokeWidth={2.2} /> : <span />}</Swap>
        </span>
        {password ? (
          <button
            type="button"
            className="mochi-field__reveal"
            aria-label={revealed ? hidePasswordLabel : showPasswordLabel}
            aria-controls={id}
            disabled={disabled}
            // el foco se queda escribiendo en el campo
            onPointerDown={e => e.preventDefault()}
            onClick={() => {
              const el = input.current;
              const sel = el && document.activeElement === el ? ([el.selectionStart, el.selectionEnd] as const) : null;
              setRevealed(r => !r);
              // Chromium, al cambiar el tipo del campo, manda el cursor al principio un instante
              // después: se devuelve a donde estaba
              if (el && sel) requestAnimationFrame(() => el.isConnected && el.setSelectionRange(sel[0], sel[1]));
            }}
          >
            <Swap id={revealed ? "hide" : "show"}>{revealed ? <EyeOffIcon size={20} /> : <EyeIcon size={20} />}</Swap>
          </button>
        ) : null}
      </div>
      <FieldMessage id={msgId} description={description} error={error} />
    </div>
  );
});
