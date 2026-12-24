// Cada componente se puede renderizar en el servidor (Astro, Next.js) sin navegador.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement as h } from "react";
import { renderToString } from "react-dom/server";
import * as M from "../../dist/index.js";

const data = [1, 3, 2, 5].map((value, i) => ({ label: `D${i}`, value }));
const cases = {
  Button: h(M.Button, null, "Get started"),
  "Button cargando": h(M.Button, { status: "loading" }, "Save"),
  LinkButton: h(M.LinkButton, { href: "/plans" }, "See plans"),
  Switch: h(M.Switch, { defaultChecked: true, "aria-label": "Wi-Fi" }),
  SegmentedControl: h(M.SegmentedControl, { "aria-label": "Range", options: [{ value: "a", label: "A" }, { value: "b", label: "B" }] }),
  Slider: h(M.Slider, { "aria-label": "Volume", defaultValue: 30, icon: f => h(M.VolumeIcon, { level: f }) }),
  MediaPlayer: h(M.MediaPlayer, { title: "Night Drive", artist: "Soft Machines", duration: 160, defaultExpanded: true }),
  LineChart: h(M.LineChart, { data }),
  ChartCard: h(M.ChartCard, { label: "Revenue", value: 100, data, ranges: [{ value: "d", label: "Day" }] }),
  CommandPalette: h(M.CommandPalette, { open: true, onOpenChange() {}, commands: [{ id: "a", label: "A", onSelect() {} }] }),
  CommandPaletteTrigger: h(M.CommandPaletteTrigger, { onClick() {} }),
  Toaster: h(M.Toaster),
  MorphBox: h(M.MorphBox, { contentKey: "x" }, "Hello"),
  TextField: h(M.TextField, { label: "Email", defaultValue: "a@b.co", error: "Wrong", valid: false }),
  "TextField compacto": h(M.TextField, { size: "sm", label: "Search", type: "search" }),
  SearchField: h(M.SearchField, { label: "Search" }),
  "SearchField lupa": h(M.SearchField, { label: "Search", collapse: "md" }, h("p", null, "aside")),
  "TextField contraseña": h(M.TextField, { label: "Password", type: "password", description: "8+" }),
  Dialog: h(M.Dialog, { open: true, onOpenChange() {}, title: "Delete?", actions: h(M.Button, null, "OK") }),
  Menu: h(M.Menu, { items: [{ id: "a", label: "A", onSelect() {} }, { type: "separator" }] }, h(M.Button, { iconOnly: true, "aria-label": "More" }, h(M.MoreIcon))),
  Select: h(M.Select, { label: "Size", defaultValue: "m", options: [{ value: "s", label: "Small" }, { value: "m", label: "Medium" }] }),
  "Select compacto": h(M.Select, { label: "Sort", size: "sm", placeholder: "Sort by", options: [{ value: "a", label: "A" }] }),
  Tooltip: h(M.Tooltip, { content: "Copy" }, h(M.Button, { iconOnly: true, "aria-label": "Copy" }, h(M.CopyIcon))),
  Collapsible: h(M.Collapsible, { title: "Advanced" }, "Hidden content"),
  Accordion: h(M.Accordion, { defaultValue: ["a"] }, h(M.AccordionItem, { value: "a", title: "A" }, "One"), h(M.AccordionItem, { value: "b", title: "B" }, "Two")),
  Tabs: h(M.Tabs, { items: [{ value: "a", label: "A", content: "Panel A" }, { value: "b", label: "B", content: "Panel B" }] }),
  Presence: h(M.Presence, { show: true, collapse: true }, "Hi"),
  "Presence oculto": h(M.Presence, { show: false }, "Hi"),
  PresenceGroup: h(M.PresenceGroup, null, h("div", { key: "a" }, "A"), h("div", { key: "b" }, "B")),
  AutoHeight: h(M.AutoHeight, null, "Content"),
  ContextMenu: h(M.ContextMenu, { items: [{ id: "a", label: "A", onSelect() {} }] }, h("div", null, "Area")),
  Checkbox: h(M.Checkbox, { label: "Terms", defaultChecked: true, name: "terms", error: "Required" }),
  "Checkbox mixta": h(M.Checkbox, { "aria-label": "All", checked: "indeterminate" }),
  RadioGroup: h(M.RadioGroup, { label: "Plan", name: "plan", defaultValue: "a", options: [{ value: "a", label: "A", description: "One" }, { value: "b", label: "B", disabled: true }] }),
  Progress: h(M.Progress, { value: 40, label: "Upload", showValue: true }),
  "Progress indeterminado": h(M.Progress, { "aria-label": "Sync" }),
  ProgressRing: h(M.ProgressRing, { value: 100, "aria-label": "Done" }),
  "ProgressRing indeterminado": h(M.ProgressRing, { size: "sm", "aria-label": "Loading" }),
  Skeleton: h(M.Skeleton, { lines: 3 }),
  SkeletonSwap: h(M.SkeletonSwap, { loading: true, skeleton: h(M.Skeleton, { shape: "circle" }) }, "Content"),
  Popover: h(M.Popover, { label: "Filters", content: "Inside" }, h(M.Button, null, "Filters")),
  Drawer: h(M.Drawer, { open: true, onOpenChange() {}, title: "Menu" }, "Links"),
  ReorderList: h(M.ReorderList, { items: ["a", "b"], getKey: x => x, getLabel: x => x, onReorder() {}, renderItem: (x, { handle }) => h("div", null, handle, x) }),
  "Button a todo el ancho": h(M.Button, { fullWidth: true }, "Save"),
  "LinkButton a todo el ancho": h(M.LinkButton, { href: "/", fullWidth: true }, "Home"),
  TextArea: h(M.TextArea, { label: "Note", defaultValue: "Hello", description: "Optional", maxLength: 1000 }),
  Badge: h(M.Badge, { variant: "accent" }, "Approved"),
  ToggleGroup: h(M.ToggleGroup, { label: "Reasons", name: "r", defaultValue: ["b"], options: [{ value: "a", label: "A" }, { value: "b", label: "B" }] }),
  Avatar: h(M.Avatar, { name: "Ada Lovelace", src: "/ada.jpg" }),
  BottomNav: h(M.BottomNav, { "aria-label": "Main", current: "/b", items: [{ href: "/a", label: "A", icon: h(M.PlusIcon) }, { href: "/b", label: "B", icon: h(M.PlusIcon), count: 3 }], action: h(M.Button, { iconOnly: true, "aria-label": "Create" }, "+") }),
};

