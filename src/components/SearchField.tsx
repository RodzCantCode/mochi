"use client";
// Buscador: el campo compacto con su lupa y un aspa para vaciarlo. Con `collapse`, donde falta sitio
// es solo la lupa: al tocarla, el campo nace en ella y crece hasta llenar la fila, y lo que hubiera a
// su izquierda se aparta; al cerrarse, vuelve a la lupa. El campo está siempre montado, porque el
// iPhone solo saca el teclado si recibe el foco dentro del propio toque.
import { Children, forwardRef, useRef, useState, type CSSProperties, type FocusEvent, type KeyboardEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { useSprings } from "../motion/useSprings.js";
import { springs, swap } from "../tokens.js";
import { useControllable } from "../internal/useControllable.js";
import { mergeRefs } from "../internal/refs.js";
import { cx } from "../internal/cx.js";
import { CloseIcon, SearchIcon } from "../icons/index.js";
import { Button } from "./Button.js";
import { TextField, type TextFieldProps } from "./TextField.js";

export interface SearchFieldProps
  extends Omit<TextFieldProps, "type" | "size" | "valid" | "error" | "description" | "showPasswordLabel" | "hidePasswordLabel"> {
  /**
   * Es una lupa que se abre al tocarla: siempre (`true`) o solo por debajo de 640 (`"sm"`), 768
   * (`"md"`) o 1024 px (`"lg"`). Desde ahí es un campo más de la fila donde esté.
   */
  collapse?: boolean | "sm" | "md" | "lg";
  /** Con `collapse`, lo que comparte la fila con la lupa y se aparta al abrirse. */
  children?: ReactNode;
  /** Clase de lo que envuelve a `children`; `className` es la del campo. */
  asideClassName?: string;
  /** Nombre de la lupa. */
  openLabel?: string;
  /** Nombre del aspa cuando vacía el campo. */
  clearLabel?: string;
  /** Nombre del aspa cuando no hay nada escrito y solo cierra. */
  closeLabel?: string;
}

type Values = { grow: number; aside: number; text: number; clear: number };
const clamp = (n: number) => Math.min(1, Math.max(0, n)).toFixed(4);
const varsOf = (v: Values) => ({
  "--mochi-search-grow": v.grow.toFixed(4),
  "--mochi-search-aside": clamp(v.aside),
  "--mochi-search-text": clamp(v.text),
  "--mochi-search-clear": clamp(v.clear),
});

export const SearchField = forwardRef<HTMLInputElement, SearchFieldProps>(function SearchField(
  {
    value,
    defaultValue = "",
    onValueChange,
    collapse = false,
    children,
    icon = <SearchIcon size={18} />,
    className,
    asideClassName,
    openLabel = "Search",
    clearLabel = "Clear search",
    closeLabel = "Close search",
    disabled,
    ...rest
  },
  ref,
) {
  const [text, setText] = useControllable(value, defaultValue, onValueChange);
  const [opened, setOpened] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const lens = useRef<HTMLButtonElement>(null);
  const cross = useRef<HTMLButtonElement>(null);
  const filled = text !== "";
  const locked = disabled || rest.readOnly;
  // con algo escrito está abierto aunque nadie haya tocado la lupa: si no, se buscaría sin verse qué
  const open = opened || filled;

  // El movimiento va en muelles y no en transiciones de CSS: el teclado del iPhone congela la pantalla
  // al salir, y una transición sigue contando ese tiempo y se come el arranque. Aquí solo se escribe
  // cuánto lleva cada cosa; el aspecto y los anchos de pantalla son del CSS.
  const target: Values = { grow: open ? 1 : 0, aside: open ? 0 : 1, text: open ? 1 : 0, clear: filled ? 1 : 0 };
  const [initial] = useState(() => ({
    style: varsOf(target) as CSSProperties,
    "data-field": open ? "" : undefined,
    "data-aside": open ? undefined : "",
    "data-clear": filled ? "" : undefined,
  }));
  useSprings(
    target,
    (key, from, to) =>
      key === "grow" ? springs.morph : to > from ? { config: springs.fadeIn, delay: key === "clear" ? 0 : swap.enterDelay } : springs.fadeOut,
    v => {
      const el = root.current;
      if (!el) return;
      for (const [name, val] of Object.entries(varsOf(v))) el.style.setProperty(name, val);
      // lo que ya no se ve tampoco se puede tocar ni enfocar
      el.toggleAttribute("data-field", open || v.grow > 0.001);
      el.toggleAttribute("data-aside", !open || v.aside > 0.001);
      el.toggleAttribute("data-clear", filled || v.clear > 0.001);
      el.toggleAttribute("data-moving", (["aside", "text", "clear"] as const).some(k => Math.abs(v[k] - target[k]) > 0.001));
    },
  );

  // si ahora mismo es de los que se cierran en su lupa (en pantalla ancha no se ve)
  const folds = () => !!lens.current?.getClientRects().length;
  const show = () => {
    // flushSync: el foco solo entra en un campo que ya se ve, y tiene que llegar dentro del toque
    flushSync(() => setOpened(true));
    input.current?.focus({ preventScroll: true });
  };
  /** Vacía el campo y, si se cierra en su lupa, lo cierra. `toLens`: el foco vuelve a ella. */
  const clear = (toLens: boolean) => {
    const back = folds();
    flushSync(() => {
      setText("");
      setOpened(!back);
    });
    if (!back) input.current?.focus({ preventScroll: true });
    else if (toLens) lens.current?.focus({ preventScroll: true });
    // Safari no quita el foco al tocar el aspa: el teclado se quedaría hasta que el campo se esconde
    else input.current?.blur();
  };

  const field = (
    <div
      className={cx("mochi-search__field", className)}
      onFocus={() => {
        // mientras el foco siga aquí está abierto: aunque se borre el texto que traía, o la pantalla se
        // estreche y pase a ser una lupa
        if (collapse) setOpened(true);
      }}
      onBlur={(e: FocusEvent<HTMLDivElement>) => {
        // al aspa se llega con el tabulador, y al cambiar de ventana el foco sigue aquí
        if (e.currentTarget.contains(e.relatedTarget) || e.currentTarget.contains(document.activeElement)) return;
        setOpened(false);
      }}
      onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
        // Esc a mitad de componer una letra (una tilde, japonés) es del teclado
        if (e.key !== "Escape" || !(filled || (open && folds())) || locked || e.defaultPrevented || e.nativeEvent.isComposing) return;
        // marcado: la ventana que lo contenga no se cierra a la vez
        e.preventDefault();
        clear(true);
      }}
    >
      <TextField
        autoComplete="off"
        {...rest}
        ref={mergeRefs(ref, input)}
        type="search"
        size="sm"
        icon={icon}
        value={text}
        onValueChange={setText}
        disabled={disabled}
      />
      <button
        ref={cross}
        type="button"
        className="mochi-search__clear"
        aria-label={filled ? clearLabel : closeLabel}
        disabled={locked}
        // el foco se queda en el campo
        onPointerDown={e => e.preventDefault()}
        onClick={() => clear(document.activeElement === cross.current)}
      >
        <CloseIcon size={16} />
      </button>
    </div>
  );
  return (
    <div ref={root} {...initial} className="mochi-search" data-collapse={collapse === true ? "always" : collapse || undefined}>
      {collapse ? (
        <>
          {Children.toArray(children).length ? <div className={cx("mochi-search__aside", asideClassName)}>{children}</div> : null}
          <div className="mochi-search__lens" data-open={open || undefined}>
            <Button ref={lens} variant="surface" iconOnly aria-label={openLabel} aria-expanded={open} disabled={disabled} onClick={show}>
              {icon}
            </Button>
          </div>
        </>
      ) : null}
      {field}
    </div>
  );
});
