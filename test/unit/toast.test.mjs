// Turnos de los avisos: solo se ve uno cada vez y lo nuevo sustituye a lo anterior, salvo que lo
// anterior sea un error. Y el id propio, que actualiza en vez de añadir.
import { test } from "node:test";
import assert from "node:assert/strict";
import { EMPTY, drop, push } from "../../dist/components/toastQueue.js";
import { toast } from "../../dist/index.js";

let key = 0;
const note = (id, extra) => ({ key: ++key, id, ...extra });
const error = (id, extra) => note(id, { tone: "danger", ...extra });
const queue = (...items) => items.reduce(push, EMPTY);
const names = q => [q.current?.id ?? null, ...q.waiting.map(w => w.id)];

test("avisos: el nuevo sustituye al anterior, también si el nuevo es un error", () => {
  assert.deepEqual(names(queue(note("a"), note("b"))), ["b"]);
  assert.deepEqual(names(queue(note("a"), error("e"))), ["e"]);
});

test("avisos: lo que llega con un error a la vista espera, y al quitarlo sale", () => {
  const q = queue(error("e"), note("a"));
  assert.deepEqual(names(q), ["e", "a"]);
  assert.deepEqual(names(drop(q, "e")), ["a"]);
  assert.deepEqual(names(drop(drop(q), "a")), [null]);
});

test("avisos: esperando, ningún error se pierde y un aviso normal queda solo si ha sido el último", () => {
  assert.deepEqual(names(queue(error("e1"), note("a"), note("b"))), ["e1", "b"]);
  assert.deepEqual(names(queue(error("e1"), error("e2"), error("e3"), note("a"))), ["e1", "e2", "e3", "a"]);
  assert.deepEqual(names(queue(error("e1"), note("a"), error("e2"))), ["e1", "e2"]);
});

test("avisos: repetir un id actualiza el que está a la vista, sin cambiar su identidad", () => {
  const first = error("net", { title: "Offline" });
  const q = queue(first, note("a"), error("net", { title: "Still offline" }));
  assert.equal(q.current.key, first.key);
  assert.equal(q.current.title, "Still offline");
  assert.deepEqual(names(q), ["net", "a"]);
  // y también si deja de ser un error: guardó al segundo intento
  const saved = push(queue(first), note("net", { title: "Saved" }));
  assert.equal(saved.current.title, "Saved");
  assert.equal(saved.waiting.length, 0);
});

test("avisos: repetir un id que está esperando no lo pone dos veces", () => {
  assert.deepEqual(names(queue(error("e1"), error("net"), error("e2"), error("net"))), ["e1", "e2", "net"]);
});

test("avisos: si el error a la vista se arregla (mismo id), lo que esperaba sigue esperando su turno, sin repetirse", () => {
  const q = queue(error("save"), error("net"), note("save", { title: "Saved" }));
  assert.deepEqual(names(q), ["save", "net"]);
  assert.deepEqual(names(push(q, error("net"))), ["net"]);
});

test("avisos: sin id no se confunden entre ellos", () => {
  const q = queue(error(undefined, { title: "One" }), error(undefined, { title: "Two" }));
  assert.equal(q.current.title, "One");
  assert.equal(q.waiting[0].title, "Two");
});

test("avisos: quitar uno por su id, su número o el que haya; uno que no está no cambia nada", () => {
  const q = queue(error("e"), note("a"));
  assert.deepEqual(names(drop(q, "a")), ["e"]);
  assert.deepEqual(names(drop(q, q.current.key)), ["a"]);
  assert.equal(drop(q, "nope"), q);
  assert.equal(drop(EMPTY), EMPTY);
});

test("toast() devuelve siempre un número, el mismo al repetir un id", () => {
  const a = toast({ title: "Offline", id: "net", tone: "danger" });
  assert.equal(typeof a, "number");
  assert.equal(toast({ title: "Offline", id: "net", tone: "danger" }), a);
  // con un error a la vista, lo demás espera: también lleva su número, y se conserva
  const b = toast({ title: "Saved", id: "save" });
  assert.notEqual(b, a);
  assert.equal(toast({ title: "Saved again", id: "save" }), b);
  toast.dismiss();
  toast.dismiss();
  assert.equal(typeof toast("Link copied"), "number");
  toast.dismiss();
});