for (const [name, el] of Object.entries(cases)) {
  test(`SSR: ${name}`, () => {
    const html = renderToString(el);
    assert.equal(typeof html, "string");
  });
}

test("SSR: el nombre accesible del botón está en el HTML del servidor", () => {
  const html = renderToString(h(M.Button, null, "Get started"));
  assert.match(html, /class="mochi-sr"[^>]*>Get started</);
});

test("SSR: LinkButton es un enlace con la forma del botón y su nombre", () => {
  const html = renderToString(h(M.LinkButton, { href: "/plans", size: "lg" }, "See plans"));
  assert.match(html, /^<a [^>]*href="\/plans"/);
  assert.match(html, /class="mochi-morph mochi-button"/);
  assert.match(html, /data-size="lg"/);
  assert.doesNotMatch(html, /type="button"/);
  assert.match(html, /class="mochi-sr"[^>]*>See plans</);
  // con el enlace del framework (p. ej. Link de Next.js)
  const Link = props => h("a", { ...props, "data-framework": "" });
  assert.match(renderToString(h(M.LinkButton, { href: "/x", as: Link }, "Go")), /^<a [^>]*data-framework=""/);
});

test("SSR: el campo lleva su etiqueta y el error enlazado", () => {
  const html = renderToString(h(M.TextField, { label: "Email", error: "Wrong" }));
  assert.match(html, /<label[^>]*>Email<\/label>/);
  assert.match(html, /aria-invalid="true"/);
  assert.match(html, /aria-describedby="[^"]+"/);
});

test("SSR: el botón del menú anuncia que abre un menú", () => {
  const html = renderToString(h(M.Menu, { items: [] }, h(M.Button, { iconOnly: true, "aria-label": "More" }, h(M.MoreIcon))));
  assert.match(html, /aria-haspopup="menu"/);
  assert.match(html, /aria-expanded="false"/);
});

test("SSR: el selector es un combobox con su valor y un <select> para formularios", () => {
  const html = renderToString(h(M.Select, { label: "Size", name: "size", defaultValue: "m", options: [{ value: "s", label: "Small" }, { value: "m", label: "Medium" }] }));
  assert.match(html, /role="combobox"/);
  assert.match(html, /Medium/);
  assert.match(html, /<select[^>]*name="size"/);
});

