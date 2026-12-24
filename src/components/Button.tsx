"use client";
// Botón de Mochi: normal → cargando (se encoge a círculo con un arco que gira) → hecho
// (el check se dibuja) → normal. Todo es la misma forma que se transforma. LinkButton es el
// mismo botón cuando lleva a otra página: un enlace, sin estados de carga.
import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type ElementType,
  type MouseEvent,
  type ReactNode,
} from "react";
import { MorphBox } from "./MorphBox.js";
import { cx } from "../internal/cx.js";

// Identidad del rótulo: al cambiar de texto, el viejo se funde. Con otra cosa dentro no se sabe qué
// dice, y no cambia. Dos excepciones cambian en su sitio: una cuenta que avanza («Borrar 3», «Borrar
// 4») y lo que cambia sin parar (un rótulo que repite lo que se escribe), que no llegaría a leerse.
const SETTLED = 600; // ms que un rótulo tiene que llevar puesto para fundirse
function useWording(children: ReactNode): number {
  const parts = Array.isArray(children) ? children : [children];
  const text = parts.some(p => p !== null && typeof p === "object")
    ? ""
    : parts.filter(p => typeof p === "string" || typeof p === "number").join("").replace(/\d+/g, "#");
  const last = useRef({ text, id: 0, at: -Infinity }).current;
  if (text !== last.text) {
    const t = Date.now();
    if (t - last.at > SETTLED) last.id++;
    last.text = text;
    last.at = t;
  }
  return last.id;
}

export type ButtonStatus = "idle" | "loading" | "success";

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  status?: ButtonStatus;
  /** `danger` para acciones destructivas (borrar, salir sin guardar). */
  variant?: "solid" | "surface" | "accent" | "danger";
  size?: "sm" | "md" | "lg";
  /** Icono tras el texto (p. ej. <ArrowRightIcon />). */
  icon?: ReactNode;
  /** Solo un icono como contenido: el botón es un círculo. Ponle `aria-label`. */
  iconOnly?: boolean;
  /**
   * Ocupa todo el ancho de su contenedor (p. ej. «Guardar» al pie de un formulario en móvil). En
   * una fila flex, dos botones así se reparten el ancho a partes iguales. Al cargar encoge a
   * círculo en el centro de su hueco. Sin efecto con `iconOnly`.
   */
  fullWidth?: boolean;
  children: ReactNode;
  /** Lo que oye un lector de pantalla mientras carga. */
  loadingLabel?: string;
  /** Lo que oye un lector de pantalla al terminar. */
  successLabel?: string;
}

// el alto lo pone el CSS (`--mochi-button-height-*`, para que cada proyecto lo ajuste); aquí, el
// de fábrica, que da la medida del arco y del check
const SIZES = {
  sm: { h: 36, px: 16 },
  md: { h: 44, px: 20 },
  lg: { h: 56, px: 26 },
} as const;

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    status = "idle",
    variant = "solid",
    size = "md",
    icon,
    iconOnly,
    fullWidth,
    children,
    loadingLabel = "Loading",
    successLabel = "Done",
    className,
    onClick,
    disabled,
    type = "button",
    ...rest
  },
  ref,
) {
  const { h, px } = SIZES[size];
  const busy = status !== "idle";
  const wording = useWording(children);
  return (
    <>
      <MorphBox
        ref={ref}
        as="button"
        type={type}
        tone={variant}
        radius="pill"
        contentKey={busy ? status : `idle:${wording}`}
        height="css"
        width={busy || iconOnly ? "height" : undefined}
        padding={busy || iconOnly ? "0" : `0 ${px}px`}
        pressScale={busy ? undefined : 0.965}
        holdSpace
        fullWidth={fullWidth && !iconOnly}
        className={cx("mochi-button", className)}
        data-size={size}
        data-icon-only={iconOnly || undefined}
        data-status={status}
        disabled={disabled}
        aria-busy={status === "loading" || undefined}
        aria-disabled={busy || undefined}
        onClick={(e: MouseEvent<HTMLButtonElement>) => {
          if (busy) {
            e.preventDefault();
            return;
          }
          onClick?.(e);
        }}
        accessory={iconOnly ? undefined : <span className="mochi-sr">{children}</span>}
        {...rest}
      >
        {status === "idle" ? (
          <span className="mochi-button__label" aria-hidden="true">
            {children}
            {icon}
          </span>
        ) : status === "loading" ? (
          <Spinner size={Math.round(h * 0.46)} />
        ) : (
          <CheckMark size={Math.round(h * 0.5)} />
        )}
      </MorphBox>
      <span className="mochi-sr" role="status" aria-live="polite">
        {status === "loading" ? loadingLabel : status === "success" ? successLabel : ""}
      </span>
    </>
  );
});

