"use client";
// Mensaje bajo un campo de texto (TextField, TextArea): la ayuda o el error entra con desenfoque y
// su fila crece o se recoge con un muelle.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useSprings } from "../motion/useSprings.js";
import { springs } from "../tokens.js";
import { markSizing, useElementSize } from "./useElementSize.js";
import { hasContent, readError } from "./choice.js";
import { AlertIcon } from "../icons/index.js";
import { Swap } from "../components/Swap.js";

/** `id` es el que enlaza el campo con `aria-describedby` (solo si hay mensaje: ver `hasFieldMessage`). */
export function FieldMessage({ id, description, error }: { id: string; description?: ReactNode; error?: ReactNode }) {
  const { showsError } = readError(error);
  const message = showsError ? error : description;
  const hasMessage = hasContent(message);
  const [msgInner, setMsgInner] = useState<HTMLDivElement | null>(null);
  const msgSize = useElementSize(msgInner);
  const msgBox = useRef<HTMLDivElement>(null);
  // la primera medida se coloca sin animar, y hasta entonces no se escribe el alto: un mensaje
  // que ya venía en el HTML del servidor se queda como está en vez de recogerse y volver a crecer
  const msgMeasured = useRef(false);
  useSprings(
    { h: msgSize?.height ?? 0 },
    springs.morph,
    ({ h }) => {
      const box = msgBox.current;
      if (!box || !msgSize) return;
      box.style.height = `${Math.max(0, h).toFixed(2)}px`;
      markSizing(box, Math.abs(h - msgSize.height) >= 0.5);
    },
    { immediate: msgSize !== null && !msgMeasured.current },
  );
  useEffect(() => {
    if (msgSize) msgMeasured.current = true;
  });
  const msgKey = !hasMessage ? "none" : showsError ? `e:${typeof error === "string" ? error : "node"}` : `d:${typeof description === "string" ? description : "node"}`;
  return (
    <div ref={msgBox} className="mochi-field__msg" style={{ height: msgSize?.height ?? (hasMessage ? undefined : 0) }}>
      <div ref={setMsgInner} className="mochi-field__msginner" id={id} aria-live="polite">
        <Swap id={msgKey}>
          {hasMessage ? (
            <span className="mochi-field__msgtext" data-kind={showsError ? "error" : "hint"}>
              {showsError ? <AlertIcon size={16} /> : null}
              <span>{message}</span>
            </span>
          ) : (
            <span />
          )}
        </Swap>
      </div>
    </div>
  );
}

/** Si el campo enseña algún mensaje (para enlazarlo con `aria-describedby`). */
export function hasFieldMessage(description: ReactNode, error: ReactNode): boolean {
  const { showsError } = readError(error);
  return hasContent(showsError ? error : description);
}