test("SSR: una sección cerrada lleva su contenido, recogido, y lo anuncia", () => {
  const html = renderToString(h(M.Collapsible, { title: "Advanced" }, "Hidden content"));
  assert.match(html, /aria-expanded="false"/);
  assert.match(html, /Hidden content/);
  assert.match(html, /height:0/);
});

test("SSR: el panel de una pestaña se llama como su pestaña", () => {
  const html = renderToString(h(M.Tabs, { items: [{ value: "a", label: "Alpha", content: "Panel A" }] }));
  const labelledby = /role="tabpanel"[^>]*aria-labelledby="([^"]+)"/.exec(html)?.[1] ?? /aria-labelledby="([^"]+)"[^>]*role="tabpanel"/.exec(html)?.[1];
  assert.ok(labelledby);
  assert.match(html, new RegExp(`id="${labelledby}"[^>]*>Alpha<`));
});

test("SSR: Presence sin mostrar no pinta nada", () => {
  assert.equal(renderToString(h(M.Presence, { show: false }, "Hi")), "");
});

test("SSR: la casilla es un checkbox con su estado, su etiqueta y su valor para formularios", () => {
  const html = renderToString(h(M.Checkbox, { label: "Terms", defaultChecked: true, name: "terms" }));
  assert.match(html, /role="checkbox"/);
  assert.match(html, /aria-checked="true"/);
  const labelledby = /aria-labelledby="([^"]+)"/.exec(html)?.[1];
  assert.ok(labelledby);
  assert.match(html, new RegExp(`<label[^>]*id="${labelledby}"[^>]*>Terms</label>`));
  assert.match(html, /<input[^>]*name="terms"[^>]*checked/);
  assert.match(renderToString(h(M.Checkbox, { "aria-label": "All", checked: "indeterminate" })), /aria-checked="mixed"/);
});

test("SSR: el grupo de radios, con un solo Tab y el valor para formularios", () => {
  const html = renderToString(h(M.RadioGroup, { label: "Plan", name: "plan", defaultValue: "b", options: [{ value: "a", label: "A" }, { value: "b", label: "B" }] }));
  assert.match(html, /role="radiogroup"/);
  assert.equal(html.match(/role="radio"/g)?.length, 2);
  assert.equal(html.match(/tabindex="0"/g)?.length, 1);
  assert.match(html, /<input type="hidden" name="plan" value="b"/);
});

test("SSR: la barra de progreso anuncia su valor; indeterminada, sin él", () => {
  assert.match(renderToString(h(M.Progress, { value: 40, label: "Upload" })), /role="progressbar"[^>]*aria-valuenow="40"/);
  const ind = renderToString(h(M.Progress, { "aria-label": "Sync" }));
  assert.match(ind, /role="progressbar"/);
  assert.doesNotMatch(ind, /aria-valuenow/);
});

test("SSR: el esqueleto marca el contenedor como ocupado y lo dice", () => {
  const html = renderToString(h(M.SkeletonSwap, { loading: true, skeleton: h(M.Skeleton) }, "Content"));
  assert.match(html, /aria-busy="true"/);
  assert.match(html, />Loading</);
  assert.doesNotMatch(html, /Content/);
});

test("SSR: el botón del panel flotante anuncia que abre un diálogo; el panel no se pinta cerrado", () => {
  const html = renderToString(h(M.Popover, { label: "Filters", content: "Inside" }, h(M.Button, null, "Filters")));
  assert.match(html, /aria-haspopup="dialog"/);
  assert.match(html, /aria-expanded="false"/);
  assert.doesNotMatch(html, /Inside/);
});

test("SSR: la lista que se reordena lleva sus filas y un asa con nombre en cada una", () => {
  const html = renderToString(h(M.ReorderList, { "aria-label": "Tracks", items: ["Alpha", "Beta"], getKey: x => x, getLabel: x => x, onReorder() {}, renderItem: (x, { handle }) => h("div", null, handle, x) }));
  assert.match(html, /<ul[^>]*aria-label="Tracks"/);
  assert.equal(html.match(/<li/g)?.length, 2);
  assert.match(html, /aria-label="Reorder Alpha"/);
  assert.match(html, /aria-label="Reorder Beta"/);
});