export interface LinkButtonProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "children"> {
  href: string;
  /** El componente de enlace del framework (p. ej. `Link` de Next.js); por defecto, `<a>`. */
  as?: ElementType;
  variant?: "solid" | "surface" | "accent" | "danger";
  size?: "sm" | "md" | "lg";
  /** Icono tras el texto (p. ej. <ArrowRightIcon />). */
  icon?: ReactNode;
  /** Solo un icono como contenido: el enlace es un círculo. Ponle `aria-label`. */
  iconOnly?: boolean;
  /** Ocupa todo el ancho de su contenedor, como en Button. Sin efecto con `iconOnly`. */
  fullWidth?: boolean;
  children: ReactNode;
}

/**
 * El botón de Mochi cuando lleva a otra página: un enlace de verdad (se abre en otra pestaña, se
 * copia, funciona sin JavaScript) con la misma forma, tamaños y pulsación que Button.
 */
export const LinkButton = forwardRef<HTMLAnchorElement, LinkButtonProps>(function LinkButton(
  { as = "a", variant = "solid", size = "md", icon, iconOnly, fullWidth, children, className, ...rest },
  ref,
) {
  const { px } = SIZES[size];
  const wording = useWording(children);
  return (
    <MorphBox
      ref={ref}
      as={as}
      tone={variant}
      radius="pill"
      contentKey={`idle:${wording}`}
      height="css"
      width={iconOnly ? "height" : undefined}
      padding={iconOnly ? "0" : `0 ${px}px`}
      pressScale={0.965}
      fullWidth={fullWidth && !iconOnly}
      className={cx("mochi-button", className)}
      data-size={size}
      data-icon-only={iconOnly || undefined}
      accessory={iconOnly ? undefined : <span className="mochi-sr">{children}</span>}
      {...rest}
    >
      <span className="mochi-button__label" aria-hidden="true">
        {children}
        {icon}
      </span>
    </MorphBox>
  );
});

/** Arco que gira. Decorativo: el estado lo anuncia quien lo usa. */
export function Spinner({ size = 20, strokeWidth = 2.4, className }: { size?: number; strokeWidth?: number; className?: string }) {
  return (
    <svg className={cx("mochi-spinner", className)} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth={(strokeWidth * 24) / size} strokeLinecap="round" pathLength={100} />
    </svg>
  );
}

/** Check que se dibuja al aparecer. */
export function CheckMark({ size = 20, strokeWidth = 2.6, className }: { size?: number; strokeWidth?: number; className?: string }) {
  return (
    <svg className={cx("mochi-checkmark", className)} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M5.5 12.5l4.2 4.2L18.5 7.8" fill="none" stroke="currentColor" strokeWidth={(strokeWidth * 24) / size} strokeLinecap="round" strokeLinejoin="round" pathLength={1} />
    </svg>
  );
}

/**
 * Estado de un botón que lanza una acción asíncrona: `run` pasa a cargando, espera la acción,
 * muestra el check `successFor` ms y vuelve a normal. Si la acción falla, vuelve a normal y
 * relanza el error.
 */
export function useButtonStatus(action: () => unknown, { successFor = 1100 }: { successFor?: number } = {}) {
  const [status, setStatus] = useState<ButtonStatus>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const actionRef = useRef(action);
  actionRef.current = action;
  useEffect(() => () => clearTimeout(timer.current), []);
  const run = useCallback(async () => {
    clearTimeout(timer.current);
    setStatus("loading");
    try {
      await actionRef.current();
    } catch (err) {
      setStatus("idle");
      throw err;
    }
    setStatus("success");
    timer.current = setTimeout(() => setStatus("idle"), successFor);
  }, [successFor]);
  return { status, run, setStatus };
}
