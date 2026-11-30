// Cálculo de la gráfica que no necesita el navegador. Va aparte, sin "use client", para que
// también se pueda llamar desde un componente de servidor (como el filtro de la paleta).

/** Índice del punto más cercano a una x (0–1 sobre el ancho). */
export function nearestIndex(fraction: number, count: number): number {
  if (count <= 1) return 0;
  return Math.min(count - 1, Math.max(0, Math.round(fraction * (count - 1))));
}
