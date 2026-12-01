"use client";
// Etiqueta de estado: una píldora pequeña que no se pulsa («Pendiente», «Aprobado»). Es la forma
// de Mochi: si cambia el texto, cambia de ancho con un muelle y el texto se funde; si cambia el
// tono, el nuevo crece desde el centro.
import { forwardRef, type HTMLAttributes, type ReactNode } from "react";
import { MorphBox } from "./MorphBox.js";
import { cx } from "../internal/cx.js";

export interface BadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  /**
   * Los mismos tonos que Button: `surface` (blanca con filo, lo neutro), `solid`, `accent` y
   * `danger`. Qué estado lleva cada tono lo decide cada proyecto.
   */
  variant?: "surface" | "solid" | "accent" | "danger";
  children: ReactNode;
}

const H = 24;

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(function Badge({ variant = "surface", children, className, ...rest }, ref) {
  return (
    <MorphBox
      ref={ref}
      as="span"
      tone={variant}
      radius="pill"
      contentKey={typeof children === "string" || typeof children === "number" ? String(children) : "node"}
      height={H}
      padding="0 10px"
      className={cx("mochi-badge", className)}
      {...rest}
    >
      {children}
    </MorphBox>
  );
});
