// Turnos de los avisos, sin React. Se ve uno cada vez y el nuevo sustituye al anterior, con una
// excepción: un error no se quita para poner otra cosa, porque se perdería sin haberse leído. Lo que
// llega mientras tanto espera; quien los pinta decide cuándo ha dado tiempo a leerlo (ver Toast.tsx).

export interface Queued {
  /** Identidad del aviso: es la misma mientras solo se actualiza. */
  key: number;
  /** Nombre que le pone quien lo lanza. */
  id?: string;
  tone?: "solid" | "danger";
}

export interface ToastQueue<T extends Queued> {
  current: T | null;
  /** Errores, por orden de llegada, y detrás un aviso normal si ha sido lo último en llegar. */
  waiting: readonly T[];
}

export const EMPTY: ToastQueue<never> = { current: null, waiting: [] };

/** El aviso con ese `id` o ese número, esté a la vista o esperando. */
export function find<T extends Queued>(q: ToastQueue<T>, id: string | number): T | undefined {
  return (q.current ? [q.current, ...q.waiting] : q.waiting).find(t => t.key === id || t.id === id);
}

/** Añade un aviso, o actualiza el que ya hubiera con su mismo `id`. */
export function push<T extends Queued>(q: ToastQueue<T>, item: T): ToastQueue<T> {
  const { current, waiting } = q;
  const same = item.id === undefined ? undefined : find(q, item.id);
  const next = same ? { ...item, key: same.key } : item;
  const others = waiting.filter(w => w !== same);
  if (current?.tone !== "danger" || same === current) return { current: next, waiting: others };
  // entre los que esperan, un aviso normal cede el sitio al siguiente, como a la vista
  return { current, waiting: [...others.filter(w => w.tone === "danger"), next] };
}

/** Quita un aviso por su `id` o su número (sin decir cuál, el que está a la vista) y da paso al siguiente. */
export function drop<T extends Queued>(q: ToastQueue<T>, id?: string | number): ToastQueue<T> {
  const { current, waiting } = q;
  const gone = id === undefined ? current : find(q, id);
  if (!gone) return q;
  return gone === current ? { current: waiting[0] ?? null, waiting: waiting.slice(1) } : { current, waiting: waiting.filter(w => w !== gone) };
}