// --- quinta revisión ----------------------------------------------------------------------

test("SSR: un botón escrito en un componente de servidor llega sin resolver y se resuelve (Next.js 16)", () => {
  // así entrega React el hijo que viene de un componente de servidor: una referencia diferida
  const lazy = el => {
    const payload = Object.assign(Promise.resolve(el), { status: "fulfilled", value: el });
    return { $$typeof: Symbol.for("react.lazy"), _payload: payload, _init: p => p.value };
  };
  const button = () => lazy(h(M.Button, null, "Open"));
  assert.match(renderToString(h(M.Tooltip, { content: "Hint" }, button())), /^<button[^>]*class="mochi-morph mochi-button"/);
  assert.match(renderToString(h(M.Popover, { label: "Filters", content: "Inside" }, button())), /aria-haspopup="dialog"/);
  assert.match(renderToString(h(M.Menu, { items: [] }, button())), /aria-haspopup="menu"/);
  assert.match(renderToString(h(M.ContextMenu, { items: [] }, lazy(h("div", null, "Area")))), /data-mochi-context/);
});

test("SSR: lo que tiene el tamaño fijado lo lleva ya en el HTML del servidor", () => {
  const tag = (html, cls) => new RegExp(`<[^>]*${cls}[^>]*>`).exec(html)?.[0] ?? "";
  assert.match(tag(renderToString(h(M.CommandPaletteTrigger, { onClick() {} })), "mochi-trigger"), /height:56px/);
  assert.match(tag(renderToString(h(M.MorphBox, { contentKey: "x", height: 48 }, "Hello")), "mochi-morph"), /height:48px/);
});

