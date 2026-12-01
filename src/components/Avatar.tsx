"use client";
// Avatar: la foto de una persona en un círculo. Sin foto, o si no carga, sus iniciales; la foto
// entra con un fundido cuando llega.
import { forwardRef, useState, useRef, type HTMLAttributes } from "react";
import { useIsoLayoutEffect } from "../internal/useIsoLayoutEffect.js";
import { cx } from "../internal/cx.js";

export interface AvatarProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  /** Nombre de la persona: de él salen las iniciales y, si no hay `alt`, el nombre accesible. */
  name: string;
  /** Dirección de la foto. Sin ella, o si falla, se ven las iniciales. */
  src?: string | null;
  /** 32, 40 o 56 px. */
  size?: "sm" | "md" | "lg";
  /** Nombre accesible si no es `name`. Con `""`, decorativo (p. ej. con el nombre escrito al lado). */
  alt?: string;
}

/** Iniciales: la primera letra del primer nombre y la de la última palabra («Ada Lovelace» → «AL»). */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  const first = (w: string) => Array.from(w)[0] ?? "";
  const out = words.length > 1 ? first(words[0]!) + first(words[words.length - 1]!) : first(words[0]!);
  return out.toLocaleUpperCase();
}

type ImageState = "loading" | "loaded" | "error";

export const Avatar = forwardRef<HTMLSpanElement, AvatarProps>(function Avatar({ name, src, size = "md", alt, className, ...rest }, ref) {
  // sin JavaScript (o hasta hidratar) la foto se ve si carga y, si falla, quedan las iniciales
  // debajo; con JavaScript, la que aún no ha llegado entra con un fundido
  const [state, setState] = useState<ImageState | undefined>(undefined);
  const img = useRef<HTMLImageElement>(null);
  useIsoLayoutEffect(() => {
    const el = img.current;
    if (!el) return setState(undefined);
    // la que ya llegó (de la caché, o antes de hidratar) no espera al evento, que pudo pasar ya
    if (el.complete) setState(el.naturalWidth > 0 ? "loaded" : "error");
    else setState("loading");
  }, [src]);
  const label = alt ?? name;
  const decorative = label === "";
  return (
    <span
      ref={ref}
      className={cx("mochi-avatar", className)}
      data-size={size}
      data-state={src ? state : "error"}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative || undefined}
      {...rest}
    >
      <span className="mochi-avatar__initials" aria-hidden="true">
        {initialsOf(name)}
      </span>
      {src ? (
        <img
          ref={img}
          key={src}
          className="mochi-avatar__img"
          src={src}
          alt=""
          aria-hidden="true"
          draggable={false}
          onLoad={() => setState("loaded")}
          onError={() => setState("error")}
        />
      ) : null}
    </span>
  );
});
