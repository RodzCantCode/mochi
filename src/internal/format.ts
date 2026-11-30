/** Segundos → "m:ss" (o "h:mm:ss" desde una hora). */
export function formatTime(seconds: number): string {
  // sin número (la duración de un audio antes de cargar es NaN; la de una emisión, Infinity): 0
  const s = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  const ss = String(r).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}