test("SSR: el alto de botones y selectores lo pone la hoja de estilos, y cargando también el ancho", () => {
  const css = readFileSync(new URL("../../dist/styles.css", import.meta.url), "utf8");
  // cargando es un círculo: sin el ancho, mediría 0 px hasta que llegara JavaScript
  const loading = renderToString(h(M.Button, { status: "loading" }, "Save"));
  assert.match(loading, /data-status="loading"/);
  assert.doesNotMatch(loading, /height:\d/);
  assert.match(css, /\.mochi-button:is\(\[data-status="?loading"?\][^{]*\{\s*width: ?var\(--_h\)/);
  assert.match(css, /--mochi-button-height-md, ?44px/);
  assert.match(css, /\.mochi-select__pill\s*\{\s*height: ?var\(--mochi-select-height-sm, ?40px\)/);
});

test("SSR: con la primera pestaña desactivada, la elegida y la parada de Tab son la siguiente", () => {
  const html = renderToString(h(M.SegmentedControl, { "aria-label": "Range", options: [{ value: "a", label: "Day", disabled: true }, { value: "b", label: "Week" }] }));
  const week = /<button[^>]*>Week<\/button>/.exec(html)?.[0] ?? "";
  assert.match(week, /aria-selected="true"/);
  assert.match(week, /tabindex="0"/);
  assert.match(/<button[^>]*>Day<\/button>/.exec(html)?.[0] ?? "", /tabindex="-1"/);
});

test("SSR: en las pestañas, solo la elegida apunta a su panel (los demás no existen)", () => {
  const items = ["a", "b", "c"].map(v => ({ value: v, label: v.toUpperCase(), content: `Panel ${v}` }));
  const html = renderToString(h(M.Tabs, { items }));
  const controls = [...html.matchAll(/aria-controls="([^"]+)"/g)].map(m => m[1]);
  assert.equal(controls.length, 1);
  assert.match(html, new RegExp(`role="tabpanel"[^>]*id="${controls[0]}"|id="${controls[0]}"[^>]*role="tabpanel"`));
});

test("SSR: la etiqueta del selector lo nombra sin leerse además como su valor", () => {
  const html = renderToString(h(M.Select, { label: "Size", defaultValue: "m", options: [{ value: "m", label: "Medium" }] }));
  assert.match(html, /<span[^>]*aria-hidden="true"[^>]*class="mochi-field__label[^>]*>Size<\/span>/);
});

test("SSR: un interruptor desactivado no viaja en el formulario", () => {
  const input = /<input[^>]*name="notify"[^>]*>/.exec(renderToString(h(M.Switch, { name: "notify", defaultChecked: true, disabled: true, "aria-label": "Notify" })))?.[0] ?? "";
  assert.match(input, / disabled=""/);
});

test("un tiempo o una duración sin número no pintan NaN", () => {
  assert.equal(M.formatTime(Number.NaN), "0:00");
  assert.equal(M.formatTime(Infinity), "0:00");
  assert.equal(M.formatTime(75), "1:15");
  const html = renderToString(h(M.MediaPlayer, { title: "Live", duration: Number.NaN, defaultExpanded: true }));
  assert.doesNotMatch(html, /NaN/);
  assert.match(html, /aria-valuemax="0"/);
});

test("la gráfica sin datos, o con etiquetas repetidas, se renderiza sin avisos", () => {
  const errors = [];
  const original = console.error;
  console.error = (...a) => errors.push(a.join(" "));
  try {
    assert.doesNotMatch(renderToString(h(M.LineChart, { data: [] })), /<tr/);
    const rows = renderToString(h(M.LineChart, { data: [{ label: "Mon", value: 1 }, { label: "Mon", value: 2 }] })).match(/<tr/g);
    assert.equal(rows?.length, 2);
  } finally {
    console.error = original;
  }
  assert.deepEqual(errors, []);
});

test("nearestIndex va en un módulo sin «use client»: se puede llamar desde un componente de servidor", async () => {
  const { readFileSync } = await import("node:fs");
  // la directiva, si la hubiera, sería la primera sentencia del módulo
  assert.doesNotMatch(readFileSync(new URL("../../dist/components/chartMath.js", import.meta.url), "utf8"), /^\s*["']use client["']/m);
  assert.equal(M.nearestIndex(0.5, 5), 2);
  assert.equal(M.nearestIndex(2, 5), 4);
});

test("cada icono se crea con una llamada marcada como pura (los que no se usan se pueden quitar)", async () => {
  const { readFileSync } = await import("node:fs");
  const lines = readFileSync(new URL("../../dist/icons/index.js", import.meta.url), "utf8").split("\n").filter(l => /^export const \w+Icon = /.test(l));
  assert.ok(lines.length >= 26);
  for (const l of lines) assert.match(l, /= \/\* @__PURE__ \*\/ make\(/);
});

test("SSR: a todo el ancho, el botón y el enlace lo marcan ya en el HTML (el CSS los estira antes de JavaScript)", () => {
  for (const el of [h(M.Button, { fullWidth: true }, "Save"), h(M.LinkButton, { href: "/", fullWidth: true }, "Home")]) {
    const html = renderToString(el);
    assert.match(html, /data-full-width="true"/);
    assert.doesNotMatch(html, /style="[^"]*width:/);
  }
  // con iconOnly no se estira
  assert.doesNotMatch(renderToString(h(M.Button, { fullWidth: true, iconOnly: true, "aria-label": "Add" }, "+")), /data-full-width/);
});

test("SSR: TextArea es un <textarea> con su etiqueta, sus líneas mínimas y su mensaje enlazado", () => {
  const html = renderToString(h(M.TextArea, { label: "Note", defaultValue: "Hi", minRows: 4, description: "Optional", maxLength: 1000 }));
  const id = html.match(/<textarea[^>]* id="([^"]+)"/)?.[1];
  assert.ok(id);
  assert.match(html, new RegExp(`<label[^>]* for="${id}"[^>]*>Note</label>`));
  assert.match(html, /<textarea[^>]* rows="4"/);
  assert.match(html, /<textarea[^>]* maxLength="1000"/);
  assert.match(html, />Hi<\/textarea>/);
  const desc = html.match(/aria-describedby="([^"]+)"/)?.[1];
  assert.match(html, new RegExp(`id="${desc}"[^>]*>.*Optional`));
  // con error, marcado
  assert.match(renderToString(h(M.TextArea, { label: "Note", error: "Required" })), /aria-invalid="true"/);
  // con más líneas que el mínimo, sale ya con ellas (hasta el máximo) y con sus límites de alto:
  // no salta al hidratar
  const tall = renderToString(h(M.TextArea, { label: "Note", defaultValue: "a\nb\nc\nd\ne", minRows: 3, maxRows: 4 }));
  assert.match(tall, /<textarea[^>]* rows="4"/);
  assert.match(tall, /style="min-height:3lh;max-height:4lh"/);
});

test("SSR: ToggleGroup es un grupo de botones con aria-pressed y viaja lo marcado (no lo desactivado)", () => {
  const html = renderToString(
    h(M.ToggleGroup, {
      label: "Reasons",
      name: "r",
      defaultValue: ["a", "c"],
      options: [{ value: "a", label: "Data" }, { value: "b", label: "Faces" }, { value: "c", label: "Colours", disabled: true }],
    }),
  );
  assert.match(html, /role="group"[^>]* aria-labelledby="[^"]+"/);
  assert.equal(html.match(/aria-pressed="true"/g)?.length, 2);
  assert.equal(html.match(/aria-pressed="false"/g)?.length, 1);
  assert.deepEqual([...html.matchAll(/<input type="hidden" name="r" value="([^"]+)"/g)].map(m => m[1]), ["a"]);
});

test("SSR: Badge es texto en una píldora de 24 px, sin papel interactivo", () => {
  const html = renderToString(h(M.Badge, { variant: "danger" }, "Changes"));
  assert.match(html, /^<span[^>]* class="mochi-morph mochi-badge"/);
  assert.match(html, /data-tone="danger"/);
  assert.match(html, /height:24px/);
  assert.doesNotMatch(html, /role=|tabindex/i);
});

test("SSR: Avatar se nombra con la persona y enseña sus iniciales; decorativo con alt vacío", () => {
  const html = renderToString(h(M.Avatar, { name: "Ada  King Lovelace", src: "/ada.jpg" }));
  assert.match(html, /role="img"[^>]* aria-label="Ada  King Lovelace"/);
  assert.match(html, /aria-hidden="true">AL</);
  assert.match(html, /<img[^>]* src="\/ada.jpg"[^>]* alt=""/);
  assert.match(renderToString(h(M.Avatar, { name: "álvaro" })), />Á</);
  assert.match(renderToString(h(M.Avatar, { name: "Linus", size: "lg" })), /data-state="error"/);
  const deco = renderToString(h(M.Avatar, { name: "Ada Lovelace", alt: "" }));
  assert.match(deco, /aria-hidden="true"/);
  assert.doesNotMatch(deco, /role="img"|aria-label/);
});

test("SSR: BottomNav es una navegación con nombre, enlaces de verdad y la actual marcada; el contador se lee una vez", () => {
  const Link = ({ href, children, ...rest }) => h("a", { href, "data-framework": "yes", ...rest }, children);
  const html = renderToString(
    h(M.BottomNav, {
      "aria-label": "Main",
      current: "designs",
      as: Link,
      items: [
        { href: "/feed", label: "Feed", icon: h(M.PlusIcon), count: 120, countLabel: "120 to review" },
        { href: "/designs", id: "designs", label: "Designs", icon: h(M.PlusIcon) },
      ],
    }),
  );
  assert.match(html, /<nav[^>]* aria-label="Main"/);
  assert.equal(html.match(/data-framework="yes"/g)?.length, 2);
  assert.match(html, /<a href="\/designs"[^>]* aria-current="page"/);
  assert.doesNotMatch(html, /<a href="\/feed"[^>]* aria-current/);
  // el número visible va oculto a lectores de pantalla; lo que oyen va aparte
  assert.match(html, /aria-hidden="true">99\+</);
  assert.match(html, /class="mochi-sr">, 120 to review</);
  assert.match(html, /data-placement="fixed"/);
  // sin opción actual, ninguna marcada
  assert.doesNotMatch(renderToString(h(M.BottomNav, { "aria-label": "Main", current: null, items: [{ href: "/a", label: "A", icon: null }] })), /aria-current/);
});

test("SSR: SearchField sale ya cerrado en su lupa, o abierto si trae texto", () => {
  const shut = renderToString(h(M.SearchField, { label: "Search", collapse: true }, "aside"));
  assert.match(shut, /data-collapse="always"/);
  assert.match(shut, /data-aside=""/);
  assert.doesNotMatch(shut, /data-field=""/);
  assert.match(shut, /--mochi-search-grow:0\.0000/);
  const open = renderToString(h(M.SearchField, { label: "Search", collapse: true, defaultValue: "ada" }, "aside"));
  assert.match(open, /data-field=""/);
  assert.doesNotMatch(open, /data-aside=""/);
  // sin lupa: ni botón ni lo de al lado
  assert.doesNotMatch(renderToString(h(M.SearchField, { label: "Search" })), /mochi-search__(lens|aside)/);
});
