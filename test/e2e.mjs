// Pruebas de interacción sobre el banco de pruebas compilado, con Playwright.
// Uso: npm run test:e2e   (compila la librería y el banco, los sirve y los recorre)
//      E2E_BROWSER=webkit npm run test:e2e   (lo mismo en WebKit, el motor de Safari)
// Deja capturas en test/out/ para revisarlas a ojo.
import { chromium, webkit } from "playwright";
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { execSync } from "node:child_process";
import { nestedRadius } from "../scripts/nested-radius.mjs";

const ENGINE = process.env.E2E_BROWSER === "webkit" ? "webkit" : "chromium";
// colores forzados y zonas seguras solo se pueden emular en Chromium
const CHROMIUM = ENGINE === "chromium";
const OUT = CHROMIUM ? "test/out" : "test/out/webkit";
// en Safari de Mac, Tab solo salta entre campos; Opción+Tab recorre también botones y enlaces
const TAB = CHROMIUM ? "Tab" : "Alt+Tab";
const SHIFT_TAB = CHROMIUM ? "Shift+Tab" : "Alt+Shift+Tab";

execSync("npx vite build --logLevel error", { stdio: "inherit" });
// también en modo desarrollo: ahí React renderiza dos veces seguidas (StrictMode) y salen fallos
// que la versión compilada no enseña
execSync(`npx vite build --logLevel error --mode development --outDir ../${OUT}/dev --emptyOutDir`, {
  stdio: "inherit",
  env: { ...process.env, NODE_ENV: "development" },
});
const ROOT = "playground-dist";
mkdirSync(OUT, { recursive: true });

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".svg": "image/svg+xml" };
const serve = root =>
  createServer((req, res) => {
    let p = join(root, decodeURIComponent(new URL(req.url, "http://x").pathname));
    if (existsSync(p) && statSync(p).isDirectory()) p = join(p, "index.html");
    if (!existsSync(p)) return res.writeHead(404).end();
    res.writeHead(200, { "content-type": TYPES[extname(p)] ?? "application/octet-stream" }).end(readFileSync(p));
  }).listen(0);
const server = serve(ROOT);
const devServer = serve(`${OUT}/dev`);
const URL_ = `http://localhost:${server.address().port}/`;
const DEV_URL = `http://localhost:${devServer.address().port}/`;

const results = [];
const check = (name, ok, detail = "") => results.push({ name, ok: !!ok, detail });
const sleep = ms => new Promise(r => setTimeout(r, ms));

const browser = await (CHROMIUM ? chromium : webkit).launch();
const errors = [];
async function open(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 1500 }, ...opts });
  const page = await ctx.newPage();
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => m.type() === "error" && errors.push(m.text()));
  await page.goto(URL_);
  await page.evaluate(() => document.fonts.ready);
  await sleep(300);
  return page;
}
const box = async loc => (await loc.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };
// nombre del elemento enfocado (los botones de Mochi repiten su texto para lectores de pantalla)
const focusedName = p => p.evaluate(() => { const a = document.activeElement; return a?.getAttribute("aria-label") ?? a?.querySelector(".mochi-sr")?.textContent ?? a?.textContent; });
// el de las casillas y los radios, que se nombran con su etiqueta (aria-labelledby)
const focusedLabel = p => p.evaluate(() => { const id = document.activeElement?.getAttribute("aria-labelledby"); return id ? document.getElementById(id)?.textContent : null; });
// escala en x de un elemento transformado con scale()
const scaleOf = loc => loc.evaluate(e => { const t = getComputedStyle(e).transform; return t === "none" ? 1 : new DOMMatrix(t).a; });
// abrir con el teclado (foco e Intro). Safari no enfoca un botón al pulsarlo con el ratón (el clic
// incluso le quita el foco): en WebKit no habría botón al que devolver el foco ni del que crecer
const focusClick = async loc => {
  await loc.focus();
  await loc.press("Enter");
};
// muestras de algo en cada fotograma durante `ms` (se recogen en la página)
const sampleFrames = (p, fn, ms) =>
  p.evaluate(([src, ms]) => new Promise(done => {
    const f = new Function(`return (${src})()`);
    const out = [], t0 = performance.now();
    // si algo falla (p. ej. el elemento ya no está), se apunta null en vez de quedarse colgada
    const tick = () => { try { out.push(f()); } catch { out.push(null); } if (performance.now() - t0 < ms) requestAnimationFrame(tick); else done(out); };
    requestAnimationFrame(tick);
  }), [fn.toString(), ms]);

// lo que mueve el sistema: solo esto, con E2E_ONLY=system
const systemChecks = async (label, url) => {
  const sy = await open({ viewport: { width: 390, height: 780 } });
  await sy.goto(url + "#/_cases/toast");
  await sleep(500);
  await sy.evaluate(() => {
    window.__sheet = () => document.querySelector(".mochi-dialog")?.getBoundingClientRect().top ?? null;
    window.__on = sel => [...(document.querySelector(sel)?.getAnimations() ?? [])].flatMap(a => Object.keys(a.effect.getKeyframes()[0])).filter(k => ["transform", "opacity", "filter"].includes(k)).sort().join();
    window.__freeze = ms => { const t = performance.now(); while (performance.now() - t < ms); };
  });
  const toggle = async id => { await sy.evaluate(i => document.getElementById(i).click(), id); };
  const shut = async () => { await sy.keyboard.press("Escape"); await sleep(1100); };
  // el movimiento es el del muelle `morph`, del borde de abajo a su sitio, y al acabar no queda nada
  await toggle("open-sheet");
  await sy.waitForFunction(() => window.__on(".mochi-dialog"));
  const anims = await sy.evaluate(() => [window.__on(".mochi-dialog"), window.__on(".mochi-dialog-scrim")]);
  const ys = (await sampleFrames(sy, () => window.__sheet(), 700)).filter(y => y !== null);
  await sleep(400);
  const rest = await sy.evaluate(() => [window.__sheet(), document.querySelector(".mochi-dialog").getAnimations().length]);
  check(`${label}: la hoja y su fondo los mueve él, y al llegar no deja nada en marcha`, anims.join("|") === "transform|opacity" && ys.length > 10 && ys[0] > rest[0] + 100 && rest[1] === 0, JSON.stringify([anims, ys.length, ys[0], rest]));
  await shut();
  check(`${label}: la hoja cerrada se desmonta`, (await sy.locator(".mochi-dialog-root").count()) === 0);
  // atascada nada más empezar, no se queda atrás: por el medio, y luego en su sitio
  await toggle("open-sheet");
  await sy.waitForFunction(() => window.__on(".mochi-dialog"));
  const stuck = await sy.evaluate(async () => {
    const top = window.__sheet();
    const frame = () => new Promise(r => requestAnimationFrame(r));
    await frame(); await frame();
    const a = window.__sheet();
    window.__freeze(200);
    await frame(); await frame();
    return [top, a, window.__sheet()];
  });
  await sleep(700);
  check(`${label}: con la página atascada, la hoja sigue subiendo`, stuck[2] < stuck[1] - 100, JSON.stringify(stuck));
  // cerrar y volver a abrir a medio camino: ni saltos ni hojas de más
  const jumps = sampleFrames(sy, () => window.__sheet(), 1500);
  await sy.keyboard.press("Escape");
  await sleep(130);
  await toggle("open-sheet");
  await sleep(110);
  await sy.keyboard.press("Escape");
  await sleep(110);
  await toggle("open-sheet");
  const path = (await jumps).filter(y => y !== null);
  const leap = Math.max(...path.slice(1).map((y, i) => Math.abs(y - path[i])));
  const back = await sy.evaluate(() => [window.__sheet(), document.querySelectorAll(".mochi-dialog").length]);
  check(`${label}: abrir y cerrar deprisa no da saltos`, leap < 60 && Math.abs(back[0] - rest[0]) < 1 && back[1] === 1, `salto máximo ${leap.toFixed(0)} px, acaba en ${back[0]}`);
  // agarrarla mientras sube: manda el dedo, y al soltarla vuelve
  await shut();
  await toggle("open-sheet");
  await sy.waitForFunction(y => (window.__sheet() ?? 1e4) < y + 60, rest[0]);
  const h = await box(sy.locator(".mochi-dialog__grab"));
  await sy.mouse.move(h.x + h.width / 2, h.y + 14);
  await sy.mouse.down();
  await sy.mouse.move(h.x + h.width / 2, h.y + 34, { steps: 4 });
  await sleep(60);
  const held = await sy.evaluate(() => [window.__sheet(), document.querySelector(".mochi-dialog").getAnimations().length]);
  await sleep(120);
  const still = await sy.evaluate(() => window.__sheet());
  await sy.mouse.up();
  await sleep(900);
  check(`${label}: con el dedo encima manda el dedo, y al soltar vuelve a su sitio`, held[1] === 0 && Math.abs(still - held[0]) < 0.5 && still > rest[0] + 10 && Math.abs((await sy.evaluate(() => window.__sheet())) - rest[0]) < 0.5, JSON.stringify([held, still]));
  await shut();
  // panel lateral
  await toggle("open-drawer");
  await sy.waitForFunction(() => window.__on(".mochi-drawer"));
  const dr = await sy.evaluate(() => [window.__on(".mochi-drawer"), window.__on(".mochi-drawer__content"), window.__on(".mochi-drawer-scrim")]);
  await sleep(1200);
  const end = await sy.evaluate(() => { const p = document.querySelector(".mochi-drawer"), c = document.querySelector(".mochi-drawer__content"); return [p.getAnimations().length, getComputedStyle(p).opacity, c.style.opacity, c.style.filter, Math.round(innerWidth - p.getBoundingClientRect().right)]; });
  check(`${label}: el panel lateral entero, y en reposo sin filtros`, dr.join("|") === "transform|filter,opacity|opacity" && end.join() === "0,1,,,8", JSON.stringify([dr, end]));
  await shut();
  check(`${label}: el panel cerrado se desmonta`, (await sy.locator(".mochi-drawer-root").count()) === 0);
  // la ventana que crece cambia de tamaño: entera en la página
  await sy.locator("#open-center").focus();
  await toggle("open-center");
  await sleep(80);
  const mid = await sy.evaluate(() => [".mochi-dialog", ".mochi-dialog__content", ".mochi-dialog-scrim"].map(q => window.__on(q)).join(""));
  await sleep(900);
  check(`${label}: lo que cambia de tamaño se queda en la página, entero`, mid === "" && (await sy.locator(".mochi-dialog").count()) === 1, mid);
  await shut();
  // el botón se hunde y vuelve
  const btn = await box(sy.locator("#open-center"));
  // Safari le quita el foco al pulsarlo con el ratón, y perder el foco lo suelta
  await sy.evaluate(() => document.activeElement.blur());
  await sy.mouse.move(btn.x + btn.width / 2, btn.y + btn.height / 2);
  await sy.mouse.down();
  await sleep(350);
  const down = await scaleOf(sy.locator("#open-center"));
  await sy.mouse.move(2, 2);
  await sleep(600);
  const up = await sy.locator("#open-center").evaluate(e => [e.style.transform, e.getAnimations().length]);
  await sy.mouse.up();
  check(`${label}: el botón se hunde al pulsarlo y vuelve sin dejar nada escrito`, Math.abs(down - 0.965) < 0.001 && up[0] === "" && up[1] === 0, JSON.stringify([down, up]));
  await sy.context().close();

  // se cierra a medio subir, su botón se va en el mismo cambio y la página se atasca: son dos cambios
  // de destino en un fotograma, cada uno de unos valores (la hoja se quedaba en pantalla, sin poder cerrarla)
  const lo = await open({ viewport: { width: 390, height: 780 } });
  await lo.goto(url + "#/_cases/lost-origin");
  await sleep(500);
  await focusClick(lo.locator("#del-b"));
  await sleep(150);
  await lo.evaluate(() => new Promise(r => requestAnimationFrame(() => {
    document.getElementById("confirm").click();
    const t = performance.now();
    while (performance.now() - t < 80);
    r();
  })));
  await sleep(1200);
  const left = await lo.evaluate(() => [document.querySelectorAll(".mochi-dialog-root").length, document.activeElement.id]);
  check(`${label}: la hoja se va aunque su botón desaparezca y la página se atasque`, left.join() === "0,del-c", JSON.stringify(left));
  await lo.context().close();

  // con «reducir movimiento», nada: en su sitio al momento
  const rm = await open({ viewport: { width: 390, height: 780 }, reducedMotion: "reduce" });
  await rm.goto(url + "#/_cases/toast");
  await sleep(500);
  await rm.locator("#open-sheet").click();
  await rm.waitForSelector(".mochi-dialog");
  const calm = new Set((await sampleFrames(rm, () => Math.round(document.querySelector(".mochi-dialog").getBoundingClientRect().bottom), 300)).slice(2));
  const none = await rm.evaluate(() => document.querySelector(".mochi-dialog").getAnimations().length);
  await rm.keyboard.press("Escape");
  await sleep(200);
  check(`${label}: con «reducir movimiento» la hoja sale y se va al momento`, [...calm].join() === "772" && none === 0 && (await rm.locator(".mochi-dialog-root").count()) === 0, JSON.stringify([[...calm], none]));
  await rm.context().close();
};

// como sampleFrames, pero leyendo cada fotograma tal como se va a pintar: un ResizeObserver recién
// creado avisa cuando ya han contestado los de la página, y entre fotogramas puede haber cambios que
// nadie llega a ver
const samplePainted = (p, fn, ms) =>
  p.evaluate(([src, ms]) => new Promise(done => {
    const f = new Function(`return (${src})()`);
    const out = [], t0 = performance.now();
    const tick = () => {
      const ro = new ResizeObserver(() => { ro.disconnect(); try { out.push(f()); } catch { out.push(null); } });
      ro.observe(document.body);
      if (performance.now() - t0 < ms) requestAnimationFrame(tick); else setTimeout(() => done(out), 50);
    };
    requestAnimationFrame(tick);
  }), [fn.toString(), ms]);

// una ventana en la que se abre un hueco: solo esto, con E2E_ONLY=dialog
const dialogSizeChecks = async (label, url) => {
  // [pantalla, caso, si la casilla tiene que quedarse quieta]
  for (const [name, viewport, id, still] of [
    ["ventana con el borde de abajo quieto", { width: 1280, height: 950 }, "dialog-pinned", true],
    ["ventana centrada", { width: 1280, height: 950 }, "dialog-centered", false],
    ["ventana sin sitio por arriba", { width: 1280, height: 620 }, "dialog-pinned", false],
    ["hoja", { width: 390, height: 780 }, "dialog-pinned", true],
  ]) {
    const p = await open({ viewport });
    await p.goto(url + `#/_cases/${id}`);
    await sleep(400);
    await focusClick(p.locator("#open-pin"));
    await sleep(1100);
    for (const act of ["abrir", "cerrar"]) {
      const frames = samplePainted(p, () => {
        const r = q => document.querySelector(q).getBoundingClientRect();
        const d = r(".mochi-dialog"), c = r(".mochi-dialog__content");
        return [document.querySelector('.mochi-dialog [role="checkbox"]').getBoundingClientRect().top, d.top, d.bottom, d.height - c.height];
      }, 900);
      await p.evaluate(() => document.querySelector('.mochi-dialog [role="checkbox"]').click());
      const f = (await frames).filter(Boolean);
      const span = i => Math.max(...f.map(v => v[i])) - Math.min(...f.map(v => v[i]));
      // la ventana mide en cada fotograma lo que mide lo de dentro: ni lo recorta ni le sobra
      const gap = Math.max(...f.map(v => Math.abs(v[3])));
      check(`${label}: ${name}, al ${act} un hueco mide siempre lo que lo de dentro`, f.length > 15 && span(1) > 20 && gap < 1.1, `desfase máximo ${gap.toFixed(1)} px`);
      if (still) check(`${label}: ${name}, al ${act} un hueco lo de debajo no se mueve`, span(0) < 1.1 && span(2) < 1.1, `casilla ${span(0).toFixed(1)} px, borde ${span(2).toFixed(1)} px`);
      else {
        // se recoloca de una vez, sin pasarse de largo y volver
        const from = f[0][0], to = f.at(-1)[0], past = Math.max(...f.map(v => (v[0] - to) * Math.sign(to - from)));
        const h = await p.evaluate(() => innerHeight), d = f.at(-1);
        check(`${label}: ${name}, al ${act} un hueco se recoloca sin pasarse, dentro de la pantalla`, past < 4 && d[1] >= 23 && d[2] <= h - 23, `se pasa ${past.toFixed(1)} px, de ${d[1]} a ${d[2]}`);
      }
      await sleep(300);
    }
    await p.context().close();
  }

  // lo que no es solo un hueco que se abre se sigue animando, sin saltos
  const sizes = async kind => {
    const p = await open({ viewport: { width: 1280, height: 950 } });
    await p.goto(url + `#/_cases/dialog-${kind}`);
    await sleep(400);
    await focusClick(p.locator("#open-size"));
    await sleep(1100);
    return p;
  };
  const painted = (p, id, ms = 900) => {
    const frames = samplePainted(p, () => {
      const d = document.querySelector(".mochi-dialog");
      return d ? [d.getBoundingClientRect().height, +getComputedStyle(d).opacity] : [0, 0];
    }, ms);
    return p.evaluate(i => document.getElementById(i).click(), id).then(() => frames);
  };
  const leapOf = f => Math.max(...f.slice(1).map((v, i) => Math.abs(v[0] - f[i][0])));
  for (const [kind, id, name] of [["auto", "own", "lo que un AutoHeight sujeta"], ["mixed", "act", "un bloque que aparece de golpe junto a un hueco"]]) {
    const p = await sizes(kind);
    const f = await painted(p, id);
    check(`${label}: ${name} no da un salto`, f.at(-1)[0] - f[0][0] > 150 && leapOf(f) < 110, `salto máximo ${leapOf(f).toFixed(0)} px de ${(f.at(-1)[0] - f[0][0]).toFixed(0)}`);
    await p.context().close();
  }
  // un bloque que se cambia por un hueco del mismo alto: baja y sube, pero sin dar un salto
  const sw = await sizes("swap");
  const swf = await painted(sw, "act");
  check(`${label}: un bloque que se cambia por un hueco igual no da un salto`, leapOf(swf) < 60 && Math.abs(swf.at(-1)[0] - swf[0][0]) < 1, `salto máximo ${leapOf(swf).toFixed(0)} px`);
  await sw.context().close();
  // con muchos huecos a la vez, o con una separación que aparece de golpe, la sigue igual
  for (const [kind, name, slack] of [["many", "veinte huecos a la vez", 1.5], ["gap", "un hueco con separación", 13], ["columns", "huecos en columnas", 1.5]]) {
    const p = await sizes(kind);
    for (const act of ["abrir", "cerrar"]) {
      const frames = samplePainted(p, () => {
        const r = q => document.querySelector(q).getBoundingClientRect();
        return [r(".mochi-dialog").height - r(".mochi-dialog__content").height, r("#below").top, performance.now()];
      }, 900);
      await p.evaluate(() => document.getElementById("act").click());
      const f = await frames;
      const gap = Math.max(...f.map(v => Math.abs(v[0])));
      const long = Math.max(...f.slice(1).map((v, i) => v[2] - f[i][2]));
      check(`${label}: ${name}, al ${act} la ventana los sigue sin atascarse`, f.length > 15 && gap < slack && long < 200, `desfase ${gap.toFixed(1)} px, fotograma más largo ${long.toFixed(0)} ms`);
      await sleep(300);
    }
    await p.context().close();
  }
  const ex = await sizes("exit");
  // vuelve a su botón: entre el alto sin el hueco y el del botón tiene que haber fotogramas intermedios
  const closing = (await painted(ex, "act", 1500)).filter(v => v[0] > 45 && v[0] < 110).length;
  check(`${label}: cerrarla al acabar de cerrarse un hueco la cierra con su movimiento`, (await ex.locator(".mochi-dialog-root").count()) === 0 && closing >= 3, `${closing} fotogramas intermedios`);
  await ex.context().close();
  const fr = await sizes("fraction");
  const rests = [];
  for (let i = 0; i < 4; i++) {
    await fr.click("#act");
    await sleep(1400);
    rests.push(await fr.evaluate(() => { const d = document.querySelector(".mochi-dialog"); return [d.style.transform, d.style.height].join(" "); }));
  }
  check(`${label}: en reposo se queda en píxeles enteros`, rests.every(r => !/\.(?!00)\d\d?px/.test(r)), rests.join(" | "));
  await fr.context().close();
};

main: try {
  if (process.env.E2E_ONLY === "dialog") {
    await dialogSizeChecks("ventana", URL_);
    await dialogSizeChecks("ventana, en desarrollo", DEV_URL);
    check("sin errores en la consola", errors.length === 0, errors.join(" | "));
    break main;
  }
  if (process.env.E2E_ONLY === "system") {
    await systemChecks("sistema", URL_);
    await systemChecks("sistema, en desarrollo", DEV_URL);
    check("sin errores en la consola", errors.length === 0, errors.join(" | "));
    break main;
  }
  const page = await open();
  await page.screenshot({ path: `${OUT}/light.png`, fullPage: true });

  // --- interruptor
  const sw = page.locator("#sw-notify");
  const knob = sw.locator(".mochi-switch__knob");
  const k0 = await box(knob);
  await sw.click();
  await sleep(700);
  const k1 = await box(knob);
  check("switch: al pulsar queda encendido", (await sw.getAttribute("aria-checked")) === "true");
  check("switch: la bolita se desplaza a la derecha", k1.x - k0.x > 15, `${k0.x} → ${k1.x}`);
  await sw.focus();
  await page.keyboard.press("Space");
  check("switch: la barra espaciadora lo apaga", (await sw.getAttribute("aria-checked")) === "false");

  // --- pestañas
  const seg = page.locator('[data-demo="segmented"] [role="tablist"]');
  await seg.getByRole("tab", { name: "Week" }).click();
  await sleep(700);
  const ind = await box(seg.locator(".mochi-seg__indicator"));
  const wk = await box(seg.getByRole("tab", { name: "Week" }));
  check("pestañas: al pulsar se selecciona", (await seg.getByRole("tab", { name: "Week" }).getAttribute("aria-selected")) === "true");
  check("pestañas: el indicador acaba justo sobre la pestaña", Math.abs(ind.x - wk.x) < 1.5 && Math.abs(ind.width - wk.width) < 1.5, `ind ${ind.x}/${ind.width} tab ${wk.x}/${wk.width}`);
  await page.keyboard.press("ArrowRight");
  check("pestañas: la flecha selecciona y enfoca la siguiente", (await page.evaluate(() => document.activeElement?.textContent)) === "Month");
  // a mitad de camino el indicador se estira (el borde delantero adelanta al trasero)
  await seg.getByRole("tab", { name: "Day" }).click();
  await sleep(90);
  const mid = await box(seg.locator(".mochi-seg__indicator"));
  check("pestañas: a mitad de camino el indicador se estira", mid.width > wk.width * 1.15, `ancho ${mid.width.toFixed(1)} vs ${wk.width}`);

  // --- slider
  const sl = page.getByRole("slider", { name: "Volume" });
  await sl.focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
  check("slider: las flechas suben el valor", (await sl.getAttribute("aria-valuenow")) === "43");
  const sb = await box(sl);
  await page.mouse.move(sb.x + sb.width * 0.5, sb.y + sb.height / 2);
  await page.mouse.down();
  await page.mouse.move(sb.x + sb.width * 1.6, sb.y + sb.height / 2, { steps: 12 });
  await sleep(50);
  const shapeHeld = await box(sl.locator(".mochi-slider__shape"));
  check("slider: arrastrado más allá del final vale el máximo", (await sl.getAttribute("aria-valuenow")) === "100");
  check("slider: la forma se estira al pasarse", shapeHeld.width > sb.width + 20, `${shapeHeld.width.toFixed(1)} vs ${sb.width}`);
  await page.screenshot({ path: `${OUT}/slider-stretch.png`, clip: { x: sb.x - 40, y: sb.y - 40, width: sb.width * 1.8, height: 130 } });
  await page.mouse.up();
  await sleep(900);
  const shapeRest = await box(sl.locator(".mochi-slider__shape"));
  check("slider: al soltar vuelve a su tamaño", Math.abs(shapeRest.width - sb.width) < 1, `${shapeRest.width.toFixed(1)} vs ${sb.width}`);

  // --- botón
  const btn = page.getByRole("button", { name: "Get started" });
  await btn.click();
  await sleep(150);
  check("botón: pasa a cargando", (await btn.getAttribute("aria-busy")) === "true");
  await sleep(450);
  const bl = await box(btn);
  check("botón: cargando es un círculo", Math.abs(bl.width - bl.height) < 1.5, `${bl.width}×${bl.height}`);
  await page.screenshot({ path: `${OUT}/button-loading.png`, clip: { x: bl.x - 120, y: bl.y - 30, width: 360, height: bl.height + 60 } });
  await sleep(1000);
  check("botón: termina en hecho", (await btn.getAttribute("data-status")) === "success");
  await sleep(1500);
  check("botón: vuelve a su estado normal", (await btn.getAttribute("data-status")) === "idle");

  // al cargar y volver, el botón encoge en su hueco: los de al lado no se mueven
  await page.evaluate(() => {
    const pick = n => [...document.querySelectorAll("button.mochi-morph")].find(e => e.querySelector(".mochi-sr")?.textContent === n);
    const a = pick("Get started"), c = pick("Upgrade");
    const xs = (window.__neighbors = []);
    const t0 = performance.now();
    const tick = () => {
      xs.push([a.getBoundingClientRect().x, c.getBoundingClientRect().x]);
      if (performance.now() - t0 < 2600) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await sleep(2700);
  const nb = await page.evaluate(() => window.__neighbors);
  const drift = Math.max(...nb.map(([a, c]) => Math.max(Math.abs(a - nb[0][0]), Math.abs(c - nb[0][1]))));
  check("botón: al cargar y volver no mueve a los de al lado", nb.length > 30 && drift < 0.5, `se movieron ${drift.toFixed(1)} px`);

  // --- reproductor
  const toggle = page.locator(".mochi-player__toggle");
  await toggle.click();
  await sleep(800);
  const pl = await box(page.locator(".mochi-player"));
  check("reproductor: se abre", (await toggle.getAttribute("aria-expanded")) === "true" && Math.abs(pl.height - 236) < 1 && Math.abs(pl.width - 344) < 1, `alto ${pl.height}`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
  check("reproductor: play pasa a pausa", await page.getByRole("button", { name: "Pause", exact: true }).isVisible());
  const scrub = page.getByRole("slider", { name: "Seek Night Drive" });
  const t0 = Number(await scrub.getAttribute("aria-valuenow"));
  await scrub.focus();
  await page.keyboard.press("ArrowRight");
  const t1 = Number(await scrub.getAttribute("aria-valuenow"));
  check("reproductor: la flecha adelanta 5 s", t1 - t0 >= 4 && t1 - t0 <= 6, `${t0} → ${t1}`);
  await sleep(400);
  await page.screenshot({ path: `${OUT}/player.png`, clip: { x: pl.x - 30, y: pl.y - 30, width: pl.width + 60, height: pl.height + 60 } });

  // --- gráfica
  const chart = page.locator(".mochi-chart");
  const cb = await box(chart);
  await page.mouse.move(cb.x + cb.width * 0.52, cb.y + cb.height * 0.5);
  await sleep(500);
  const tipOpacity = await page.locator(".mochi-chart__tip").evaluate(e => Number(getComputedStyle(e).opacity));
  const live = await chart.locator('[aria-live="polite"]').textContent();
  check("gráfica: al pasar el puntero aparece el tooltip", tipOpacity > 0.9 && /Mar \d+: \$/.test(live ?? ""), `opacidad ${tipOpacity}, «${live}»`);
  await page.screenshot({ path: `${OUT}/chart-hover.png`, clip: { x: cb.x - 30, y: cb.y - 200, width: cb.width + 60, height: cb.height + 240 } });
  await page.mouse.move(10, 10);

  // --- paleta ⌘K
  await page.keyboard.press("Meta+k");
  await sleep(450);
  const dialog = page.getByRole("dialog", { name: "Command palette" });
  check("paleta: ⌘K la abre con el foco en la búsqueda", (await dialog.isVisible()) && (await page.evaluate(() => document.activeElement?.getAttribute("role"))) === "combobox");
  await page.screenshot({ path: `${OUT}/palette.png` });
  await page.keyboard.type("sa", { delay: 120 });
  await sleep(500);
  const opts = await page.locator('[role="option"]:not([aria-hidden="true"])').allTextContents();
  check("paleta: «sa» deja solo Save changes", opts.length === 1 && opts[0].startsWith("Save changes"), JSON.stringify(opts));
  await page.screenshot({ path: `${OUT}/palette-filtered.png` });
  await page.keyboard.press("Enter");
  await sleep(700);
  check("paleta: Enter la cierra", (await page.locator(".mochi-cmdk-root").count()) === 0);
  const toastText = await page.locator(".mochi-toaster").textContent();
  check("paleta: el comando lanza el aviso", /Changes saved/.test(toastText ?? ""), `«${toastText}»`);
  await page.screenshot({ path: `${OUT}/toast.png` });
  await page.keyboard.press("Meta+k");
  await sleep(300);
  await page.keyboard.press("Escape");
  await sleep(500);
  check("paleta: Esc la cierra", (await page.locator(".mochi-cmdk-root").count()) === 0);

  // --- campo de texto
  await page.goto(URL_ + "#/text-field");
  await sleep(500);
  const email = page.locator('input[name="email"]').first();
  const labelScale = name =>
    page.evaluate(n => {
      const l = [...document.querySelectorAll(".mochi-field__label")].find(x => x.textContent === n);
      return l ? new DOMMatrix(getComputedStyle(l).transform).a : 0;
    }, name);
  check("campo: en reposo la etiqueta ocupa el campo", Math.abs((await labelScale("Email")) - 1) < 0.01);
  await email.click();
  await sleep(450);
  check("campo: al enfocar, la etiqueta sube y se encoge", Math.abs((await labelScale("Email")) - 0.75) < 0.02, String(await labelScale("Email")));
  await page.keyboard.type("ada@");
  await page.locator('input[name="password"]').first().click();
  await sleep(600);
  const described = await email.getAttribute("aria-describedby");
  const msg = described ? await page.locator(`[id="${described}"]`).textContent() : "";
  check("campo: un correo a medias marca error al salir", (await email.getAttribute("aria-invalid")) === "true" && /Enter a valid email/.test(msg ?? ""), `«${msg}»`);
  await page.screenshot({ path: `${OUT}/field-error.png`, clip: await (async () => { const b = await box(email); return { x: b.x - 40, y: b.y - 30, width: b.width + 80, height: 220 }; })() });
  const pw = page.locator('input[name="password"]').first();
  await page.getByRole("button", { name: "Show password" }).first().click();
  check("campo: el ojo muestra la contraseña sin quitar el foco", (await pw.getAttribute("type")) === "text" && (await page.evaluate(() => document.activeElement?.getAttribute("name"))) === "password");
  check("campo: el botón del ojo pasa a llamarse «Hide password»", (await page.getByRole("button", { name: "Hide password" }).count()) === 1);
  await page.goto(URL_ + "#/");
  await page.goto(URL_ + "#/text-field");
  await sleep(400);
  await page.getByRole("button", { name: "Create account" }).click();
  await sleep(300);
  check("campo: enviar vacío lleva el foco al primer campo con error", (await page.evaluate(() => document.activeElement?.getAttribute("name"))) === "email" && (await page.locator('input[name="email"]').first().getAttribute("aria-invalid")) === "true");

  // --- diálogo
  await page.goto(URL_ + "#/dialog");
  await sleep(500);
  const opener = page.getByRole("button", { name: "Delete project" }).first();
  const ob = await box(opener);
  await opener.click();
  await sleep(70);
  const growing = await box(page.locator(".mochi-dialog"));
  await sleep(800);
  const dlg = page.getByRole("alertdialog");
  const db = await box(dlg);
  check("diálogo: crece desde el botón hasta la ventana", growing.width > ob.width - 1 && growing.width < db.width - 20 && db.width > 400, `botón ${ob.width.toFixed(0)}, a los 70 ms ${growing.width.toFixed(0)}, final ${db.width.toFixed(0)}`);
  check("diálogo: el foco entra en la ventana", (await focusedName(page)) === "Cancel");
  await page.keyboard.press(SHIFT_TAB);
  check("diálogo: Mayús+Tab desde el primero va al último", (await focusedName(page)) === "Delete");
  for (let i = 0; i < 3; i++) await page.keyboard.press(TAB);
  check("diálogo: Tab no se sale de la ventana", await page.evaluate(() => !!document.activeElement?.closest('[role="alertdialog"]')));
  await page.screenshot({ path: `${OUT}/dialog.png` });
  await page.keyboard.press("Escape");
  await sleep(900);
  check("diálogo: Esc lo cierra y el foco vuelve al botón", (await page.locator(".mochi-dialog-root").count()) === 0 && (await focusedName(page)) === "Delete project");
  check("diálogo: el botón vuelve a verse", (await opener.evaluate(e => getComputedStyle(e).opacity)) === "1");

  // --- menú
  await page.goto(URL_ + "#/menu");
  await sleep(500);
  const more = page.getByRole("button", { name: "Project actions" }).first();
  await more.click();
  await sleep(700);
  const menu = page.getByRole("menu");
  check("menú: se abre desde el botón", (await menu.isVisible()) && (await more.getAttribute("aria-expanded")) === "true");
  check("menú: el botón se oculta mientras el menú es él", (await more.evaluate(e => getComputedStyle(e).opacity)) === "0");
  await page.screenshot({ path: `${OUT}/menu.png` });
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  const ad = (await menu.getAttribute("aria-activedescendant")) ?? "";
  check("menú: las flechas mueven la opción activa", ad.endsWith("-duplicate"), ad);
  await page.keyboard.press("Enter");
  await sleep(800);
  check("menú: Enter ejecuta la opción y cierra", (await page.locator(".mochi-menu-root").count()) === 0 && /Project duplicated/.test((await page.locator(".mochi-toaster").textContent()) ?? ""));
  check("menú: el foco vuelve al botón", (await page.evaluate(() => document.activeElement?.getAttribute("aria-label"))) === "Project actions");
  await page.keyboard.press("Enter");
  await sleep(500);
  await page.keyboard.type("de", { delay: 60 });
  check("menú: escribir salta a la opción que empieza así", ((await page.getByRole("menu").getAttribute("aria-activedescendant")) ?? "").endsWith("-delete"));
  await page.keyboard.press("Enter");
  await sleep(900);
  check("menú: «Delete» abre la confirmación", await page.getByRole("alertdialog").isVisible());
  await page.keyboard.press("Escape");
  await sleep(1000);
  check("menú: tras menú y diálogo el botón vuelve a verse", (await more.evaluate(e => getComputedStyle(e).opacity)) === "1");
  const area = page.locator(".ctx-area");
  await area.scrollIntoViewIfNeeded();
  const ab = await box(area);
  await page.mouse.click(ab.x + 40, ab.y + 30, { button: "right" });
  await sleep(700);
  const cm = await box(page.getByRole("menu"));
  check("menú contextual: se abre en el punto del clic", Math.abs(cm.x - (ab.x + 40)) < 1 && Math.abs(cm.y - (ab.y + 32)) < 1, `${cm.x},${cm.y} vs ${ab.x + 40},${ab.y + 30}`);
  await page.keyboard.press("Escape");
  await sleep(700);
  const te = page.getByRole("button", { name: "top-end" });
  await te.scrollIntoViewIfNeeded();
  const tb = await box(te);
  await te.click();
  await sleep(700);
  const tm = await box(page.getByRole("menu"));
  check("menú: «top-end» se abre encima y alineado al final", tm.y + tm.height <= tb.y && Math.abs(tm.x + tm.width - (tb.x + tb.width)) < 1);
  check("menú: se llama como su botón, sin repetir el texto", (await page.getByRole("menu", { name: "top-end", exact: true }).count()) === 1);
  await page.mouse.click(8, 8);
  await sleep(700);
  check("menú: un clic fuera lo cierra", (await page.locator(".mochi-menu-root").count()) === 0);

  // --- tooltip
  await page.goto(URL_ + "#/tooltip");
  await sleep(500);
  await page.mouse.move(5, 5);
  const dup = page.getByRole("button", { name: "Duplicate" }).first();
  await dup.hover();
  await sleep(200);
  const early = await page.locator('.mochi-tooltip[data-state="open"]').count();
  await sleep(600);
  const tipEl = page.getByRole("tooltip");
  // dice lo mismo que el nombre del botón: no se añade además como descripción (se leería dos veces)
  check("tooltip: espera un poco y aparece al pasar el ratón", early === 0 && (await tipEl.textContent()) === "Duplicate" && (await dup.getAttribute("aria-describedby")) === null, `a los 200 ms: ${early}`);
  await page.getByRole("button", { name: "Share" }).first().hover();
  await sleep(120);
  check("tooltip: al pasar al siguiente viaja y cambia el texto sin esperar", (await page.locator(".mochi-tooltip").count()) === 1 && /Share/.test((await page.locator(".mochi-tooltip").count()) ? await page.locator(".mochi-tooltip .mochi-tooltip__layer:not([data-leaving])").textContent() : ""));
  await page.screenshot({ path: `${OUT}/tooltip.png` });
  await page.mouse.move(5, 5);
  await sleep(600);
  check("tooltip: al salir el ratón se va, y fuera del árbol de accesibilidad", (await page.locator('.mochi-tooltip[data-state="open"]').count()) === 0 && (await page.locator(".mochi-tooltip").getAttribute("aria-hidden")) === "true");
  // al foco de teclado por un Tab dentro del ejemplo (ir y volver por la columna lateral del
  // sitio la desplaza, y el globo se cierra si algo se desplaza)
  await page.getByRole("button", { name: "Duplicate" }).first().focus();
  await page.keyboard.press(SHIFT_TAB);
  await sleep(300);
  check("tooltip: con el foco de teclado sale al momento", (await page.getByRole("tooltip").textContent()) === "Rename");
  await page.keyboard.press("Escape");
  await sleep(400);
  check("tooltip: Esc lo cierra", (await page.locator('.mochi-tooltip[data-state="open"]').count()) === 0);
  // la separación con el elemento: 8 px, o la que pida `offset`
  await page.goto(URL_ + "#/_cases/tooltip-offset");
  await sleep(500);
  const tipGaps = [];
  for (const id of ["to-default", "to-20"]) {
    await page.mouse.move(5, 5);
    await sleep(700);
    await page.locator(`#${id}`).hover();
    await sleep(1300);
    tipGaps.push(await page.evaluate(i => document.querySelector(".mochi-tooltip").getBoundingClientRect().left - document.getElementById(i).getBoundingClientRect().right, id));
  }
  check("tooltip: deja 8 px con el elemento, o los que diga offset", Math.abs(tipGaps[0] - 8) < 1 && Math.abs(tipGaps[1] - 20) < 1, tipGaps.map(g => g.toFixed(1)).join(" y "));

  // --- selector
  await page.goto(URL_ + "#/select");
  await sleep(500);
  const sizeBox = page.getByRole("combobox", { name: "Size" });
  await sizeBox.click();
  await sleep(600);
  const lb = page.getByRole("listbox");
  const activeId = () => sizeBox.getAttribute("aria-activedescendant");
  const optText = async () => page.locator(`[id="${await activeId()}"]`).textContent();
  check("selector: se abre con la opción elegida activa", (await lb.isVisible()) && (await optText()) === "Medium");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  check("selector: las flechas se saltan la opción desactivada", (await optText()) === "Small", await optText());
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  await sleep(700);
  check("selector: Enter elige y cierra, con el foco en el campo", (await page.locator(".mochi-menu-root").count()) === 0 && /Large/.test((await sizeBox.textContent()) ?? "") && (await page.evaluate(() => document.activeElement?.getAttribute("role"))) === "combobox");
  const country = page.getByRole("combobox", { name: "Country" });
  await country.focus();
  await page.keyboard.type("sp", { delay: 60 });
  await sleep(500);
  check("selector: escribir con el campo cerrado lo abre en la opción que empieza así", (await country.getAttribute("aria-expanded")) === "true" && (await page.locator(`[id="${await country.getAttribute("aria-activedescendant")}"]`).textContent()) === "Spain");
  await page.keyboard.press("Escape");
  await sleep(600);
  check("selector: Esc cierra sin cambiar nada", /Choose a country/.test((await country.textContent()) ?? ""));
  await country.click();
  await sleep(600);
  await page.getByRole("option", { name: "Japan" }).click();
  await sleep(700);
  check("selector: al elegir con el ratón el foco sigue en el campo", (await page.evaluate(() => document.activeElement?.getAttribute("role"))) === "combobox");
  check("selector: un clic en una opción la elige", /Japan/.test((await country.textContent()) ?? "") && (await page.locator('select[aria-hidden="true"]').nth(1).inputValue()) === "japan");
  await page.screenshot({ path: `${OUT}/select.png` });
  await sizeBox.focus();
  await page.keyboard.press("Enter");
  await sleep(500);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press(" ");
  await sleep(600);
  await page.keyboard.press("Enter");
  await sleep(500);
  check("selector: tras elegir con espacio, Enter lo vuelve a abrir", (await sizeBox.getAttribute("aria-expanded")) === "true");
  await page.keyboard.press("Escape");
  await sleep(500);

  // --- acordeón
  await page.goto(URL_ + "#/accordion");
  await sleep(500);
  const faq = page.locator(".demo-accordion").first();
  const regionOf = async trigger => page.locator(`[id="${await trigger.getAttribute("aria-controls")}"]`);
  const ship = faq.getByRole("button", { name: "How long does shipping take?" });
  const ret = faq.getByRole("button", { name: "Can I return an item?" });
  const shipRegion = await regionOf(ship);
  const retRegion = await regionOf(ret);
  const hOf = loc => loc.evaluate(e => e.getBoundingClientRect().height);
  const shipOpenH = await hOf(shipRegion);
  await ret.click();
  await sleep(90);
  const midRet = await hOf(retRegion), midShip = await hOf(shipRegion);
  await sleep(900);
  const endRet = await hOf(retRegion);
  check("acordeón: abrir una la despliega con muelle", midRet > 4 && midRet < endRet - 4, `a los 90 ms ${midRet.toFixed(0)} de ${endRet.toFixed(0)}`);
  check("acordeón: y la que estaba abierta se recoge a la vez", midShip < shipOpenH - 4 && midShip > 1, `a los 90 ms ${midShip.toFixed(0)} de ${shipOpenH.toFixed(0)}`);
  check("acordeón: la cerrada queda oculta, pero la búsqueda del navegador la encuentra", (await shipRegion.getAttribute("hidden")) === "until-found" && (await ship.getAttribute("aria-expanded")) === "false" && (await ret.getAttribute("aria-expanded")) === "true");
  await page.screenshot({ path: `${OUT}/accordion.png` });
  await ship.focus();
  await page.keyboard.press("ArrowDown");
  const f1 = await focusedName(page);
  await page.keyboard.press("End");
  const f2 = await focusedName(page);
  await page.keyboard.press("Home");
  const f3 = await focusedName(page);
  check("acordeón: flechas, Inicio y Fin entre cabeceras", f1 === "Can I return an item?" && f2 === "Do you offer gift wrapping?" && f3 === "How long does shipping take?", `${f1} · ${f2} · ${f3}`);
  const settings = page.locator(".demo-accordion").nth(1);
  const team = settings.getByRole("button", { name: "Team" });
  await team.click();
  await sleep(700);
  await settings.getByRole("textbox", { name: "Invite by email" }).fill("ada@example.com");
  await team.click();
  await sleep(900);
  await team.click();
  await sleep(700);
  check("acordeón: lo escrito dentro se conserva al cerrar y abrir", (await settings.getByRole("textbox", { name: "Invite by email" }).inputValue()) === "ada@example.com");
  check("acordeón: una sección desactivada no se abre", (await settings.getByRole("button", { name: "Billing" }).isDisabled()) === true);
  const adv = page.getByRole("button", { name: "Advanced options" });
  const advRegion = page.locator(`[id="${await adv.getAttribute("aria-controls")}"]`);
  await advRegion.evaluate(e => e.dispatchEvent(new Event("beforematch")));
  await sleep(800);
  check("desplegable: si la búsqueda encuentra algo dentro, se abre", (await adv.getAttribute("aria-expanded")) === "true" && (await advRegion.getAttribute("hidden")) === null);

  // --- pestañas con contenido
  await page.goto(URL_ + "#/tabs");
  await sleep(500);
  const tabsCard = page.locator(".tabs-card").first();
  const panelsH = () => tabsCard.locator(".mochi-autoheight").evaluate(e => e.getBoundingClientRect().height);
  const h0 = await panelsH();
  await tabsCard.getByRole("tab", { name: "Activity" }).click();
  await sleep(70);
  const layerX = () =>
    tabsCard.evaluate(c =>
      [...c.querySelectorAll(".mochi-swap__layer")].map(l => ({ leaving: l.hasAttribute("data-leaving"), x: new DOMMatrix(getComputedStyle(l).transform).m41 })),
    );
  const right = await layerX();
  const hMid = await panelsH();
  await sleep(900);
  const h1 = await panelsH();
  check("pestañas: el panel en reposo no lleva transform (lo fijo de dentro sigue a la ventana)", (await tabsCard.locator(".mochi-swap__layer:not([data-leaving])").evaluate(e => getComputedStyle(e).transform)) === "none");
  check("pestañas: hacia la derecha, el panel viejo sale por la izquierda y el nuevo entra por la derecha", right.some(l => l.leaving && l.x < -0.5) && right.some(l => !l.leaving && l.x > 0.5), JSON.stringify(right));
  check("pestañas: la altura se adapta con muelle", hMid > h0 + 2 && hMid < h1 - 2, `${h0.toFixed(0)} → ${hMid.toFixed(0)} → ${h1.toFixed(0)}`);
  const panel = tabsCard.getByRole("tabpanel");
  check("pestañas: el panel se llama como su pestaña", (await page.locator(`[id="${await panel.getAttribute("aria-labelledby")}"]`).textContent()) === "Activity");
  await tabsCard.getByRole("tab", { name: "Overview" }).click();
  await sleep(70);
  const left = await layerX();
  check("pestañas: hacia la izquierda, al revés", left.some(l => l.leaving && l.x > 0.5) && left.some(l => !l.leaving && l.x < -0.5), JSON.stringify(left));
  await sleep(700);

  // --- piezas de movimiento
  await page.goto(URL_ + "#/motion");
  await sleep(500);
  const after = page.getByText("Export the project any time from the menu.");
  const y0 = (await box(after)).y;
  await page.getByRole("button", { name: "Show notice" }).click();
  await sleep(100);
  const yMid = (await box(after)).y;
  await sleep(900);
  const y1 = (await box(after)).y;
  check("Presence: el aviso abre su hueco y lo de debajo se desliza", yMid > y0 + 2 && yMid < y1 - 2, `${y0.toFixed(0)} → ${yMid.toFixed(0)} → ${y1.toFixed(0)}`);
  await page.getByRole("button", { name: "Hide notice" }).click();
  await sleep(1000);
  check("Presence: al quitarlo se va, se desmonta y el hueco se cierra", (await page.getByText("You are offline.").count()) === 0 && Math.abs((await box(after)).y - y0) < 1);
  const nextTask = page.getByText("Pick a cover photo");
  const ty0 = (await box(nextTask)).y;
  await page.getByRole("button", { name: "Remove Send stems to Grace" }).click();
  await sleep(110);
  const tyMid = (await box(nextTask)).y;
  await sleep(900);
  const ty1 = (await box(nextTask)).y;
  check("PresenceGroup: al quitar una fila, las de debajo suben sin saltar", tyMid < ty0 - 2 && tyMid > ty1 + 2 && (await page.getByText("Send stems to Grace").count()) === 0, `${ty0.toFixed(0)} → ${tyMid.toFixed(0)} → ${ty1.toFixed(0)}`);
  await page.getByRole("textbox", { name: "New task" }).fill("Book the studio");
  await page.keyboard.press("Enter");
  await sleep(90);
  const newH = await page.locator(".task-list > li").last().evaluate(e => e.getBoundingClientRect().height);
  await sleep(900);
  const newH1 = await page.locator(".task-list > li").last().evaluate(e => e.getBoundingClientRect().height);
  check("PresenceGroup: la fila nueva abre su hueco", newH < newH1 - 2 && (await page.getByText("Book the studio").count()) === 1, `${newH.toFixed(0)} → ${newH1.toFixed(0)}`);
  // los dos clics seguidos sin esperar a que se quede quieto (Playwright esperaría a que acabe)
  await page.evaluate(() => {
    const btn = n => document.querySelector(`[aria-label="Remove ${n}"]`);
    btn("Mix the second track")?.click();
    setTimeout(() => btn("Pick a cover photo")?.click(), 40);
  });
  await sleep(120);
  const orderMid = await page.locator(".task-list > li").allTextContents();
  const idx = t => orderMid.findIndex(x => x.includes(t));
  check("PresenceGroup: al quitar dos seguidas, las que salen no cambian de orden", idx("Mix") >= 0 && idx("Mix") < idx("Pick") && idx("Pick") < idx("Book"), JSON.stringify(orderMid));
  await sleep(900);
  const card = page.locator(".autoheight-card .mochi-autoheight");
  const ah0 = await hOf(card);
  await page.getByRole("button", { name: "Read more" }).click();
  await sleep(90);
  const ahMid = await hOf(card);
  await sleep(900);
  const ah1 = await hOf(card);
  check("AutoHeight: la tarjeta crece con su texto", ahMid > ah0 + 2 && ahMid < ah1 - 2 && (await card.evaluate(e => e.style.height)) === "", `${ah0.toFixed(0)} → ${ahMid.toFixed(0)} → ${ah1.toFixed(0)}`);

  // --- casilla y botón de opción
  await page.goto(URL_ + "#/checkbox");
  await sleep(600);
  const cbAll = page.getByRole("checkbox", { name: "Back up everything" });
  check("casilla: la de «todas» empieza en mixto", (await cbAll.getAttribute("aria-checked")) === "mixed");
  const cbVideos = page.getByRole("checkbox", { name: "Videos" });
  const vFill = cbVideos.locator(".mochi-choice__fill");
  await cbVideos.click();
  await sleep(50);
  const vMid = await scaleOf(vFill);
  await sleep(800);
  const vEnd = await scaleOf(vFill);
  const vDash = await cbVideos.locator("path").evaluate(e => parseFloat(getComputedStyle(e).strokeDashoffset));
  check("casilla: al marcar, el negro crece desde el centro", vMid > 0.05 && vMid < 0.95 && Math.abs(vEnd - 1) < 0.01, `${vMid.toFixed(2)} → ${vEnd.toFixed(2)}`);
  check("casilla: el check queda dibujado", (await cbVideos.getAttribute("aria-checked")) === "true" && vDash < 0.01, `offset ${vDash}`);
  check("casilla: sin marcar, la marca está oculta", (await page.getByRole("checkbox", { name: "Documents" }).locator("path").evaluate(e => getComputedStyle(e).opacity)) === "0");
  await page.locator("label", { hasText: /^Documents$/ }).click();
  await sleep(300);
  check("casilla: pulsar la etiqueta también marca", (await page.getByRole("checkbox", { name: "Documents" }).getAttribute("aria-checked")) === "true");
  check("casilla: con todas marcadas, la de «todas» deja de estar en mixto", (await cbAll.getAttribute("aria-checked")) === "true");
  await cbAll.focus();
  await page.keyboard.press("Enter");
  await sleep(100);
  check("casilla: Enter no la marca", (await cbAll.getAttribute("aria-checked")) === "true");
  await page.keyboard.press("Space");
  await sleep(100);
  check("casilla: Espacio la desmarca, y con ella a las de dentro", (await cbAll.getAttribute("aria-checked")) === "false" && (await cbVideos.getAttribute("aria-checked")) === "false");
  await page.getByRole("checkbox", { name: "Photos" }).click();
  await sleep(700);
  const dashLen = await cbAll.locator("path").evaluate(e => e.getBBox().width);
  const dashH = await cbAll.locator("path").evaluate(e => e.getBBox().height);
  check("casilla: en mixto, el check se transforma en una raya", (await cbAll.getAttribute("aria-checked")) === "mixed" && dashLen > 6 && dashH < 0.5, `raya ${dashLen.toFixed(1)}×${dashH.toFixed(1)}`);
  await cbAll.click();
  await sleep(100);
  check("casilla: desde mixto, pulsar la marca", (await cbAll.getAttribute("aria-checked")) === "true");
  check("casilla: la desactivada no se puede pulsar", await page.getByRole("checkbox", { name: "Sync over mobile data" }).isDisabled());

  await page.getByRole("checkbox", { name: "Email me product updates" }).focus();
  await page.keyboard.press(TAB);
  check("radio: un solo Tab entra en el grupo, en la elegida", (await focusedLabel(page)) === "Standard");
  const stdFill = page.getByRole("radio", { name: "Standard" }).locator(".mochi-choice__fill");
  await page.keyboard.press("ArrowDown");
  await sleep(60);
  const stdMid = await scaleOf(stdFill);
  check("radio: la flecha elige la siguiente y la enfoca", (await focusedLabel(page)) === "Express" && (await page.getByRole("radio", { name: "Express" }).getAttribute("aria-checked")) === "true");
  check("radio: la que deja de estar elegida se recoge hacia su centro", stdMid > 0.05 && stdMid < 0.95, `escala ${stdMid.toFixed(2)}`);
  await page.keyboard.press("ArrowDown");
  check("radio: las flechas se saltan la desactivada y dan la vuelta", (await focusedLabel(page)) === "Standard" && (await page.getByRole("radio", { name: "Standard" }).getAttribute("aria-checked")) === "true");
  await page.keyboard.press("ArrowUp");
  check("radio: hacia arriba, también", (await focusedLabel(page)) === "Express");
  await page.keyboard.press(TAB);
  check("radio: Tab sale del grupo al siguiente, en su elegida", (await focusedLabel(page)) === "Comfortable");
  await page.locator("label", { hasText: /^Spacious$/ }).click();
  check("radio: pulsar la etiqueta elige", (await page.getByRole("radio", { name: "Spacious" }).getAttribute("aria-checked")) === "true");

  await page.getByRole("button", { name: "Subscribe" }).click();
  await sleep(500);
  const planGroup = page.getByRole("radiogroup", { name: "Plan" });
  const planMsg = await planGroup.evaluate(e => document.getElementById(e.getAttribute("aria-describedby") ?? "")?.textContent);
  check("formulario: sin elegir, el grupo se marca con error y lo explica", (await planGroup.getAttribute("aria-invalid")) === "true" && planMsg === "Choose a plan", planMsg ?? "");
  check("formulario: el foco va a la primera opción", (await focusedLabel(page)) === "Monthly");
  const terms = page.getByRole("checkbox", { name: "I accept the terms of service" });
  check("formulario: la casilla obligatoria también", (await terms.getAttribute("aria-invalid")) === "true");
  await page.screenshot({ path: `${OUT}/choice-error.png`, clip: await box(page.locator('[data-demo="checkbox-formulario"]')) });
  await page.getByRole("radio", { name: "Yearly" }).click();
  await terms.click();
  await page.evaluate(() => {
    const f = document.querySelector('[data-demo="checkbox-formulario"] form');
    f.addEventListener("submit", () => (window.__fd = Object.fromEntries(new FormData(f))), { once: true });
  });
  await page.getByRole("button", { name: "Subscribe" }).click();
  await sleep(300);
  const fd = await page.evaluate(() => window.__fd);
  check("formulario: lo elegido viaja con su nombre", fd?.plan === "yearly" && fd?.terms === "accepted", JSON.stringify(fd));
  check("formulario: al corregirlo, el error se va", (await terms.getAttribute("aria-invalid")) === null && (await planGroup.getAttribute("aria-invalid")) === null);
  await sleep(1500);

  // --- progreso
  await page.goto(URL_ + "#/progress");
  await sleep(600);
  const upBar = page.locator('[data-demo="progress-subida"] .mochi-progress [role="progressbar"]');
  const upRing = page.getByRole("progressbar", { name: "Upload" });
  check("progreso: la barra anuncia su valor", (await upBar.getAttribute("aria-valuenow")) === "0" && (await upBar.getAttribute("aria-valuemax")) === "100");
  // sin dibujar, el check no asoma (Safari pinta un punto en el extremo de un trazo vacío)
  check("progreso: antes de terminar, el check del anillo está oculto", (await upRing.locator(".mochi-ring__check").evaluate(e => getComputedStyle(e).opacity)) === "0");
  await page.getByRole("button", { name: "Upload", exact: true }).click();
  await sleep(150);
  check("progreso: sin valor, indeterminado (sin aria-valuenow)", (await upBar.getAttribute("aria-valuenow")) === null && (await upRing.getAttribute("aria-valuenow")) === null);
  const trackW = (await box(upBar)).width;
  // [instante, borde izquierdo, lo que se ve del tramo, giro del anillo] en cada fotograma, mientras
  // la demo se prepara (1,6 s)
  const indeterminate = await sampleFrames(page, () => {
    const b = document.querySelector('[data-demo="progress-subida"] .mochi-progress__bar').getBoundingClientRect();
    const t = document.querySelector('[data-demo="progress-subida"] .mochi-progress__track').getBoundingClientRect();
    const a = parseFloat(document.querySelector('[data-demo="progress-subida"] .mochi-ring__arc').style.strokeDashoffset);
    return [performance.now(), b.left - t.left, Math.max(0, Math.min(b.right, t.right) - Math.max(b.left, t.left)), a];
  }, 1300);
  const seen = indeterminate.map(x => x[2]);
  const speeds = indeterminate.slice(1).map((x, i) => (x[1] - indeterminate[i][1]) / (x[0] - indeterminate[i][0])).filter(v => v > 0);
  const median = [...speeds].sort((a, b) => a - b)[Math.floor(speeds.length / 2)];
  check("progreso: lo indeterminado recorre la barra", indeterminate.some(x => x[1] > trackW * 0.5) && indeterminate.some(x => x[1] < trackW * 0.3));
  check("progreso: y va a velocidad constante, sin trompicones", speeds.length > 30 && speeds.every(v => Math.abs(v - median) < median * 0.2), `${Math.min(...speeds).toFixed(2)}–${Math.max(...speeds).toFixed(2)} px/ms`);
  const turns = indeterminate.slice(1).map((x, i) => ((((indeterminate[i][3] - x[3]) % 1) + 1) % 1) / (x[0] - indeterminate[i][0]));
  const turnMedian = [...turns].sort((a, b) => a - b)[Math.floor(turns.length / 2)];
  check("progreso: el anillo gira a ritmo constante", turns.length > 20 && turns.every(v => Math.abs(v - turnMedian) < turnMedian * 0.2), `${Math.min(...turns).toFixed(5)}–${Math.max(...turns).toFixed(5)} vueltas/ms`);
  check("progreso: sale estirándose y se encoge contra el final", seen.some(w => w > 0 && w < trackW * 0.1) && seen.some(w => Math.abs(w - trackW * 0.3) < 2), `se ven de ${Math.min(...seen.filter(w => w > 0)).toFixed(0)} a ${Math.max(...seen).toFixed(0)} px`);
  await page.screenshot({ path: `${OUT}/progress.png`, clip: await box(page.locator('[data-demo="progress-subida"]')) });
  // desde que llega el primer valor, el borde avanza sin saltos
  await page.waitForFunction(() => document.querySelector('[data-demo="progress-subida"] .mochi-progress [role="progressbar"]').hasAttribute("aria-valuenow"), null, { timeout: 4000 });
  // (primero el tramo se transforma en el relleno; se mide cuando ya solo cambia el valor)
  await sleep(800);
  const edge = await sampleFrames(page, () => {
    const b = document.querySelector('[data-demo="progress-subida"] .mochi-progress__bar').getBoundingClientRect();
    const t = document.querySelector('[data-demo="progress-subida"] .mochi-progress__track').getBoundingClientRect();
    return b.right - t.left;
  }, 1500);
  const jumps = edge.slice(1).map((x, i) => x - edge[i]);
  check("progreso: el valor avanza con un muelle, sin saltos", edge.length > 30 && Math.max(...jumps.map(Math.abs)) < trackW * 0.06, `salto máximo ${Math.max(...jumps.map(Math.abs)).toFixed(1)} px de ${trackW.toFixed(0)}`);
  await page.waitForFunction(() => document.querySelector('[data-demo="progress-subida"] .mochi-progress [role="progressbar"]').getAttribute("aria-valuenow") === "100", null, { timeout: 12000 });
  await sleep(1200);
  const doneW = (await box(page.locator('[data-demo="progress-subida"] .mochi-progress__bar'))).width;
  check("progreso: al terminar, la barra llega al final", Math.abs(doneW - trackW) < 1, `${doneW} de ${trackW}`);
  const discR = await upRing.locator(".mochi-ring__disc").evaluate(e => parseFloat(e.getAttribute("r")));
  const ringCheck = await upRing.locator(".mochi-ring__check").evaluate(e => parseFloat(getComputedStyle(e).strokeDashoffset));
  check("progreso: el anillo se llena y se transforma en el check", discR > 11.9 && ringCheck < 0.01 && (await upRing.locator(".mochi-ring__check").evaluate(e => getComputedStyle(e).opacity)) === "1", `r ${discR}, check ${ringCheck}`);
  check("progreso: el texto del valor acaba en 100 %", (await page.locator('[data-demo="progress-subida"] .mochi-progress__value').textContent()) === "100%");
  const storage = page.getByRole("progressbar", { name: "Storage" });
  check("progreso: con formatValue, lo anuncia con su texto", (await storage.getAttribute("aria-valuetext")) === "6.4 of 10 GB");

  // --- esqueleto de carga
  await page.goto(URL_ + "#/skeleton");
  await sleep(300);
  const skSwap = page.locator('[data-demo="skeleton-cambio a contenido"] .mochi-skeleton-swap');
  check("esqueleto: mientras carga, el contenedor está ocupado", (await skSwap.getAttribute("aria-busy")) === "true" && (await skSwap.getByText("Loading").count()) === 1);
  check("esqueleto: el brillo recorre las formas", (await page.locator(".mochi-skeleton").first().evaluate(e => getComputedStyle(e).animationName)) === "mochi-shimmer");
  await sleep(2200);
  const skH1 = await hOf(skSwap);
  check("esqueleto: al llegar, el contenido sustituye al esqueleto", (await skSwap.getAttribute("aria-busy")) === null && (await skSwap.getByText("Ada Lovelace").isVisible()) && (await skSwap.locator(".mochi-skeleton").count()) === 0);
  await page.getByRole("button", { name: "Reload" }).click();
  await sleep(1000);
  const skH0 = await hOf(skSwap);
  const skHs = await sampleFrames(page, () => document.querySelector('[data-demo="skeleton-cambio a contenido"] .mochi-skeleton-swap').getBoundingClientRect().height, 2000);
  const between = skHs.filter(v => v < skH0 - 2 && v > skH1 + 2).length;
  check("esqueleto: la altura se adapta con un muelle", skH0 > skH1 + 20 && between >= 4 && Math.abs(skHs[skHs.length - 1] - skH1) < 1, `${skH0.toFixed(0)} → ${skH1.toFixed(0)}, ${between} fotogramas entre medias`);
  await page.screenshot({ path: `${OUT}/skeleton.png`, clip: await box(page.locator('[data-demo="skeleton-formas"]')) });

  // --- casos límite de casillas, radios, progreso y esqueleto
  await page.goto(URL_ + "#/_cases/choice-forms");
  await sleep(500);
  const formData = () => page.evaluate(() => [...new FormData(document.getElementById("f1")).entries()].map(([k, v]) => `${k}=${v}`).join("&"));
  check("formulario: lo desactivado no viaja (casilla, grupo, opción elegida o fieldset)", (await formData()) === "r1=a", await formData());
  check('radio: sin valor de partida no hay ninguna elegida, aunque una valga ""', (await page.getByRole("radio", { name: "Any" }).getAttribute("aria-checked")) === "false");
  await page.getByRole("checkbox", { name: "One" }).click();
  const radiosGroup = page.getByRole("radiogroup", { name: "Radios" });
  await radiosGroup.getByRole("radio", { name: "Beta" }).click();
  await page.getByRole("radio", { name: "Any" }).click();
  await sleep(200);
  check('formulario: lo elegido viaja, también un valor ""', (await formData()) === "c1=on&r1=b&r4=", await formData());
  await page.click("#reset");
  await sleep(300);
  const afterReset = [
    await page.getByRole("checkbox", { name: "One" }).getAttribute("aria-checked"),
    await radiosGroup.getByRole("radio", { name: "Alpha" }).getAttribute("aria-checked"),
    await page.getByRole("radio", { name: "Any" }).getAttribute("aria-checked"),
  ].join(",");
  check("formulario: al reiniciarlo, vuelve a como empezó y envía lo que se ve", afterReset === "false,true,false" && (await formData()) === "r1=a", `${afterReset} · ${await formData()}`);
  const c3 = page.locator("#c3");
  const c3Label = await box(page.locator("label", { hasText: "In a disabled fieldset" }));
  await page.mouse.move(c3Label.x + 10, c3Label.y + c3Label.height / 2);
  await page.mouse.down();
  await sleep(200);
  const c3Scale = await scaleOf(c3);
  await page.mouse.up();
  check("casilla: en un fieldset desactivado se ve desactivada y no se hunde", Math.abs(c3Scale - 1) < 0.001 && (await c3.evaluate(e => getComputedStyle(e).opacity)) === "0.45", `escala ${c3Scale}`);
  await page.locator("#c1").focus();
  await page.keyboard.down("Space");
  await sleep(200);
  const heldScale = await scaleOf(page.locator("#c1"));
  await page.keyboard.press(TAB);
  await page.keyboard.up("Space");
  await sleep(500);
  check("casilla: con Espacio pulsado y el foco fuera, deja de estar hundida", heldScale < 0.95 && Math.abs((await scaleOf(page.locator("#c1"))) - 1) < 0.001, `${heldScale.toFixed(2)} → ${(await scaleOf(page.locator("#c1"))).toFixed(2)}`);
  // botón que lleva a otra página: un enlace de verdad con la misma forma
  await page.goto(URL_ + "#/button");
  await sleep(600);
  const seeMenu = page.locator('[data-demo="button-enlaces"]').getByRole("link", { name: "See the menu" });
  check("botón-enlace: es un enlace con su dirección", (await seeMenu.evaluate(e => e.tagName)) === "A" && (await seeMenu.getAttribute("href")) === "#/menu");
  // lo que sale del servidor (sin estilos en línea ni medida, antes de JavaScript) mide lo mismo
  const staticSizes = await page.evaluate(() => {
    const els = [...document.querySelectorAll('[data-demo="button-enlaces"] .mochi-button, [data-demo="button-estados"] .mochi-button')];
    const box = document.createElement("div");
    box.style.cssText = "position:fixed;left:0;top:0";
    document.body.appendChild(box);
    const out = els.map(e => {
      const c = e.cloneNode(true);
      c.removeAttribute("style");
      c.removeAttribute("data-measured");
      box.appendChild(c);
      const a = e.getBoundingClientRect(), b = c.getBoundingClientRect();
      return Math.abs(a.width - b.width) < 1 && Math.abs(a.height - b.height) < 1;
    });
    box.remove();
    return out;
  });
  check("botón y botón-enlace: sin JavaScript miden lo mismo", staticSizes.length === 6 && staticSizes.every(Boolean), JSON.stringify(staticSizes));
  // sin JavaScript (el HTML del servidor) la pulsación se imita con CSS
  await page.evaluate(() => {
    const c = document.querySelector('[data-demo="button-enlaces"] a.mochi-button').cloneNode(true);
    c.removeAttribute("style");
    c.removeAttribute("data-measured");
    c.removeAttribute("href");
    c.id = "static-link";
    c.style.cssText = "position:fixed;left:20px;top:20px;z-index:9999";
    document.body.appendChild(c);
  });
  const staticLink = page.locator("#static-link");
  const slBox = await box(staticLink);
  await page.mouse.move(slBox.x + slBox.width / 2, slBox.y + slBox.height / 2);
  await page.mouse.down();
  await sleep(300);
  const slDown = await scaleOf(staticLink);
  await page.mouse.up();
  await sleep(500);
  const slUp = await scaleOf(staticLink);
  check("botón-enlace sin JavaScript: se hunde al pulsarlo y vuelve", Math.abs(slDown - 0.965) < 0.003 && Math.abs(slUp - 1) < 0.001, `${slDown.toFixed(3)} → ${slUp.toFixed(3)}`);
  await page.evaluate(() => document.getElementById("static-link").remove());
  await seeMenu.focus();
  await page.keyboard.down("Space");
  await sleep(200);
  const linkSpace = await scaleOf(seeMenu);
  await page.keyboard.up("Space");
  await seeMenu.focus();
  await page.keyboard.press("Enter");
  await sleep(500);
  check("botón-enlace: Espacio no lo hunde y Enter lo sigue", Math.abs(linkSpace - 1) < 0.001 && (await page.evaluate(() => location.hash)) === "#/menu", `${linkSpace.toFixed(3)} · ${await page.evaluate(() => location.hash)}`);
  // lo mismo en un botón (MorphBox): la tecla se suelta ya en otro sitio
  await page.goto(URL_ + "#/button");
  await sleep(500);
  const upgrade = page.getByRole("button", { name: "Upgrade" }).first();
  await upgrade.focus();
  await page.keyboard.down("Space");
  await sleep(250);
  const upHeld = await scaleOf(upgrade);
  await page.keyboard.press(TAB);
  await page.keyboard.up("Space");
  await sleep(500);
  check("botón: con Espacio pulsado y el foco fuera, deja de estar hundido", upHeld < 0.99 && Math.abs((await scaleOf(upgrade)) - 1) < 0.001, `${upHeld.toFixed(3)} → ${(await scaleOf(upgrade)).toFixed(3)}`);

  await page.goto(URL_ + "#/_cases/progress-edges");
  await sleep(500);
  const valueText = id => page.locator(".mochi-progress", { has: page.locator(id) }).locator(".mochi-progress__value");
  check("progreso: un valor que no es un número (0/0) cuenta como indeterminado", (await page.locator("#p-nan").getAttribute("aria-valuenow")) === null && (await page.locator("#r-nan").getAttribute("aria-valuenow")) === null);
  check("progreso: con max 0, la cifra es 0 %", (await valueText("#p-max0").textContent()) === "0%");
  await page.click("#to60");
  await sleep(1200);
  const nanBar = await box(page.locator("#p-nan .mochi-progress__bar"));
  const nanTrack = await box(page.locator("#p-nan"));
  check("progreso: tras un NaN, un valor bueno se pinta bien", Math.abs(nanBar.x + nanBar.width - nanTrack.x - nanTrack.width * 0.6) < 1 && (await valueText("#p-nan").textContent()) === "60%", `${(nanBar.x + nanBar.width - nanTrack.x).toFixed(0)} de ${nanTrack.width}`);
  await page.click("#toNull");
  await sleep(600);
  await page.click("#to7");
  const texts = await sampleFrames(page, () => [...document.querySelectorAll(".mochi-progress__value")].map(e => e.textContent).join("|"), 700);
  const pct = texts.map(t => parseInt(t.split("|")[0], 10));
  const files = texts.map(t => t.split("|")[2]);
  check("progreso: al llegar un valor, la cifra cuenta desde 0 (no desde el tramo)", pct.every(x => x >= 0 && x <= 7) && pct[pct.length - 1] === 7, pct.join(","));
  check("progreso: con valores enteros, la cifra pasa por enteros", files.every(f => /^\d+ of 12 files$/.test(f)) && files[files.length - 1] === "7 of 12 files", [...new Set(files)].join(" | "));

  await page.goto(URL_ + "#/_cases/skeleton-stale");
  await sleep(400);
  await page.click("#bump");
  await page.click("#bump");
  await sleep(200);
  const leavingText = await page.evaluate(async () => {
    document.getElementById("load").click();
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    return document.querySelector("#sk .mochi-swap__layer[data-leaving]")?.textContent;
  });
  check("esqueleto: al volver a cargar, lo que se va es lo último que se veía", leavingText === "content v3", leavingText ?? "sin capa");
  const lineW = await page.locator("#lines .mochi-skeleton").evaluateAll(els => els.map(e => e.getBoundingClientRect().width));
  check("esqueleto: con ancho propio, la última línea es más corta", lineW[0] === 120 && lineW[1] === 120 && lineW[2] < 120, JSON.stringify(lineW));

  // --- panel flotante
  await page.goto(URL_ + "#/popover");
  await sleep(500);
  const filters = page.getByRole("button", { name: "Filters" });
  check("panel flotante: el botón anuncia que abre un panel", (await filters.getAttribute("aria-haspopup")) === "dialog" && (await filters.getAttribute("aria-expanded")) === "false");
  const fb = await box(filters);
  await filters.click();
  await sleep(70);
  const pMid = await box(page.getByRole("dialog", { name: "Show" }));
  await sleep(700);
  const pEnd = await box(page.getByRole("dialog", { name: "Show" }));
  check("panel flotante: el botón se transforma en el panel", pMid.width > fb.width + 2 && pMid.width < pEnd.width - 2 && (await filters.evaluate(e => getComputedStyle(e).opacity)) === "0", `${fb.width.toFixed(0)} → ${pMid.width.toFixed(0)} → ${pEnd.width.toFixed(0)}`);
  check("panel flotante: el foco entra en el primer control", (await focusedLabel(page)) === "Photos");
  for (let i = 0; i < 4; i++) await page.keyboard.press(TAB);
  await sleep(700);
  check("panel flotante: Tab al salir lo cierra y el foco sigue por la página", (await focusedName(page)) === "Ada Lovelace" && (await page.getByRole("dialog").count()) === 0);
  await page.keyboard.press("Enter");
  await sleep(700);
  check("panel flotante: con teclado, el foco entra en el panel", (await focusedName(page)) === "Message" && (await page.getByRole("dialog", { name: "Ada Lovelace" }).count()) === 1);
  await page.keyboard.press("Escape");
  await sleep(700);
  check("panel flotante: Esc lo cierra y el foco vuelve al botón", (await page.getByRole("dialog").count()) === 0 && (await focusedName(page)) === "Ada Lovelace");
  await filters.click();
  await sleep(600);
  const navTodos = await box(page.getByRole("link", { name: "Todos" }));
  await page.mouse.click(navTodos.x + 10, navTodos.y + navTodos.height / 2);
  await sleep(700);
  check("panel flotante: tocar fuera lo cierra sin pulsar lo de debajo", (await page.getByRole("dialog").count()) === 0 && (await page.evaluate(() => location.hash)) === "#/popover" && (await filters.evaluate(e => getComputedStyle(e).opacity)) === "1");
  await filters.click();
  await sleep(600);
  await page.getByRole("checkbox", { name: "Photos" }).click();
  await page.getByRole("button", { name: "Apply" }).click();
  await sleep(700);
  check("panel flotante: el contenido puede cerrarlo (Apply)", (await page.getByRole("dialog").count()) === 0 && (await page.getByText("Mostrando: Videos").count()) === 1);
  await page.screenshot({ path: `${OUT}/popover.png` });
  // mientras se cierra no se puede usar: Tab desde el botón (lo último de la página) no entra
  await page.goto(URL_ + "#/popover");
  await sleep(500);
  await page.getByRole("button", { name: "Ada Lovelace" }).click();
  await sleep(800);
  await page.keyboard.press("Escape");
  await sleep(40);
  await page.keyboard.press(TAB);
  await sleep(20);
  check("panel flotante: mientras se cierra, Tab no entra en él", await page.evaluate(() => !document.activeElement?.closest(".mochi-popover-root") && document.querySelector(".mochi-popover").inert === true));
  await sleep(800);

  // --- panel lateral
  await page.goto(URL_ + "#/drawer");
  await sleep(500);
  const editDetails = page.getByRole("button", { name: "Edit details" });
  await focusClick(editDetails);
  await sleep(80);
  const drawer = page.getByRole("dialog", { name: "Project details" });
  const dwMid = await box(drawer);
  await sleep(800);
  const dwEnd = await box(drawer);
  check("panel lateral: entra deslizándose desde la derecha, de toda la altura", dwMid.x > dwEnd.x + 10 && Math.abs(dwEnd.x + dwEnd.width - 1272) < 1 && Math.abs(dwEnd.height - 1484) < 1, `x ${dwMid.x.toFixed(0)} → ${dwEnd.x.toFixed(0)}, alto ${dwEnd.height}`);
  check("panel lateral: el foco entra en el primer campo", (await page.evaluate(() => document.activeElement?.closest("label, .mochi-field")?.textContent ?? "")).includes("Name"));
  for (let i = 0; i < 9; i++) await page.keyboard.press(TAB);
  check("panel lateral: Tab no se sale del panel", await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]')));
  await page.screenshot({ path: `${OUT}/drawer.png` });
  const desc = await box(page.getByText("Changes are shared with everyone on the project."));
  await page.mouse.move(desc.x + 20, desc.y + desc.height / 2);
  await page.mouse.down();
  // a ritmo de dedo (deprisa sería lanzarlo y se cerraría)
  for (let i = 1; i <= 7; i++) {
    await page.mouse.move(desc.x + 20 + i * 10, desc.y + desc.height / 2);
    await sleep(16);
  }
  await sleep(30);
  const dwDrag = await box(drawer);
  await page.mouse.up();
  await sleep(900);
  const dwBack = await box(drawer);
  check("panel lateral: sigue al arrastre y, soltado pronto, vuelve", dwDrag.x - dwEnd.x > 40 && Math.abs(dwBack.x - dwEnd.x) < 1, `${dwEnd.x.toFixed(0)} → ${dwDrag.x.toFixed(0)} → ${dwBack.x.toFixed(0)}`);
  // deprisa, quieto y soltar no es lanzarlo: vuelve (100 px no llegan al tercio)
  await page.mouse.move(desc.x + 20, desc.y + desc.height / 2);
  await page.mouse.down();
  await page.mouse.move(desc.x + 120, desc.y + desc.height / 2, { steps: 3 });
  await sleep(400);
  await page.mouse.up();
  await sleep(900);
  check("panel lateral: arrastrado deprisa, parado y soltado, vuelve", (await page.getByRole("dialog").count()) === 1 && Math.abs((await box(drawer)).x - dwEnd.x) < 1);
  await page.mouse.move(desc.x + 20, desc.y + desc.height / 2);
  await page.mouse.down();
  await page.mouse.move(desc.x + 260, desc.y + desc.height / 2, { steps: 4 });
  await page.mouse.up();
  await sleep(900);
  check("panel lateral: arrastrado hacia su borde se cierra y el foco vuelve", (await page.getByRole("dialog").count()) === 0 && (await focusedName(page)) === "Edit details");
  await editDetails.click();
  await sleep(900);
  await page.mouse.move(desc.x + 20, desc.y + desc.height / 2);
  await page.mouse.down();
  await page.mouse.move(desc.x + 120, desc.y + desc.height / 2, { steps: 3 });
  await page.mouse.up();
  await sleep(900);
  check("panel lateral: lanzado hacia su borde se cierra aunque no llegue al tercio", (await page.getByRole("dialog").count()) === 0);
  await page.getByRole("button", { name: "Open menu" }).click();
  await sleep(800);
  const nav = await box(page.getByRole("dialog", { name: "Mochi" }));
  check("panel lateral: con side=left entra por la izquierda", Math.abs(nav.x - 8) < 1, `x ${nav.x}`);
  await page.mouse.click(1100, 700);
  await sleep(800);
  check("panel lateral: tocar el fondo lo cierra sin pulsar lo de debajo", (await page.getByRole("dialog").count()) === 0 && (await page.evaluate(() => location.hash)) === "#/drawer");
  await page.getByRole("button", { name: "Open menu" }).click();
  await sleep(700);
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await sleep(800);
  check("panel lateral: la X lo cierra", (await page.getByRole("dialog").count()) === 0);
  await focusClick(page.getByRole("button", { name: "Open menu" }));
  await sleep(700);
  await page.keyboard.press("Escape");
  await sleep(800);
  check("panel lateral: Esc lo cierra y el foco vuelve", (await page.getByRole("dialog").count()) === 0 && (await focusedName(page)) === "Open menu");

  // --- lista que se reordena
  await page.goto(URL_ + "#/reorder");
  await sleep(500);
  const titles = () => page.locator(".track__title").allTextContents();
  const rowOf = t => page.locator(".mochi-reorder__item", { hasText: t });
  const nd = await box(page.getByRole("button", { name: "Reorder Night Drive" }));
  const gh0 = await box(rowOf("Glass Harbour"));
  await page.mouse.move(nd.x + nd.width / 2, nd.y + nd.height / 2);
  await page.mouse.down();
  await page.mouse.move(nd.x + nd.width / 2, nd.y + nd.height / 2 + 125, { steps: 8 });
  await sleep(60);
  const ghMid = await box(rowOf("Glass Harbour"));
  const ndMid = await box(rowOf("Night Drive"));
  check("reordenar: la fila sigue al puntero y las demás le hacen hueco", ghMid.y < gh0.y - 2 && Math.abs(ndMid.y + ndMid.height / 2 - (nd.y + nd.height / 2 + 125)) < 12, `Glass ${gh0.y.toFixed(0)} → ${ghMid.y.toFixed(0)}`);
  check("reordenar: la fila que se mueve se levanta", (await scaleOf(rowOf("Night Drive"))) > 1.01);
  await page.screenshot({ path: `${OUT}/reorder.png`, clip: await box(page.locator('[data-demo="reorder-lista"]')) });
  await page.mouse.up();
  await sleep(900);
  check("reordenar: al soltar cambia el orden", (await titles()).join(",") === "Glass Harbour,Paper Moons,Night Drive,Afterglow,Soft Machines", (await titles()).join(","));
  check("reordenar: y la fila se asienta en su hueco", Math.abs((await scaleOf(rowOf("Night Drive"))) - 1) < 0.001 && (await rowOf("Night Drive").evaluate(e => e.style.transform)) === "");
  const pm = await box(page.getByRole("button", { name: "Reorder Paper Moons" }));
  await page.mouse.move(pm.x + pm.width / 2, pm.y + pm.height / 2);
  await page.mouse.down();
  await page.mouse.move(pm.x + pm.width / 2, pm.y + pm.height / 2 + 600, { steps: 10 });
  await sleep(60);
  const pastEnd = (await box(rowOf("Paper Moons"))).y - (await box(rowOf("Soft Machines"))).y;
  await page.mouse.up();
  await sleep(900);
  check("reordenar: más allá de la última se resiste y cae la última", pastEnd > 0 && pastEnd < 300 && (await titles())[4] === "Paper Moons", `se pasa ${pastEnd.toFixed(0)} px de 600`);
  await page.getByRole("button", { name: "Reset" }).click();
  await sleep(900);
  await page.getByRole("button", { name: "Reorder Night Drive" }).focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await sleep(400);
  const reorderLive = page.locator('.mochi-reorder ~ [role="status"]');
  check("reordenar: con teclado, cada paso se anuncia", (await reorderLive.textContent()) === "Night Drive, position 3 of 5.", await reorderLive.textContent());
  await page.keyboard.press("Space");
  await sleep(700);
  check("reordenar: Espacio la suelta en su sitio nuevo", (await titles()).join(",") === "Glass Harbour,Paper Moons,Night Drive,Afterglow,Soft Machines" && (await reorderLive.textContent()) === "Dropped Night Drive at position 3 of 5.", (await titles()).join(","));
  check("reordenar: el asa sigue enfocada tras soltar", (await focusedName(page)) === "Reorder Night Drive");
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Escape");
  await sleep(700);
  check("reordenar: Esc la devuelve a su sitio", (await titles())[2] === "Night Drive" && (await reorderLive.textContent()) === "Cancelled. Night Drive is back at position 3 of 5.");
  // Afterglow pasa de la cuarta a la primera
  // se mide en la página, fotograma a fotograma (leerlo desde fuera puede llegar tarde)
  const smYs = sampleFrames(page, () => Math.round([...document.querySelectorAll(".mochi-reorder__item")].find(e => e.textContent.includes("Afterglow")).getBoundingClientRect().y), 700);
  await page.getByRole("button", { name: "Sort A–Z" }).click();
  const smY = await smYs;
  check("reordenar: un cambio de orden desde fuera también se anima", new Set(smY).size > 4 && smY[smY.length - 1] !== smY[0], `${new Set(smY).size} posiciones, ${smY[0]} → ${smY[smY.length - 1]}`);

  // la lista cambia desde fuera a mitad de un arrastre
  const rl = await open({ viewport: { width: 1000, height: 600 } });
  await rl.goto(URL_ + "#/_cases/reorder-live");
  await sleep(500);
  const countFrames = () => rl.evaluate(() => {
    window.__raf = 0;
    if (!window.__rafWrapped) {
      const r = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = cb => { window.__raf++; return r(cb); };
      window.__rafWrapped = true;
    }
  });
  await countFrames();
  await rl.getByRole("button", { name: "Reorder Item 38" }).focus();
  await rl.keyboard.press("Space");
  await rl.evaluate(() => window.__reorder.append());
  await sleep(200);
  await rl.keyboard.press("ArrowDown");
  await rl.keyboard.press("ArrowDown");
  await sleep(600);
  const rlT = await rl.locator(".mochi-reorder__item", { hasText: "Item 38" }).evaluate(e => e.style.transform);
  await rl.keyboard.press("Space");
  await sleep(1200);
  await countFrames();
  await sleep(500);
  const rlTitles = await rl.locator(".track__title").allTextContents();
  check("reordenar: con una fila nueva a mitad, el teclado la lleva hasta la nueva última y todo se para", !/NaN/.test(rlT) && rlTitles.slice(-2).join(",") === "Item 40,Item 38" && (await rl.evaluate(() => window.__raf)) === 0, `${rlT} · ${rlTitles.slice(-3).join(",")}`);
  await rl.reload();
  await sleep(500);
  // sin selección de texto: con el botón pulsado junto al borde, el navegador desplaza la página
  // él solo al seleccionar, y aquí se mide solo lo que desplaza la lista
  await rl.evaluate(() => { document.body.style.userSelect = "none"; window.scrollTo(0, 0); });
  const i2 = await box(rl.getByRole("button", { name: "Reorder Item 2", exact: true }));
  await rl.mouse.move(i2.x + i2.width / 2, i2.y + i2.height / 2);
  await rl.mouse.down();
  // junto al borde de abajo se desplaza sola mientras se arrastra (la lista es más larga que la
  // pantalla): al quitar la fila tiene que parar
  await rl.mouse.move(i2.x + i2.width / 2, 590, { steps: 6 });
  await sleep(150);
  await rl.evaluate(() => window.__reorder.remove("i2"));
  await sleep(100);
  const rlY0 = await rl.evaluate(() => window.scrollY);
  await sleep(600);
  const rlY1 = await rl.evaluate(() => window.scrollY);
  await rl.mouse.up();
  check("reordenar: si la fila arrastrada desaparece, la página deja de desplazarse sola", rlY1 === rlY0, `${rlY0} → ${rlY1}`);
  await rl.context().close();

  // --- Studio, la app de demostración: los componentes juntos, como en un proyecto
  await page.goto(URL_ + "#/");
  await sleep(400);
  await page.getByRole("tab", { name: "Demo" }).click();
  await sleep(250);
  const studioList = page.locator(".studio .mochi-skeleton-swap");
  check("demo: el selector lleva a la app y la lista carga con esqueleto", (await page.evaluate(() => location.hash)) === "#/demo" && (await studioList.getAttribute("aria-busy")) === "true");
  await sleep(1500);
  const rows = page.locator(".studio-project");
  check("demo: después se ven los proyectos", (await rows.count()) === 5 && (await studioList.getAttribute("aria-busy")) === null);
  await page.screenshot({ path: `${OUT}/studio.png` });
  await page.getByRole("textbox", { name: "Search" }).fill("kernel");
  await sleep(900);
  check("demo: buscar filtra la lista", (await rows.count()) === 1 && (await rows.first().textContent()).includes("Kernel Panic"));
  await page.getByRole("textbox", { name: "Search" }).fill("");
  await sleep(900);
  await page.getByRole("button", { name: "Filters" }).click();
  await sleep(600);
  await page.getByRole("checkbox", { name: "Draft" }).click();
  // al cerrar, el panel vuelve al botón tal como queda (negro y «Filters · 2»), no como era
  const landing = sampleFrames(page, () => {
    const g = document.querySelector(".mochi-popover__ghost");
    return g && parseFloat(getComputedStyle(g).opacity) > 0.01 ? g.textContent : null;
  }, 500);
  await page.getByRole("button", { name: "Done" }).click();
  const landed = (await landing).filter(t => t !== null);
  check("panel flotante: al cerrar aterriza en el botón como ha quedado", landed.length > 3 && landed.every(t => t.includes("Filters · 2")), [...new Set(landed)].join(" | "));
  await sleep(900);
  check("demo: el panel de filtros filtra y el botón lo dice", (await rows.count()) === 3 && (await page.getByRole("button", { name: "Filters · 2" }).count()) === 1);
  // el botón pasa de surface a solid: su texto sigue al tono nuevo (antes, negro sobre negro)
  const filtLabel = await page.getByRole("button", { name: "Filters · 2" }).evaluate(e => {
    const l = e.querySelector(".mochi-swap__layer:not([data-leaving])");
    return [getComputedStyle(e).backgroundColor, getComputedStyle(l).color];
  });
  check("botón: al cambiar de variante, el texto cambia de color con él", filtLabel[0] !== filtLabel[1] && filtLabel[1] === "rgb(255, 255, 255)", filtLabel.join(" · "));
  await page.getByRole("button", { name: "Filters · 2" }).click();
  await sleep(600);
  await page.getByRole("button", { name: "Reset" }).click();
  await sleep(900);
  await page.getByRole("button", { name: "Actions for Field Notes" }).click();
  await sleep(600);
  await page.getByRole("menuitem", { name: "Rename" }).click();
  await sleep(800);
  const renameField = page.getByRole("textbox", { name: "Project name" });
  check("demo: renombrar abre la ventana con el nombre", (await renameField.inputValue()) === "Field Notes");
  await renameField.fill("Field Recordings");
  await page.keyboard.press("Enter");
  await sleep(900);
  check("demo: y lo renombra", (await page.getByRole("dialog").count()) === 0 && (await page.locator(".studio-project", { hasText: "Field Recordings" }).count()) === 1);
  await page.getByRole("button", { name: "Actions for Kernel Panic" }).click();
  await sleep(600);
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await sleep(800);
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await sleep(1700);
  check("demo: borrar pide confirmación, lo quita y ofrece deshacer", (await page.locator(".studio-project", { hasText: "Kernel Panic" }).count()) === 0 && (await page.getByRole("button", { name: "Undo" }).count()) === 1);
  await page.getByRole("button", { name: "Undo" }).click();
  await sleep(1000);
  check("demo: deshacer lo devuelve", (await page.locator(".studio-project", { hasText: "Kernel Panic" }).count()) === 1);
  // desde el botón negro, la ventana crece desenfocada mientras queda negro y llega nítida
  const growBlurs = sampleFrames(page, () => {
    const f = document.querySelector('[role="dialog"]')?.style.filter ?? "";
    return f ? parseFloat(f.slice(5)) : 0;
  }, 900);
  await focusClick(page.getByRole("button", { name: "New project" }).first());
  const gb = await growBlurs;
  check("demo: «New project» crece desde el botón negro con los bordes desenfocados y acaba nítido", Math.max(...gb) > 3 && gb[gb.length - 1] === 0, `máx ${Math.max(...gb).toFixed(1)}px, final ${gb[gb.length - 1]}`);
  await page.keyboard.press("Escape");
  await sleep(900);
  await page.keyboard.press("Control+k");
  await sleep(500);
  await page.keyboard.type("new pro");
  await page.keyboard.press("Enter");
  await sleep(900);
  check("demo: ⌘K abre la paleta de la app y crea un proyecto", (await page.getByRole("dialog", { name: "New project" }).count()) === 1 && (await page.evaluate(() => document.activeElement?.closest(".mochi-field")?.textContent ?? "")).includes("Project name"));
  await page.keyboard.type("Demo Tape");
  await page.getByRole("radio", { name: "Band" }).click();
  await page.getByRole("button", { name: "Create" }).click();
  await sleep(1800);
  check("demo: el proyecto nuevo aparece en la lista", (await page.locator(".studio-project", { hasText: "Demo Tape" }).count()) === 1);
  await page.locator(".studio-project__main", { hasText: "Night Drive" }).click();
  await sleep(700);
  check("demo: abrir un proyecto", (await page.getByRole("heading", { name: "Night Drive", level: 1 }).count()) === 1);
  await page.getByRole("tab", { name: "Tracks" }).click();
  await sleep(700);
  await page.getByRole("button", { name: "Play Glass Harbour" }).click();
  await sleep(900);
  check("demo: reproducir una pista saca el reproductor abajo", (await page.locator(".studio-dock .mochi-player-host").count()) === 1 && (await page.getByRole("button", { name: "Pause Glass Harbour" }).count()) === 1);
  await page.getByRole("button", { name: "Reorder Night Drive" }).focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Space");
  await sleep(800);
  check("demo: las pistas se reordenan", (await page.locator(".studio-track__title").allTextContents()).slice(0, 2).join(",") === "Glass Harbour,Night Drive");
  const uploadCut = page.evaluate(() => new Promise(done => {
    const out = [], t0 = performance.now();
    const f = () => {
      const panels = document.querySelector(".mochi-tabs__panels");
      const rows = document.querySelectorAll(".studio-track");
      const last = rows[rows.length - 1];
      if (panels && last && getComputedStyle(panels).overflow === "hidden") out.push(last.getBoundingClientRect().bottom - panels.getBoundingClientRect().bottom);
      if (performance.now() - t0 < 700) requestAnimationFrame(f); else done(out);
    };
    requestAnimationFrame(f);
  }));
  await page.getByRole("button", { name: "Upload stem" }).click();
  const cuts = await uploadCut;
  check("demo: la subida abre su hueco sin que las pestañas recorten la última pista", cuts.every(c => c <= 0.5), `hasta ${Math.max(0, ...cuts).toFixed(0)} px en ${cuts.length} fotogramas`);
  check("demo: subir enseña el progreso sin valor mientras prepara", (await page.getByRole("progressbar", { name: "Preparing stem…" }).getAttribute("aria-valuenow")) === null);
  await page.waitForFunction(() => [...document.querySelectorAll(".studio-track__title")].some(e => e.textContent === "Stem 6"), null, { timeout: 12000 });
  check("demo: y al terminar añade la pista", (await page.locator(".studio-track__title").count()) === 6);
  await page.getByRole("button", { name: "Share" }).click();
  await sleep(700);
  check("demo: compartir abre su panel", (await page.getByRole("dialog", { name: "Share project" }).count()) === 1);
  await page.getByRole("button", { name: "Copy link" }).click();
  await sleep(700);
  check("demo: copiar el enlace lo cierra y avisa", (await page.getByRole("dialog").count()) === 0 && (await page.getByText("Link copied").count()) === 1);
  await page.getByRole("button", { name: "Edit details" }).click();
  await sleep(900);
  // con una pista sonando, Studio vuelve a pintar varias veces por segundo: el panel sigue al dedo
  const playing = (await page.locator(".studio-dock .mochi-player-host").count()) === 1;
  const edPanel = page.getByRole("dialog", { name: "Edit details" });
  const ed0 = await box(edPanel);
  const edDesc = await box(edPanel.locator(".mochi-drawer__desc"));
  await page.mouse.move(edDesc.x + 20, edDesc.y + edDesc.height / 2);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) {
    await page.mouse.move(edDesc.x + 20 + i * 10, edDesc.y + edDesc.height / 2);
    await sleep(16);
  }
  const held = [];
  for (let i = 0; i < 5; i++) {
    await sleep(150);
    held.push((await box(edPanel)).x - ed0.x);
  }
  await page.mouse.up();
  await sleep(900);
  check("demo: con una pista sonando, el panel lateral se queda donde lo lleva el dedo", playing && held.every(d => Math.abs(d - 100) < 2) && Math.abs((await box(edPanel)).x - ed0.x) < 1, `${playing ? "sonando" : "en silencio"}; ${held.map(d => d.toFixed(0)).join(",")}`);
  const editName = page.getByRole("dialog", { name: "Edit details" }).getByRole("textbox", { name: "Name" });
  await editName.fill("Night Drive (Remix)");
  await page.getByRole("button", { name: "Save" }).click();
  await sleep(900);
  check("demo: el panel lateral edita los detalles", (await page.getByRole("heading", { name: "Night Drive (Remix)", level: 1 }).count()) === 1);
  // abrir una sección de los ajustes dentro de las pestañas: las pestañas siguen su alto sin
  // recortar la tarjeta (esquinas y sombra enteras)
  await page.getByRole("tab", { name: "Settings" }).click();
  // que acabe antes el cambio de pestaña (también anima el alto)
  await page.waitForFunction(() => document.querySelector(".studio .mochi-tabs__panels").style.overflow !== "hidden");
  await sleep(300);
  const tabClip = sampleFrames(page, () => {
    const item = [...document.querySelectorAll(".studio .mochi-accordion__item")].find(e => e.textContent.startsWith("Delete project"));
    return [document.querySelector(".studio .mochi-tabs__panels").style.overflow, item.querySelector(".mochi-accordion__region").offsetHeight];
  }, 700);
  await page.getByRole("button", { name: "Delete project" }).first().click();
  const tc = await tabClip;
  check("demo: abrir una sección de los ajustes no recorta la tarjeta", new Set(tc.map(x => x[1])).size > 4 && tc.every(x => x[0] !== "hidden"), `${tc.filter(x => x[0] === "hidden").length} fotogramas recortados de ${tc.length}`);
  // cambiar de página: la vieja sale y la nueva entra (dos capas un momento, luego una)
  const pageLayers = sampleFrames(page, () => document.querySelectorAll(".studio > .mochi-swap > .mochi-swap__layer").length, 800);
  await page.getByRole("link", { name: "Settings" }).click();
  const layersSeen = await pageLayers;
  check("demo: al cambiar de página, la vieja se funde en la nueva", Math.max(...layersSeen) === 2 && layersSeen[layersSeen.length - 1] === 1, layersSeen.join(""));
  const emailField = page.getByRole("textbox", { name: "Email" });
  await emailField.fill("ada@");
  await page.getByRole("button", { name: "Save changes" }).click();
  await sleep(600);
  check("demo: en ajustes, un correo mal escrito se marca y se enfoca", (await emailField.getAttribute("aria-invalid")) === "true" && (await page.evaluate(() => document.activeElement?.getAttribute("name"))) === "email");
  await emailField.fill("ada@studio.example");
  await page.getByRole("checkbox", { name: "Weekly digest" }).click();
  check("demo: con todas las avisos marcados, la casilla general deja el mixto", (await page.getByRole("checkbox", { name: "Email me about" }).getAttribute("aria-checked")) === "true");
  await page.getByRole("button", { name: "Save changes" }).click();
  await sleep(1600);
  check("demo: guardar los ajustes avisa", (await page.getByText("Settings saved").count()) === 1);
  await page.getByRole("link", { name: "Help" }).click();
  await sleep(600);
  await page.getByRole("button", { name: "Search Studio" }).click();
  await sleep(600);
  check("demo: la ayuda abre la paleta", (await page.getByRole("dialog", { name: "Command palette" }).count()) === 1);
  await page.keyboard.press("Escape");
  await sleep(600);
  await page.getByRole("tab", { name: "Lista" }).click();
  await sleep(500);
  check("demo: el selector vuelve a la lista donde estaba", (await page.evaluate(() => location.hash)) === "#/" && (await page.locator('[data-demo="button"]').count()) === 1);

  // --- casos límite de las superposiciones
  await page.goto(URL_ + "#/_cases/menu-tooltip");
  await sleep(500);
  for (const [id, label] of [["mt1", "menú fuera"], ["mt2", "tooltip fuera"]]) {
    await page.mouse.move(5, 5);
    await sleep(400);
    await page.hover(`#${id}`);
    await sleep(800);
    const tipShown = (await page.locator('.mochi-tooltip[data-state="open"]').count()) === 1;
    await page.click(`#${id}`);
    await sleep(600);
    check(`menú y tooltip juntos (${label}): sale el tooltip y se abre el menú`, tipShown && (await page.locator(`#${id}`).getAttribute("aria-expanded")) === "true" && (await page.getByRole("menu").count()) === 1);
    await page.keyboard.press("Escape");
    await sleep(700);
  }
  await page.goto(URL_ + "#/_cases/nested");
  await sleep(400);
  await page.click("#open-a");
  await sleep(800);
  await page.click("#open-b");
  await sleep(800);
  await page.keyboard.press(TAB);
  check("diálogo anidado: Tab recorre el de dentro", await page.evaluate(() => document.activeElement?.closest('[role="dialog"]')?.querySelector(".mochi-dialog__title")?.textContent === "B"));
  await page.goto(URL_ + "#/_cases/nested-locked");
  await sleep(600);
  await page.click("#open-a");
  await sleep(800);
  await page.click("#open-b");
  await sleep(800);
  await page.keyboard.press("Escape");
  await sleep(800);
  check("diálogo anidado: Esc no cierra el de fuera si el de dentro no se deja cerrar", (await page.locator('.mochi-dialog-root[data-state="open"]').count()) === 2);
  await page.goto(URL_ + "#/_cases/two-openers");
  await sleep(600);
  await focusClick(page.locator("#btn-a"));
  await sleep(800);
  await page.keyboard.press("Escape");
  await sleep(120);
  await focusClick(page.locator("#btn-b"));
  await sleep(800);
  await page.keyboard.press("Escape");
  await sleep(900);
  check("diálogo: reabierto desde otro botón mientras se cerraba, vuelve a ese botón", (await focusedName(page)) === "Edit B" && (await page.locator("#btn-a").evaluate(e => getComputedStyle(e).opacity)) === "1");
  await page.goto(URL_ + "#/_cases/autofocus");
  await sleep(500);
  await page.click("#open");
  await sleep(800);
  check("diálogo: un campo con autoFocus recibe el foco", (await page.evaluate(() => document.activeElement?.id)) === "field");
  await page.keyboard.press("Escape");
  await sleep(700);

  // --- tema oscuro
  await page.goto(URL_ + "#/");
  await sleep(500);
  const themeBox = await box(page.getByRole("tablist", { name: "Theme" }));
  const vh = page.viewportSize().height;
  check("tema: el selector va abajo de la columna lateral, no en la barra", themeBox.x < 240 && vh - (themeBox.y + themeBox.height) < 40 && !(await page.locator(".bar").isVisible()), `x ${themeBox.x.toFixed(0)}, a ${(vh - themeBox.y - themeBox.height).toFixed(0)} px del borde`);
  await page.getByRole("tab", { name: "Dark" }).click();
  await sleep(600);
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  check("tema: oscuro cambia el lienzo", (await page.evaluate(() => document.documentElement.dataset.theme)) === "dark" && bg === "rgb(15, 15, 14)", bg);
  check("tema: las barras del navegador van del color del lienzo", (await page.evaluate(() => document.querySelector('meta[name="theme-color"]').content)) === bg);
  // en oscuro, el botón principal dentro de una ventana va invertido (claro, texto oscuro)
  await page.goto(URL_ + "#/demo");
  await sleep(1500);
  await page.getByRole("button", { name: "New project" }).first().click();
  await sleep(1000);
  const darkCreate = await page.getByRole("button", { name: "Create" }).evaluate(e => [getComputedStyle(e).backgroundColor, getComputedStyle(e.querySelector(".mochi-swap__layer:not([data-leaving])")).color]);
  check("tema oscuro: el botón principal de una ventana va invertido", darkCreate[0] === "rgb(244, 242, 238)" && darkCreate[1] === "rgb(13, 13, 14)", darkCreate.join(" / "));
  await page.keyboard.press("Escape");
  await sleep(900);
  await page.goto(URL_ + "#/");
  await sleep(500);
  await page.mouse.move(10, 10);
  await sleep(3500); // que se vaya el aviso
  await page.screenshot({ path: `${OUT}/dark.png`, fullPage: true });
  await page.context().close();

  // --- movimiento reducido: sin animación
  const rm = await open({ reducedMotion: "reduce" });
  const sw2 = rm.locator("#sw-notify");
  await sw2.click();
  await sleep(40);
  const r0 = await box(sw2.locator(".mochi-switch__knob"));
  await sleep(600);
  const r1 = await box(sw2.locator(".mochi-switch__knob"));
  check("movimiento reducido: el switch salta sin animar", Math.abs(r0.x - r1.x) < 0.5, `${r0.x} vs ${r1.x}`);
  await rm.goto(URL_ + "#/checkbox");
  await sleep(500);
  const rmBox = rm.getByRole("checkbox", { name: "Videos" });
  await rmBox.click();
  await sleep(40);
  check("movimiento reducido: la casilla se marca sin animar", Math.abs((await scaleOf(rmBox.locator(".mochi-choice__fill"))) - 1) < 0.001);
  await rm.goto(URL_ + "#/progress");
  await sleep(500);
  const rmBar = rm.getByRole("progressbar", { name: "Syncing library" }).locator(".mochi-progress__bar");
  const rb0 = await box(rmBar);
  await sleep(900);
  const rb1 = await box(rmBar);
  check("movimiento reducido: lo indeterminado se queda quieto y respira", Math.abs(rb0.x - rb1.x) < 0.5 && Math.abs(rb0.width - rb1.width) < 0.5 && (await rmBar.evaluate(e => getComputedStyle(e).animationName)) === "mochi-breathe");
  await rm.goto(URL_ + "#/skeleton");
  await sleep(300);
  check("movimiento reducido: el esqueleto no brilla", (await rm.locator(".mochi-skeleton").first().evaluate(e => getComputedStyle(e).animationName)) === "none");
  const transforms = (sel, ms) => sampleFrames(rm, new Function(`return getComputedStyle(document.querySelector(${JSON.stringify(sel)})).transform`), ms);
  await rm.goto(URL_ + "#/reorder");
  await sleep(500);
  await rm.getByRole("button", { name: "Reorder Night Drive" }).focus();
  await rm.keyboard.press("Space");
  await sleep(300);
  const rmRow = transforms(".mochi-reorder__item[data-dragging]", 400);
  await rm.keyboard.press("ArrowDown");
  const rmSteps = new Set(await rmRow).size;
  await rm.keyboard.press("Escape");
  check("movimiento reducido: la fila movida con el teclado salta a su hueco", rmSteps <= 2, `${rmSteps} posiciones distintas`);
  await rm.goto(URL_ + "#/drawer");
  await sleep(500);
  await rm.getByRole("button", { name: "Edit details" }).click();
  await sleep(500);
  const rmDesc = await box(rm.locator(".mochi-drawer__desc"));
  await rm.mouse.move(rmDesc.x + 20, rmDesc.y + 4);
  await rm.mouse.down();
  for (let i = 1; i <= 8; i++) {
    await rm.mouse.move(rmDesc.x + 20 + i * 10, rmDesc.y + 4);
    await sleep(16);
  }
  await sleep(100);
  const rmBack = transforms(".mochi-drawer", 400);
  await rm.mouse.up();
  const rmDrawer = new Set(await rmBack).size;
  check("movimiento reducido: el panel lateral soltado vuelve de golpe", rmDrawer <= 2, `${rmDrawer} posiciones distintas`);
  await rm.context().close();

  // --- alto contraste (colores forzados): el estado se sigue viendo
  if (CHROMIUM) {
  const fc = await open({ forcedColors: "active" });
  await fc.goto(URL_ + "#/checkbox");
  await sleep(500);
  const fcFill = await fc.getByRole("radio", { name: "Standard" }).locator(".mochi-choice__fill").evaluate(e => getComputedStyle(e).backgroundColor);
  const fcRing = await fc.getByRole("checkbox", { name: "Videos" }).locator(".mochi-choice__ring").evaluate(e => `${getComputedStyle(e).borderTopStyle} ${getComputedStyle(e).borderTopWidth}`);
  await fc.goto(URL_ + "#/progress");
  await sleep(500);
  const fcBar = await fc.getByRole("progressbar", { name: "Storage" }).locator(".mochi-progress__bar").evaluate(e => getComputedStyle(e).backgroundColor);
  const fcTrack = await fc.getByRole("progressbar", { name: "Storage" }).evaluate(e => getComputedStyle(e).backgroundColor);
  const fcFocus = async (hash, sel) => {
    await fc.goto(URL_ + hash);
    await sleep(400);
    await fc.locator(sel).first().focus();
    await fc.keyboard.press(SHIFT_TAB);
    await fc.keyboard.press(TAB);
    return fc.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  };
  const fcAcc = await fcFocus("#/accordion", ".mochi-accordion__trigger");
  const fcSel = await fcFocus("#/select", ".mochi-select__trigger");
  // interruptor encendido, pestaña elegida, bordes de botón y ventana, y el reproductor (que solo
  // era fondo): con los colores del sistema
  await fc.goto(URL_ + "#/");
  await sleep(800);
  const fcOn = await fc.evaluate(() => {
    const bg = e => getComputedStyle(document.querySelector(e)).backgroundColor;
    const page = getComputedStyle(document.body).backgroundColor;
    return {
      on: bg('.mochi-switch[data-state="on"] .mochi-switch__track') !== page,
      tab: bg(".mochi-seg__indicator") !== page,
      button: getComputedStyle(document.querySelector("button.mochi-morph")).outlineStyle === "solid",
      disc: bg(".mochi-player__disc") !== page,
    };
  });
  check("alto contraste: interruptor, pestaña elegida, bordes y reproductor se ven", Object.values(fcOn).every(Boolean), JSON.stringify(fcOn));
  check("alto contraste: el foco del acordeón y del selector se ve", fcAcc === "solid" && fcSel === "solid", `${fcAcc} · ${fcSel}`);
  check("alto contraste: la opción elegida, el filo y la barra se ven", fcFill !== "rgba(0, 0, 0, 0)" && /^solid (1|1\.5)px$/.test(fcRing) && fcBar !== fcTrack, `${fcFill} · ${fcRing} · ${fcBar} sobre ${fcTrack}`);
  await fc.context().close();
  }

  // --- la parte visible de la pantalla (en Safari de iOS, la que deja el teclado): se simula
  // sustituyendo window.visualViewport, porque el teclado no se puede simular
  const withVisual = async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 780 } });
    await ctx.addInitScript(() => {
      const vv = new EventTarget();
      Object.assign(vv, { offsetTop: 0, offsetLeft: 0, pageTop: 0, pageLeft: 0, width: innerWidth, height: innerHeight, scale: 1 });
      Object.defineProperty(window, "visualViewport", { value: vv, configurable: true });
      window.__vv = vv;
    });
    const pg = await ctx.newPage();
    pg.on("pageerror", e => errors.push(e.message));
    return pg;
  };
  const setVisual = (pg, top, height) =>
    pg.evaluate(([t, h]) => {
      Object.assign(window.__vv, { offsetTop: t, height: h });
      window.__vv.dispatchEvent(new Event("resize"));
    }, [top, height]);

  const vp = await withVisual();
  const vvCtx = vp.context();
  await vp.goto(URL_ + "#/palette");
  await sleep(500);
  await vp.getByRole("button", { name: "Open command palette" }).click();
  await sleep(500);
  await setVisual(vp, 120, 400);
  await sleep(700);
  const vr = await box(vp.locator(".mochi-cmdk-root"));
  const vpanel = await box(vp.getByRole("dialog", { name: "Command palette" }));
  check("paleta: sigue la parte visible cuando sale el teclado", Math.abs(vr.y - 120) < 0.5 && Math.abs(vr.height - 400) < 0.5, `y ${vr.y} alto ${vr.height}`);
  check("paleta: cabe entera encima del teclado", vpanel.y + vpanel.height <= 520 + 0.5, `acaba en ${(vpanel.y + vpanel.height).toFixed(0)}`);
  check("paleta: la página de debajo no se desplaza mientras está abierta", (await vp.evaluate(() => document.documentElement.style.overflow)) === "hidden");
  await vvCtx.close();

  const rn = await withVisual();
  await rn.goto(URL_ + "#/dialog");
  await sleep(500);
  await rn.getByRole("button", { name: "Rename" }).click();
  await sleep(900);
  await setVisual(rn, 0, 440);
  await sleep(900);
  const rs = await box(rn.getByRole("dialog", { name: "Rename project" }));
  const rf = await box(rn.getByRole("textbox", { name: "Project name" }));
  check("hoja: sube con el teclado hasta quedar encima", Math.abs(rs.y + rs.height - 432) < 1 && rf.y + rf.height <= 440, `hoja acaba en ${(rs.y + rs.height).toFixed(0)}, campo en ${(rf.y + rf.height).toFixed(0)}`);
  await setVisual(rn, 0, 780);
  await sleep(900);
  const rs2 = await box(rn.getByRole("dialog", { name: "Rename project" }));
  check("hoja: al irse el teclado vuelve abajo", Math.abs(rs2.y + rs2.height - 772) < 1, `acaba en ${(rs2.y + rs2.height).toFixed(0)}`);
  await rn.keyboard.press("Escape");
  await sleep(900);
  await rn.context().close();

  // teclado en Studio: el título va pegado al borde de arriba de la hoja en cada fotograma (no
  // salta) y, si no cabe, título y botones quedan dentro y se desplaza lo de en medio
  const kb = await withVisual();
  await kb.goto(URL_ + "#/demo");
  await sleep(1800);
  await kb.getByRole("button", { name: "New project" }).first().click();
  await sleep(1000);
  const titleGap = () => kb.evaluate(() => {
    const d = document.querySelector('[role="dialog"]').getBoundingClientRect();
    return document.querySelector('[role="dialog"] .mochi-dialog__title').getBoundingClientRect().top - d.top;
  });
  const gap0 = await titleGap();
  const gaps = sampleFrames(kb, () => {
    const d = document.querySelector('[role="dialog"]').getBoundingClientRect();
    return document.querySelector('[role="dialog"] .mochi-dialog__title').getBoundingClientRect().top - d.top;
  }, 700);
  await setVisual(kb, 0, 360);
  const gs = await gaps;
  check("hoja con teclado: el contenido sube con la hoja, sin saltos", gs.every(g => Math.abs(g - gap0) < 1), `título a ${Math.min(...gs).toFixed(0)}–${Math.max(...gs).toFixed(0)} px del borde (en reposo ${gap0.toFixed(0)})`);
  await sleep(600);
  const kbInside = await kb.evaluate(() => {
    const d = document.querySelector('[role="dialog"]').getBoundingClientRect();
    const all = [...document.querySelectorAll('[role="dialog"] .mochi-dialog__title, [role="dialog"] .mochi-dialog__actions button')].map(e => e.getBoundingClientRect());
    const body = document.querySelector('[role="dialog"] .mochi-dialog__body');
    return all.every(b => b.top >= d.top - 0.5 && b.bottom <= d.bottom + 0.5) && d.bottom <= 360.5 && body.scrollHeight > body.clientHeight;
  });
  check("hoja con teclado: título y botones a la vista; se desplaza lo de en medio", kbInside);
  // se cierra con el teclado abierto: baja entera hasta salir por abajo de la pantalla
  const exits = sampleFrames(kb, () => { const d = document.querySelector('[role="dialog"]'); return d ? d.getBoundingClientRect().top : null; }, 900);
  await kb.getByRole("button", { name: "Cancel" }).click();
  await sleep(80);
  await setVisual(kb, 0, 780);
  const ex = (await exits).filter(y => y !== null);
  check("hoja con teclado: al cerrar baja hasta salir por abajo", ex.length > 2 && ex[ex.length - 1] >= 770, `último borde de arriba en ${ex[ex.length - 1]?.toFixed(0)}`);
  await kb.context().close();

  // iOS desplaza la página con el teclado aunque esté bloqueada: al cerrar vuelve a su sitio
  const sc = await withVisual();
  await sc.goto(URL_ + "#/dialog");
  await sleep(600);
  await sc.getByRole("button", { name: "Rename" }).click();
  await sleep(800);
  const scY0 = await sc.evaluate(() => window.scrollY);
  await setVisual(sc, 0, 440);
  await sc.evaluate(y => window.scrollTo(0, y + 260), scY0);
  await sleep(100);
  await setVisual(sc, 0, 780);
  await sc.keyboard.press("Escape");
  await sleep(900);
  const scY1 = await sc.evaluate(() => window.scrollY);
  check("hoja: al cerrarse, la página vuelve a donde estaba", scY1 === scY0, `${scY0} → ${scY1}`);
  // con el teclado fuera, la app cierra y lleva la página a otro sitio en el mismo gesto: se queda
  await sc.getByRole("button", { name: "Rename" }).click();
  await sleep(800);
  await setVisual(sc, 0, 440);
  await sc.evaluate(y => window.scrollTo(0, y + 260), scY0);
  await sleep(100);
  await sc.evaluate(() => {
    window.scrollTo(0, 40);
    document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  });
  await sleep(900);
  check("hoja: si la app desplaza la página al cerrar, no se deshace", (await sc.evaluate(() => window.scrollY)) === 40, `${await sc.evaluate(() => window.scrollY)}`);
  await sc.context().close();
  // sin teclado (ordenador): lo que desplaza la app con algo abierto se queda al cerrar
  const sd = await open({ viewport: { width: 1280, height: 500 } });
  await sd.goto(URL_ + "#/dialog");
  await sleep(600);
  await sd.getByRole("button", { name: "Rename" }).click();
  await sleep(800);
  await sd.evaluate(() => window.scrollTo(0, 300));
  await sleep(100);
  await sd.keyboard.press("Escape");
  await sleep(900);
  check("ventana: lo que desplaza la app mientras está abierta se queda al cerrar", (await sd.evaluate(() => window.scrollY)) === 300, `${await sd.evaluate(() => window.scrollY)}`);
  await sd.context().close();

  // la etiqueta del campo sobre el lienzo, dentro de la ventana, en claro: 4,5:1 como mínimo
  const ct = await open();
  await ct.goto(URL_ + "#/dialog");
  await sleep(500);
  await ct.getByRole("button", { name: "Rename" }).click();
  await sleep(900);
  const labelRatio = await ct.evaluate(() => {
    const rgb = c => c.match(/[\d.]+/g).map(Number);
    const lin = v => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    const L = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    const boxEl = document.querySelector('[role="dialog"] .mochi-field__box');
    const bg = rgb(getComputedStyle(boxEl).backgroundColor);
    const fg = rgb(getComputedStyle(boxEl.querySelector(".mochi-field__label")).color);
    const a = fg[3] ?? 1;
    const [x, y] = [L([0, 1, 2].map(i => fg[i] * a + bg[i] * (1 - a))), L(bg)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  });
  check("ventana: la etiqueta del campo se lee (4,5:1) sobre el lienzo", labelRatio >= 4.5, labelRatio.toFixed(2));
  await ct.context().close();

  // con viewport-fit=cover (zonas seguras emuladas: muesca a los lados en horizontal, barra de
  // estado arriba en vertical), el contenido de los paneles y de la hoja queda fuera de ellas
  if (CHROMIUM) {
  const safeAt = async (viewport, insets, hash) => {
    const pg = await open({ viewport, hasTouch: true, isMobile: true });
    const cdp = await pg.context().newCDPSession(pg);
    await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets });
    await pg.goto(URL_ + hash);
    await pg.evaluate(() => document.querySelector('meta[name="viewport"]').setAttribute("content", "width=device-width, initial-scale=1, viewport-fit=cover"));
    await sleep(500);
    return pg;
  };
  const sa = await safeAt({ width: 844, height: 390 }, { top: 0, left: 47, right: 47, bottom: 21 }, "#/drawer");
  const saBoxes = [];
  for (const name of ["Open menu", "Edit details"]) {
    await sa.getByRole("button", { name }).first().click();
    await sleep(1000);
    saBoxes.push({ title: await box(sa.locator(".mochi-drawer__title")), close: await box(sa.getByRole("button", { name: "Close", exact: true })) });
    await sa.keyboard.press("Escape");
    await sleep(900);
  }
  await sa.goto(URL_ + "#/dialog");
  await sleep(500);
  await sa.getByRole("button", { name: "Open sheet" }).first().click();
  await sleep(1000);
  const saSheet = await box(sa.locator(".mochi-dialog__title"));
  check("zonas seguras en horizontal: panel lateral y hoja quedan fuera de la muesca", saBoxes[0].title.x >= 47 && saBoxes[1].close.x + saBoxes[1].close.width <= 797 && saSheet.x >= 47 && saSheet.x + saSheet.width <= 797, `izquierdo ${saBoxes[0].title.x.toFixed(0)}, derecho ${(saBoxes[1].close.x + saBoxes[1].close.width).toFixed(0)}, hoja ${saSheet.x.toFixed(0)}`);
  await sa.context().close();
  const sp = await safeAt({ width: 390, height: 844 }, { top: 47, left: 0, right: 0, bottom: 34 }, "#/drawer");
  await sp.getByRole("button", { name: "Edit details" }).first().click();
  await sleep(1000);
  const spClose = await box(sp.getByRole("button", { name: "Close", exact: true }));
  check("zonas seguras en vertical: la X del panel lateral queda bajo la barra de estado", spClose.y >= 47, `y ${spClose.y.toFixed(0)}`);
  await sp.context().close();
  }

  // --- tableta en vertical (iPad, 820 puntos): columna lateral como en escritorio
  const tab = await open({ viewport: { width: 820, height: 1180 }, hasTouch: true });
  for (const h of ["#/", "#/demo"]) {
    await tab.goto(URL_ + h);
    await sleep(900);
    const t = await tab.evaluate(() => ({
      column: getComputedStyle(document.querySelector(".site")).gridTemplateColumns.split(" ").length === 2,
      menu: document.querySelector(".site-menu").getClientRects().length > 0,
      over: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    }));
    check(`tableta en vertical (${h}): columna lateral, sin menú y sin salirse`, t.column && !t.menu && !t.over, JSON.stringify(t));
  }
  await tab.context().close();

  // --- hoja en pantalla de móvil
  const mob = await open({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
  await mob.goto(URL_ + "#/dialog");
  await sleep(500);
  const del = mob.getByRole("button", { name: "Delete project" }).first();
  await del.click();
  await sleep(800);
  const mb = await box(mob.getByRole("alertdialog"));
  check("hoja: en móvil las ventanas salen desde abajo", Math.abs(mb.y + mb.height - 772) < 1.5 && Math.abs(mb.width - 374) < 1, `y ${mb.y.toFixed(0)} alto ${mb.height.toFixed(0)} ancho ${mb.width.toFixed(0)}`);
  await mob.screenshot({ path: `${OUT}/sheet.png` });
  const grab = await box(mob.locator(".mochi-dialog__grab"));
  await mob.mouse.move(grab.x + grab.width / 2, grab.y + 12);
  await mob.mouse.down();
  await mob.mouse.move(grab.x + grab.width / 2, grab.y + 60, { steps: 4 });
  await sleep(30);
  const dragged = await box(mob.getByRole("alertdialog"));
  check("hoja: sigue al dedo al arrastrarla", dragged.y - mb.y > 40, `${mb.y} → ${dragged.y}`);
  await mob.mouse.move(grab.x + grab.width / 2, grab.y + 260, { steps: 3 });
  await mob.mouse.up();
  await sleep(900);
  check("hoja: arrastrada hacia abajo se cierra", (await mob.locator(".mochi-dialog-root").count()) === 0);
  await mob.goto(URL_ + "#/_cases/veto");
  await sleep(500);
  await mob.click("#open");
  await sleep(900);
  const v0 = await box(mob.locator(".mochi-dialog"));
  const vg = await box(mob.locator(".mochi-dialog__grab"));
  await mob.mouse.move(vg.x + vg.width / 2, vg.y + 12);
  await mob.mouse.down();
  await mob.mouse.move(vg.x + vg.width / 2, vg.y + 220, { steps: 5 });
  await mob.mouse.up();
  await sleep(1200);
  const v1 = await box(mob.locator(".mochi-dialog"));
  check("hoja: si no se deja cerrar, vuelve a su sitio", Math.abs(v1.y - v0.y) < 1.5, `${v0.y} → ${v1.y}`);
  await mob.goto(URL_ + "#/popover");
  await sleep(500);
  await mob.getByRole("button", { name: "Filters" }).tap();
  await sleep(900);
  const popSheet = await box(mob.getByRole("dialog", { name: "Show" }));
  check("panel flotante: en móvil sale como hoja desde abajo", Math.abs(popSheet.y + popSheet.height - 772) < 1.5 && Math.abs(popSheet.width - 374) < 1, `y ${popSheet.y.toFixed(0)} alto ${popSheet.height.toFixed(0)}`);
  await mob.goto(URL_ + "#/drawer");
  await sleep(500);
  await mob.getByRole("button", { name: "Open menu" }).tap();
  await sleep(900);
  const mobNav = await box(mob.getByRole("dialog", { name: "Mochi" }));
  check("panel lateral: en móvil deja ver 48 px de página", Math.abs(mobNav.x - 8) < 1 && Math.abs(mobNav.width - 320) < 1 && Math.abs(mobNav.height - 764) < 1, `x ${mobNav.x} ancho ${mobNav.width} alto ${mobNav.height}`);
  // «Lista» en móvil: los enlaces y el tema van en el panel lateral
  await mob.goto(URL_ + "#/");
  await sleep(600);
  check("lista en móvil: sin tira de enlaces ni tema a la vista", !(await mob.locator(".nav .nav__list").isVisible()) && !(await mob.getByRole("tablist", { name: "Theme" }).first().isVisible()));
  await mob.getByRole("button", { name: "Open navigation" }).tap();
  await sleep(900);
  const listPanel = mob.getByRole("dialog", { name: "Componentes" });
  const themeInPanel = await box(listPanel.getByRole("tablist", { name: "Theme" }));
  const listBox = await box(listPanel);
  check("lista en móvil: el menú abre el panel con los componentes y el tema abajo del todo", (await listPanel.getByRole("link", { name: "Button" }).count()) === 1 && listBox.y + listBox.height - (themeInPanel.y + themeInPanel.height) < 40, `tema a ${(listBox.y + listBox.height - themeInPanel.y - themeInPanel.height).toFixed(0)} px del borde`);
  await listPanel.getByRole("link", { name: "Button" }).tap();
  await sleep(900);
  check("lista en móvil: elegir un componente lo abre y cierra el panel", (await mob.evaluate(() => location.hash)) === "#/button" && (await mob.getByRole("dialog").count()) === 0);
  await mob.goto(URL_ + "#/demo");
  await sleep(1500);
  check("demo en móvil: sin desplazamiento horizontal", await mob.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
  await mob.getByRole("button", { name: "Open navigation" }).tap();
  await sleep(900);
  const mobStudio = await box(mob.getByRole("dialog", { name: "Studio" }));
  check("demo en móvil: la navegación sale en el panel lateral", Math.abs(mobStudio.x - 8) < 1 && mobStudio.width > 280);
  await mob.getByRole("dialog", { name: "Studio" }).getByRole("link", { name: "Settings" }).tap();
  await sleep(900);
  check("demo en móvil: elegir una sección la abre y cierra el panel", (await mob.evaluate(() => location.hash)) === "#/demo/settings" && (await mob.getByRole("dialog").count()) === 0);
  // página más corta que la pantalla: el sobrante va abajo, no a la fila de la cabecera
  await mob.goto(URL_ + "#/demo/p/field-notes");
  await sleep(1500);
  await mob.getByRole("tab", { name: "Settings" }).tap();
  await sleep(900);
  await mob.getByRole("button", { name: "General" }).tap();
  await sleep(900);
  const shortRows = await mob.evaluate(() => [Math.round(document.querySelector(".nav").getBoundingClientRect().height), parseFloat(getComputedStyle(document.querySelector(".site")).gridTemplateRows), document.documentElement.scrollHeight <= innerHeight]);
  check("móvil: con la página corta, el contenido no baja", shortRows[2] && Math.abs(shortRows[0] - shortRows[1]) < 1, `cabecera ${shortRows[0]}, su fila ${shortRows[1]}, página corta ${shortRows[2]}`);
  await mob.screenshot({ path: `${OUT}/studio-mobile.png` });
  await mob.goto(URL_ + "#/tooltip");
  await sleep(500);
  await mob.getByRole("button", { name: "Duplicate" }).first().tap();
  await sleep(800);
  check("tooltip: en táctil no aparece", (await mob.locator('.mochi-tooltip[data-state="open"]').count()) === 0);
  await mob.goto(URL_ + "#/select");
  await sleep(600);
  const nativeSel = mob.locator(".mochi-select").first();
  check("selector: en táctil manda el selector nativo", (await nativeSel.getAttribute("data-native")) !== null && (await nativeSel.locator(".mochi-select__trigger").getAttribute("aria-hidden")) === "true");
  await nativeSel.locator("select").selectOption("s");
  await sleep(600);
  check("selector: lo elegido en el nativo se ve en el campo", /Small/.test((await nativeSel.locator(".mochi-select__value").textContent()) ?? ""));
  await mob.goto(URL_ + "#/menu");
  await sleep(600);
  await mob.getByRole("button", { name: "Project actions" }).first().tap();
  await sleep(700);
  const home = await box(mob.locator(".nav__brand"));
  await mob.touchscreen.tap(home.x + home.width / 2, home.y + home.height / 2);
  await sleep(700);
  check("menú táctil: tocar fuera lo cierra sin pulsar lo de debajo", (await mob.locator(".mochi-menu-root").count()) === 0 && (await mob.evaluate(() => location.hash)) === "#/menu");
  // colores en móvil: el texto de cada muestra no se sale de ella (se sacaba la página en WebKit)
  await mob.goto(URL_ + "#/colors");
  await sleep(700);
  const swOut = await mob.evaluate(() => [...document.querySelectorAll(".swatch")].filter(sw => { const r = sw.getBoundingClientRect().right; return [...sw.children].some(c => c.getBoundingClientRect().right > r + 0.5); }).length);
  check("colores en móvil: el texto de las muestras no se sale", swOut === 0, `${swOut} muestras con texto fuera`);
  // en táctil, el efecto de pasar el ratón no se queda pegado tras el toque
  await mob.goto(URL_ + "#/accordion");
  await sleep(600);
  const accTrig = mob.locator(".mochi-accordion__trigger").first();
  await accTrig.tap();
  await sleep(900);
  check("táctil: la cabecera del acordeón no se queda resaltada tras tocarla", (await accTrig.evaluate(e => getComputedStyle(e).backgroundColor)) === "rgba(0, 0, 0, 0)");
  // la paleta en táctil: sin teclas que no hay y sin mayúsculas ni correcciones al buscar
  await mob.goto(URL_ + "#/palette");
  await sleep(600);
  await mob.getByRole("button", { name: "Open command palette" }).tap();
  await sleep(700);
  const cmdkTouch = await mob.evaluate(() => {
    const vis = sel => [...document.querySelectorAll(sel)].some(e => e.getClientRects().length > 0);
    const i = document.querySelector(".mochi-cmdk input");
    return { esc: vis(".mochi-cmdk__esc"), sc: vis(".mochi-cmdk__sc"), cap: i.getAttribute("autocapitalize"), cor: i.getAttribute("autocorrect") };
  });
  check("paleta en táctil: sin teclas a la vista y sin mayúsculas ni correcciones", !cmdkTouch.esc && !cmdkTouch.sc && cmdkTouch.cap === "off" && cmdkTouch.cor === "off", JSON.stringify(cmdkTouch));
  await mob.context().close();

  // --- modo desarrollo
  const dev = await open();
  // ancho de «Get started» en cada fotograma desde que carga: no debe crecer desde 0
  await dev.addInitScript(() => {
    const w = (window.__widths = []);
    const t0 = performance.now();
    const tick = () => {
      const el = [...document.querySelectorAll("button.mochi-morph")].find(e => e.textContent?.includes("Get started"));
      if (el) w.push(el.getBoundingClientRect().width);
      if (performance.now() - t0 < 1500) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await dev.goto(DEV_URL);
  await dev.evaluate(() => document.fonts.ready);
  await sleep(600);
  const dseg = dev.locator('[data-demo="segmented"] [role="tablist"]');
  const dRest = await box(dseg.getByRole("tab", { name: "Day" }));
  await dseg.getByRole("tab", { name: "Month" }).click();
  await sleep(90);
  const dMid = await box(dseg.locator(".mochi-seg__indicator"));
  check("desarrollo: el indicador de pestañas también se estira", dMid.width > dRest.width * 1.15, `ancho ${dMid.width.toFixed(1)} vs ${dRest.width.toFixed(1)}`);
  const widths = await dev.evaluate(() => window.__widths);
  await dev.goto(DEV_URL + "#/accordion");
  await sleep(500);
  const dret = dev.getByRole("button", { name: "Can I return an item?" }).first();
  const dRegion = dev.locator(`[id="${await dret.getAttribute("aria-controls")}"]`);
  await dret.click();
  await sleep(90);
  const dMidH = await dRegion.evaluate(e => e.getBoundingClientRect().height);
  await sleep(900);
  const dEndH = await dRegion.evaluate(e => e.getBoundingClientRect().height);
  check("desarrollo: el acordeón también se despliega con muelle", dMidH > 4 && dMidH < dEndH - 4, `${dMidH.toFixed(0)} de ${dEndH.toFixed(0)}`);
  await dev.goto(DEV_URL + "#/tabs");
  await sleep(500);
  await dev.getByRole("tab", { name: "Activity" }).first().click();
  await sleep(70);
  const dLayers = await dev.locator(".tabs-card .mochi-swap__layer").count();
  check("desarrollo: las pestañas también cambian de panel animando", dLayers === 2, `${dLayers} capas`);
  check("desarrollo: los botones salen con su tamaño, sin crecer desde 0", widths.length > 0 && Math.min(...widths) > 100, `mínimo ${Math.min(...widths).toFixed(0)} px`);
  await dev.goto(DEV_URL + "#/checkbox");
  await sleep(500);
  const dBox = dev.getByRole("checkbox", { name: "Videos" });
  await dBox.click();
  await sleep(50);
  const dScale = await scaleOf(dBox.locator(".mochi-choice__fill"));
  check("desarrollo: la casilla también crece desde el centro", dScale > 0.05 && dScale < 0.95, `escala ${dScale.toFixed(2)}`);
  await dev.goto(DEV_URL + "#/progress");
  await sleep(500);
  const dInd = await sampleFrames(dev, () => document.querySelector('[data-demo="progress-estados"] .mochi-progress__bar').getBoundingClientRect().left, 900);
  const dMoves = dInd.slice(1).map((x, i) => x - dInd[i]);
  check("desarrollo: lo indeterminado también avanza sin parar", dMoves.length > 20 && dMoves.filter(d => d > 0).length >= dMoves.length - 2, `${dMoves.filter(d => d <= 0).length} fotogramas sin avanzar`);
  await dev.goto(DEV_URL + "#/reorder");
  await sleep(500);
  const dRow = dev.locator(".mochi-reorder__item", { hasText: "Afterglow" });
  const dRow0 = await box(dRow);
  await dev.getByRole("button", { name: "Sort A–Z" }).click();
  await sleep(90);
  const dRowMid = await box(dRow);
  await sleep(900);
  const dRowEnd = await box(dRow);
  check("desarrollo: la lista también anima el cambio de orden", Math.abs(dRowMid.y - dRow0.y) > 4 && Math.abs(dRowMid.y - dRowEnd.y) > 4, `${dRow0.y.toFixed(0)} → ${dRowMid.y.toFixed(0)} → ${dRowEnd.y.toFixed(0)}`);
  await dev.goto(DEV_URL + "#/popover");
  await sleep(500);
  const dFb = await box(dev.getByRole("button", { name: "Filters" }));
  await dev.getByRole("button", { name: "Filters" }).click();
  await sleep(70);
  const dPop = await box(dev.getByRole("dialog", { name: "Show" }));
  check("desarrollo: el panel flotante también crece desde el botón", dPop.width > dFb.width + 2 && dPop.width < 300, `${dFb.width.toFixed(0)} → ${dPop.width.toFixed(0)}`);
  await dev.keyboard.press("Escape");
  await sleep(600);
  await dev.goto(DEV_URL + "#/demo/p/night-drive");
  await sleep(600);
  await dev.getByRole("tab", { name: "Tracks" }).click();
  await sleep(700);
  await dev.getByRole("button", { name: "Play Paper Moons" }).click();
  await sleep(600);
  await dev.getByRole("button", { name: "Reorder Paper Moons" }).focus();
  await dev.keyboard.press("Space");
  await dev.keyboard.press("ArrowUp");
  await dev.keyboard.press("Space");
  await sleep(800);
  check("desarrollo: la app funciona (reproduce y reordena)", (await dev.locator(".studio-track__title").allTextContents())[1] === "Paper Moons" && (await dev.locator(".studio-dock .mochi-player-host").count()) === 1);
  await dev.goto(DEV_URL + "#/skeleton");
  await dev.waitForFunction(() => !document.querySelector('[data-demo="skeleton-cambio a contenido"] .mochi-skeleton-swap').hasAttribute("aria-busy"), null, { timeout: 4000 });
  const dSk = await dev.locator('[data-demo="skeleton-cambio a contenido"] .mochi-skeleton-swap .mochi-swap__layer').count();
  await sleep(900);
  check("desarrollo: el esqueleto también se funde en el contenido", dSk === 2 && (await dev.getByText("Ada Lovelace").first().isVisible()), `${dSk} capas`);
  await dev.context().close();

  // --- quinta revisión (2026-11-17): cada comprobación es un fallo con caso que se arregló
  {
    const q = await open();
    const go5 = async (p, hash, wait = 500) => {
      await p.goto(URL_ + hash);
      await sleep(wait);
    };
    // rectángulo y opacidad de una capa en cada fotograma hasta que desaparece
    const closing = (p, sel, ms = 1200) =>
      p.evaluate(([sel, ms]) => new Promise(done => {
        const out = [], t0 = performance.now();
        const tick = () => {
          const e = document.querySelector(sel);
          if (e) {
            const b = e.getBoundingClientRect();
            out.push([Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height), +getComputedStyle(e).opacity]);
          }
          if (e && performance.now() - t0 < ms) requestAnimationFrame(tick);
          else done(out);
        };
        requestAnimationFrame(tick);
      }), [sel, ms]);
    // se desvaneció donde estaba: acaba casi transparente y sin haber viajado
    const inPlace = fr => {
      const a = fr[0], z = fr[fr.length - 1];
      return !!a && !!z && Math.abs(z[0] - a[0]) < 24 && Math.abs(z[1] - a[1]) < 24 && Math.abs(z[2] - a[2]) < 40 && z[4] < 0.25;
    };
    const ends = fr => JSON.stringify([fr[0], fr[fr.length - 1]]);
    const focusLost = p => p.evaluate(() => !document.activeElement || document.activeElement === document.body);
    const logOf = p => p.evaluate(() => window.__log ?? []);

    // el botón que abrió la capa desaparece con ella abierta
    for (const [name, hash, find, sel] of [
      ["ventana", "#/dialog", p => p.getByRole("button", { name: "Delete project" }).first(), ".mochi-dialog"],
      ["menú", "#/menu", p => p.getByRole("button", { name: "Project actions" }).first(), ".mochi-menu"],
      ["panel flotante", "#/popover", p => p.getByRole("button", { name: /Filters/ }).first(), ".mochi-popover"],
      ["selector", "#/select", p => p.locator('[role="combobox"]').first(), ".mochi-menu"],
    ]) {
      await go5(q, hash);
      const t = find(q);
      await focusClick(t);
      await sleep(900);
      const frames = closing(q, sel);
      await t.evaluate(e => (e.style.display = "none"));
      await q.keyboard.press("Escape");
      const fr = await frames;
      await sleep(400);
      check(`${name}: si su botón ya no está al cerrar, se desvanece en su sitio`, inPlace(fr) && (await q.locator(sel).count()) === 0, ends(fr));
      check(`${name}: si su botón ya no está al cerrar, el foco pasa a otro control`, !(await focusLost(q)));
    }
    await go5(q, "#/_cases/lost-origin");
    await focusClick(q.locator("#del-b"));
    await sleep(900);
    const lostFrames = closing(q, ".mochi-dialog");
    await q.locator("#confirm").click();
    const lfr = await lostFrames;
    await sleep(400);
    check("ventana: si su botón se quita en el mismo cambio que la cierra, se desvanece en su sitio y el foco pasa al siguiente", inPlace(lfr) && (await q.evaluate(() => document.activeElement?.id)) === "del-c", `${ends(lfr)} foco ${await q.evaluate(() => document.activeElement?.id)}`);

    // Studio: borrar un proyecto desde su fila y desde sus ajustes
    const st = await open();
    await go5(st, "#/demo", 1800);
    await focusClick(st.locator(".studio-projects li").first().getByRole("button").last());
    await sleep(700);
    await st.getByRole("menuitem", { name: "Delete" }).click();
    await sleep(900);
    const rowFrames = closing(st, ".mochi-dialog", 3000);
    await st.locator(".mochi-dialog").getByRole("button", { name: "Delete" }).click();
    const rfr = await rowFrames;
    await sleep(500);
    check("Studio: al borrar un proyecto desde su fila, la ventana se desvanece en su sitio y el foco queda en la lista", inPlace(rfr) && (await st.evaluate(() => !!document.activeElement?.closest(".studio-projects"))), ends(rfr));
    // el aviso se fue con el puntero encima (se pulsó «Undo»): los siguientes se siguen yendo
    await st.locator(".mochi-toast__action").click();
    await sleep(1500);
    const toastGone = (await st.locator(".mochi-toast").count()) === 0;
    await focusClick(st.locator(".studio-projects li").nth(1).getByRole("button").last());
    await sleep(700);
    await st.getByRole("menuitem", { name: "Duplicate" }).click();
    await sleep(800);
    const dupShown = (await st.locator(".mochi-toast").count()) === 1;
    await sleep(4200);
    check("aviso: tras pulsar su acción, los avisos siguientes se van a su tiempo", toastGone && dupShown && (await st.locator(".mochi-toast").count()) === 0, `tras Undo sin aviso ${toastGone}, duplicado visible ${dupShown}, a los 5 s quedan ${await st.locator(".mochi-toast").count()}`);
    // la paleta devuelve el foco antes de ejecutar: la ventana que abre la orden vuelve a él
    const rowBtn = st.locator(".studio-projects li").first().getByRole("button").last();
    const rowName = await rowBtn.getAttribute("aria-label");
    await rowBtn.focus();
    await st.keyboard.press(CHROMIUM ? "Meta+k" : "Meta+k");
    await sleep(600);
    await st.keyboard.type("New project");
    await sleep(300);
    await st.keyboard.press("Enter");
    await sleep(1000);
    const newOpen = (await st.locator('.mochi-dialog-root[data-state="open"]').count()) === 1;
    await st.keyboard.press("Escape");
    await sleep(900);
    check("paleta: la ventana que abre una orden, al cerrarse, devuelve el foco a donde estaba", newOpen && (await st.evaluate(() => document.activeElement?.getAttribute("aria-label"))) === rowName, `ventana ${newOpen}, foco «${await st.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.tagName)}»`);
    // arrastrar sobre el fondo de una lista abierta desde el panel lateral no mueve el panel
    await st.locator(".studio-projects li a").first().click();
    await sleep(1500);
    await st.getByRole("button", { name: "Edit details" }).click();
    await sleep(900);
    const dx0 = (await box(st.locator(".mochi-drawer"))).x;
    await st.locator(".mochi-drawer").getByRole("combobox").first().click();
    await sleep(700);
    await st.mouse.move(300, 400);
    await st.mouse.down();
    for (let i = 1; i <= 12; i++) {
      await st.mouse.move(300 + i * 20, 400);
      await sleep(16);
    }
    const dxMid = (await box(st.locator(".mochi-drawer"))).x;
    await st.mouse.up();
    await sleep(800);
    check("panel lateral: arrastrar sobre el fondo de una lista suya no lo mueve ni lo cierra", Math.abs(dxMid - dx0) < 2 && (await st.locator('.mochi-drawer-root[data-state="open"]').count()) === 1, `x ${dx0} → ${dxMid}`);
    await st.keyboard.press("Escape");
    await sleep(900);
    // borrar desde los ajustes: la página cambia; la ventana se cierra con su animación
    await st.getByRole("tab", { name: "Settings" }).click();
    await sleep(700);
    await st.getByRole("button", { name: "Delete project" }).first().click();
    await sleep(800);
    await focusClick(st.locator(".studio-accordion").getByRole("button", { name: "Delete project" }).last());
    await sleep(900);
    const pageFrames = closing(st, ".mochi-dialog", 3000);
    await st.locator(".mochi-dialog").getByRole("button", { name: "Delete" }).click();
    const pfr = await pageFrames;
    await sleep(700);
    check("Studio: al borrar desde los ajustes del proyecto, la ventana se cierra con un fundido y el foco queda en la página de proyectos", pfr.some(f => f[4] > 0.05 && f[4] < 0.95) && (await st.evaluate(() => location.hash)) === "#/demo" && !(await focusLost(st)), `${ends(pfr)} foco perdido ${await focusLost(st)}`);
    await st.close();

    // reabrir mientras se cierra: el foco entra
    await go5(q, "#/_cases/two-openers", 600);
    await focusClick(q.locator("#btn-a"));
    await sleep(800);
    await q.locator(".mochi-dialog").getByRole("button", { name: "Close" }).click();
    await sleep(150);
    await focusClick(q.locator("#btn-b"));
    await sleep(900);
    check("ventana: reabierta mientras se cerraba, el foco entra en ella", await q.evaluate(() => !!document.activeElement?.closest(".mochi-dialog")), await focusedName(q));
    await q.keyboard.press("Escape");
    await sleep(900);

    // Tab a secas: en Safari se salta lo que no es un campo y el foco se escapaba de la capa
    const plainTab = async (opener, root) => {
      await focusClick(opener);
      await sleep(900);
      const kept = [];
      for (let i = 0; i < 4; i++) {
        await q.keyboard.press("Tab");
        await sleep(80);
        kept.push(await q.evaluate(sel => !!document.activeElement?.closest(sel), root));
      }
      await q.keyboard.press("Escape");
      await sleep(900);
      return kept;
    };
    await go5(q, "#/dialog");
    const tabDialog = await plainTab(q.getByRole("button", { name: "Rename" }).first(), ".mochi-dialog");
    const tabAlert = await plainTab(q.getByRole("button", { name: "Delete project" }).first(), ".mochi-dialog");
    check("ventana: con Tab a secas el foco no sale de ella", tabDialog.every(Boolean) && tabAlert.every(Boolean), `${tabDialog} | ${tabAlert}`);
    await go5(q, "#/drawer");
    const tabDrawer = await plainTab(q.getByRole("button", { name: "Edit details" }).first(), ".mochi-drawer");
    check("panel lateral: con Tab a secas el foco no sale de él", tabDrawer.every(Boolean), `${tabDrawer}`);
    await go5(q, "#/popover");
    await focusClick(q.getByRole("button", { name: /Filters/ }).first());
    await sleep(900);
    const popTab = [];
    for (let i = 0; i < 2; i++) {
      await q.keyboard.press("Tab");
      await sleep(80);
      popTab.push(await q.evaluate(() => !!document.activeElement?.closest(".mochi-popover") || document.querySelectorAll('.mochi-popover-root[data-state="open"]').length === 0));
    }
    check("panel flotante: con Tab a secas el foco no queda fuera con el panel abierto", popTab.every(Boolean), `${popTab}`);
    await q.keyboard.press("Escape");
    await sleep(800);

    // capas dentro de capas
    await go5(q, "#/_cases/layers");
    await q.locator("#pop-trigger").click();
    await sleep(700);
    await q.locator("#pop-open-dialog").click();
    await sleep(900);
    const cb = await box(q.locator("#layer-confirm"));
    const onTop = await q.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest(".mochi-dialog"), [cb.x + cb.width / 2, cb.y + cb.height / 2]);
    await q.mouse.click(cb.x + cb.width / 2, cb.y + cb.height / 2);
    await sleep(900);
    check("capas: una ventana abierta desde un panel flotante queda encima y su botón se puede pulsar", onTop && (await logOf(q)).includes("confirm"), `encima ${onTop}, registro ${await logOf(q)}`);
    await q.keyboard.press("Escape");
    await sleep(800);
    await focusClick(q.locator("#dm-open"));
    await sleep(900);
    await q.locator("#dm-menu").focus();
    await q.keyboard.press("Enter");
    await sleep(700);
    const menuUp = (await q.getByRole("menu").count()) === 1;
    const menuOverDialog = await q.evaluate(() => {
      const m = document.querySelector(".mochi-menu")?.getBoundingClientRect();
      return !!m && !!document.elementFromPoint(m.x + m.width / 2, m.y + 24)?.closest(".mochi-menu");
    });
    await q.keyboard.press(TAB);
    await sleep(300);
    check("capas: un menú abierto dentro de una ventana queda encima de ella", menuUp && menuOverDialog);
    check("capas: Tab con ese menú abierto no saca el foco de la ventana", await q.evaluate(() => !!document.activeElement?.closest(".mochi-dialog")), await focusedName(q));
    await q.keyboard.press("Escape");
    await sleep(900);
    await q.locator("#zone-open").click();
    await sleep(900);
    await q.locator("#zone-field").click({ button: "right" });
    await sleep(500);
    check("menú contextual: el clic derecho en una ventana abierta desde su zona no abre el menú de la zona", (await q.getByRole("menu").count()) === 0);
    await q.keyboard.press("Escape");
    await sleep(900);
    // clic fuera de un menú: el foco vuelve a su botón
    await go5(q, "#/menu");
    await focusClick(q.getByRole("button", { name: "Project actions" }).first());
    await sleep(700);
    await q.mouse.click(8, 300);
    await sleep(800);
    check("menú: un clic fuera lo cierra y el foco vuelve a su botón", (await q.getByRole("menu").count()) === 0 && (await focusedName(q)) === "Project actions", await focusedName(q));
    // con la ventana cambiando de tamaño, el panel sigue a su botón y no vuelve a montarse
    await go5(q, "#/popover");
    const filters = q.getByRole("button", { name: /Filters/ }).first();
    await filters.click();
    await sleep(900);
    await q.evaluate(() => (document.querySelector(".mochi-popover").dataset.mark = "1"));
    await q.setViewportSize({ width: 900, height: 1500 });
    await sleep(900);
    const follow = [(await box(filters)).x, (await box(q.locator(".mochi-popover"))).x];
    await q.setViewportSize({ width: 600, height: 1500 });
    await sleep(900);
    const samePanel = await q.evaluate(() => document.querySelector(".mochi-popover")?.dataset.mark === "1");
    check("panel flotante: al cambiar el ancho de la ventana sigue a su botón", Math.abs(follow[0] - follow[1]) < 3, `botón ${follow[0]}, panel ${follow[1]}`);
    check("panel flotante: al cruzar los 640 px con él abierto no vuelve a montar su contenido", samePanel);
    await q.setViewportSize({ width: 1280, height: 1500 });
    await q.keyboard.press("Escape");
    await sleep(900);

    // avisos: la acción con el teclado devuelve el foco
    await go5(q, "#/toast");
    const showToast = q.getByRole("button", { name: "Show toast" });
    await focusClick(showToast);
    await sleep(800);
    await q.locator(".mochi-toast__action").focus();
    await q.keyboard.press("Enter");
    await sleep(700);
    check("aviso: pulsar su acción con el teclado devuelve el foco a donde estaba", (await focusedName(q)) === "Show toast", await focusedName(q));
    await sleep(3600);

    // formularios
    await go5(q, "#/_cases/forms-reset");
    const formData = () => q.evaluate(() => [...new FormData(document.getElementById("ff")).entries()].map(e => e.join("=")).join("&"));
    const fd0 = await formData();
    await q.locator("#fs").click();
    await q.locator("#fsel").focus();
    await q.keyboard.press("ArrowDown");
    await sleep(600);
    await q.keyboard.press("ArrowDown");
    await q.keyboard.press("Enter");
    await sleep(700);
    await q.locator("#ftf").fill("abcXYZ");
    const fd1 = await formData();
    await q.locator("#freset").click();
    await sleep(700);
    const fd2 = await formData();
    const shownAfter = await q.evaluate(() => [document.getElementById("fs").getAttribute("aria-checked"), document.getElementById("fsel").textContent.includes("Spain"), document.getElementById("ftf").value].join("|"));
    check("formulario: un interruptor desactivado no viaja", fd0 === "country=es&email=abc", fd0);
    check("formulario: al reiniciarlo, interruptor, selector y campo vuelven a como empezaron y envían lo que enseñan", fd1 === "notify=on&country=fr&email=abcXYZ" && fd2 === "country=es&email=abc" && shownAfter === "false|true|abc", `${fd1} → ${fd2} (${shownAfter})`);

    // valores raros
    // (la línea de la gráfica tarda más de un segundo en dibujarse: se espera a que acabe)
    await go5(q, "#/_cases/odd-values", 2500);
    await q.evaluate(() => {
      window.__raf = 0;
      const orig = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = cb => (window.__raf++, orig(cb));
    });
    const rafIn = async ms => {
      const a = await q.evaluate(() => window.__raf);
      await sleep(ms);
      return (await q.evaluate(() => window.__raf)) - a;
    };
    const idleNaN = await rafIn(500);
    await q.locator("#to50").click();
    await sleep(1000);
    const nanSlider = q.getByRole("slider", { name: "NaN slider" });
    const fillRatio = (await box(nanSlider.locator(".mochi-slider__fill"))).width / (await box(nanSlider)).width;
    const cardText = await q.locator(".mochi-card__value > span").first().textContent();
    await q.locator("#toNaN").click();
    await sleep(600);
    await q.locator("#to50").click();
    await sleep(1000);
    const idleAfter = await rafIn(500);
    check("muelles: un valor que no es un número no deja la animación en marcha", idleNaN <= 2 && idleAfter <= 2, `fotogramas pedidos en 0,5 s: ${idleNaN} y ${idleAfter}`);
    check("slider y cifra: tras un valor que no es un número pintan el siguiente", Math.abs(fillRatio - 0.5) < 0.02 && cardText === "50", `relleno ${fillRatio.toFixed(3)}, cifra «${cardText}»`);
    const stepSlider = q.getByRole("slider", { name: "Step slider" });
    await stepSlider.focus();
    for (let i = 0; i < 3; i++) await q.keyboard.press("ArrowRight");
    check("slider: con paso decimal entrega 0,3 y no 0,30000000000000004", (await stepSlider.getAttribute("aria-valuenow")) === "0.3" && (await logOf(q)).includes("step:0.3"), `${await stepSlider.getAttribute("aria-valuenow")}`);
    await q.locator("#seg-before").focus();
    await q.keyboard.press(TAB);
    check("pestañas: con la primera desactivada, la elegida es la siguiente y Tab para en ella", (await q.evaluate(() => document.activeElement?.textContent)) === "Week" && (await q.evaluate(() => document.activeElement?.getAttribute("aria-selected"))) === "true", await q.evaluate(() => document.activeElement?.textContent));
    const disB = await box(q.locator("#dis-button"));
    await q.mouse.move(disB.x + disB.width / 2, disB.y + disB.height / 2);
    await q.mouse.down();
    await sleep(250);
    const disScale = await scaleOf(q.locator("#dis-button"));
    await q.mouse.up();
    const disS = await box(q.locator("#dis-switch"));
    const knob0 = (await box(q.locator("#dis-switch .mochi-switch__knob"))).width;
    await q.mouse.move(disS.x + disS.width / 2, disS.y + disS.height / 2);
    await q.mouse.down();
    await sleep(300);
    const knob1 = (await box(q.locator("#dis-switch .mochi-switch__knob"))).width;
    await q.mouse.up();
    check("botón e interruptor desactivados: no reaccionan a la pulsación", Math.abs(disScale - 1) < 0.001 && Math.abs(knob1 - knob0) < 0.5, `escala ${disScale}, bolita ${knob0} → ${knob1}`);
    const liveTimes = await q.locator(".mochi-player__times").first().textContent();
    await q.getByRole("slider", { name: "Seek Live" }).focus();
    await q.keyboard.press("ArrowRight");
    await q.keyboard.press("End");
    check("reproductor: sin duración conocida no pinta NaN ni salta a ningún sitio", !/NaN|Infinity/.test(liveTimes) && !(await logOf(q)).some(l => l.startsWith("seek:")), `«${liveTimes}» ${await logOf(q)}`);
    await q.getByRole("slider", { name: "Off scrubber" }).click({ force: true });
    await q.keyboard.press("ArrowRight");
    check("barra del reproductor desactivada: no responde al teclado", !(await logOf(q)).some(l => l.startsWith("off-seek:")), `${await logOf(q)}`);
    const emptyChart = q.getByRole("group", { name: "Empty chart" });
    await emptyChart.focus();
    await sleep(500);
    check("gráfica sin datos: ni punto final ni tooltip vacío", (await emptyChart.locator(".mochi-chart__end").count()) === 0 && (await emptyChart.locator(".mochi-chart__tip").evaluate(e => getComputedStyle(e).visibility)) === "hidden");

    // campo de contraseña: el ojo no mueve el cursor
    await go5(q, "#/text-field");
    const pw = q.getByLabel("Password").first();
    await pw.click();
    await q.keyboard.type("secret");
    await q.getByRole("button", { name: "Show password" }).first().click();
    await sleep(300);
    await q.keyboard.type("X");
    check("campo de contraseña: tras pulsar el ojo se sigue escribiendo donde estaba el cursor", (await pw.inputValue()) === "secretX", await pw.inputValue());
    // botón con estados: activado con Enter, no se queda hundido al volver
    await go5(q, "#/button");
    const save = q.getByRole("button", { name: "Save" }).first();
    await save.focus();
    await q.keyboard.press("Enter");
    await sleep(4000);
    check("botón: activado con Enter, al terminar no se queda hundido", Math.abs((await scaleOf(save)) - 1) < 0.001 && (await save.getAttribute("data-status")) === "idle", `escala ${await scaleOf(save)}, estado ${await save.getAttribute("data-status")}`);
    // el HTML del servidor: el botón no se estira en una columna y las pestañas se leen
    const stretch = await q.evaluate(() => {
      const live = document.querySelector('[data-demo="button-estados"] .mochi-button');
      const c = live.cloneNode(true);
      c.removeAttribute("style");
      c.removeAttribute("data-measured");
      const col = document.createElement("div");
      col.style.cssText = "position:fixed;left:0;top:0;display:flex;flex-direction:column;width:400px";
      col.appendChild(c);
      document.body.appendChild(col);
      const w = c.getBoundingClientRect().width;
      col.remove();
      return [w, live.getBoundingClientRect().width];
    });
    check("botón: sin JavaScript no se estira en una columna", Math.abs(stretch[0] - stretch[1]) < 1.5, `${stretch[0]} frente a ${stretch[1]}`);
    await go5(q, "#/segmented");
    const segStatic = await q.evaluate(() => {
      const c = document.querySelector(".mochi-seg").cloneNode(true);
      for (const e of c.querySelectorAll("[style]")) e.removeAttribute("style");
      document.body.appendChild(c);
      const out = {
        hi: getComputedStyle(c.querySelector(".mochi-seg__hi")).clipPath,
        chosen: getComputedStyle(c.querySelector('.mochi-seg__tab[aria-selected="true"]')).backgroundColor,
        other: getComputedStyle(c.querySelector('.mochi-seg__tab[aria-selected="false"]')).backgroundColor,
      };
      c.remove();
      return out;
    });
    check("pestañas: en el HTML del servidor las etiquetas se leen y la elegida va marcada", segStatic.hi.includes("inset(50%)") && segStatic.chosen !== segStatic.other, JSON.stringify(segStatic));
    // la capa que sale de unas pestañas no se puede enfocar
    await go5(q, "#/tabs");
    await q.locator(".mochi-tabs").first().getByRole("tab").first().focus();
    await q.keyboard.press("ArrowRight");
    await q.keyboard.press(TAB);
    const intoLeaving = await q.evaluate(() => !!document.activeElement?.closest("[data-leaving]"));
    await sleep(800);
    check("pestañas: Tab justo al cambiar no deja el foco en el panel que sale", !intoLeaving && !(await focusLost(q)), `en el que sale ${intoLeaving}`);
    // el tooltip describe al elemento cuando dice algo distinto de su nombre
    await go5(q, "#/_cases/menu-tooltip");
    await q.locator("#mt2").hover();
    await sleep(900);
    const tipId5 = await q.getByRole("tooltip").getAttribute("id");
    check("tooltip: si dice algo distinto del nombre del elemento, lo describe", !!tipId5 && ((await q.locator("#mt2").getAttribute("aria-describedby")) ?? "").includes(tipId5));
    await q.mouse.move(5, 5);
    await sleep(500);
    // paleta
    await go5(q, "#/palette");
    await focusClick(q.getByRole("button", { name: "Open command palette" }).first());
    await sleep(700);
    await q.keyboard.type("zzz");
    await sleep(500);
    const status = q.locator('.mochi-cmdk [role="status"]');
    check("paleta: «sin resultados» se anuncia", (await status.count()) === 1 && ((await status.textContent()) ?? "").trim() === "No results");
    const icon = await box(q.locator(".mochi-cmdk__input svg").first());
    await q.mouse.click(icon.x + icon.width / 2, icon.y + icon.height / 2);
    await q.keyboard.press("Escape");
    await sleep(700);
    check("paleta: pulsar el panel fuera del campo no la deja sin teclado", (await q.locator(".mochi-cmdk-root").count()) === 0);
    // (carga nueva: si la paleta anterior se hubiera quedado abierta, taparía esta página)
    await go5(q, "?fresh=2#/_cases/palette-live", 800);
    await q.locator("#pal-open").click();
    await sleep(700);
    await q.evaluate(() => window.__bump());
    await sleep(400);
    const liveRow = q.locator(".mochi-cmdk__row:not([data-hi])").first();
    const liveLabel = await liveRow.locator(".mochi-cmdk__label").textContent();
    await liveRow.click();
    await sleep(600);
    check("paleta: si los comandos cambian con ella abierta, la fila pinta y ejecuta el de ahora", liveLabel === "Count is 1" && (await logOf(q)).includes("count:1"), `«${liveLabel}» ${await logOf(q)}`);
    // la lista se asienta aunque el asa pierda el puntero
    await go5(q, "#/_cases/reorder-remount");
    const grip = await box(q.locator(".mochi-reorder__handle").first());
    const gx = grip.x + grip.width / 2, gy = grip.y + grip.height / 2;
    await q.mouse.move(gx, gy);
    await q.mouse.down();
    for (let i = 1; i <= 24; i++) {
      await q.mouse.move(gx, gy + i * 15);
      await sleep(16);
    }
    await q.mouse.up();
    await sleep(900);
    check("lista: si el asa pierde el puntero al levantar la fila, al soltar se asienta", (await q.locator(".mochi-reorder").getAttribute("data-dragging")) === null && (await q.locator('.mochi-reorder__item[data-dragging]').count()) === 0);
    // quitar algo con el teclado no deja el foco en ningún sitio
    await go5(q, "#/motion");
    await q.getByRole("button", { name: "Remove Mix the second track" }).focus();
    await q.keyboard.press("Enter");
    await sleep(800);
    check("presencia: al quitar con el teclado lo que tiene el foco, pasa al control siguiente", (await q.evaluate(() => document.activeElement?.getAttribute("aria-label"))) === "Remove Send stems to Grace", await q.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.tagName));
    await q.close();

    // el mensaje de un campo que ya venía pintado no se recoge y vuelve a crecer al cargar
    const tf = await open();
    await tf.addInitScript(() => {
      const h = (window.__msg = []);
      const t0 = performance.now();
      const tick = () => {
        const el = document.querySelector(".mochi-field[data-invalid] .mochi-field__msg");
        if (el) h.push(el.getBoundingClientRect().height);
        if (performance.now() - t0 < 1500) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await tf.goto(URL_ + "?fresh=1#/text-field");
    await sleep(1700);
    const msgH = await tf.evaluate(() => window.__msg);
    check("campo: el mensaje que ya estaba al cargar no crece desde cero", msgH.length > 5 && Math.min(...msgH) > Math.max(...msgH) - 1, `alto de ${Math.min(...msgH)} a ${Math.max(...msgH)} en ${msgH.length} fotogramas`);
    await tf.close();

    // sitio de pruebas
    const narrow = await open({ viewport: { width: 320, height: 700 } });
    await go5(narrow, "#/colors");
    check("sitio: «Colores» no se sale por la derecha a 320 px y tiene título", await narrow.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1 && document.querySelectorAll("h1").length === 1), `ancho ${await narrow.evaluate(() => document.documentElement.scrollWidth)}`);
    await narrow.close();
    const phone = await open({ viewport: { width: 320, height: 700 } });
    await go5(phone, "#/demo/p/field-notes", 1800);
    const dotWithChip = await phone.evaluate(() => {
      const p = document.querySelector(".studio-head p"), chip = p.querySelector(".studio-status");
      const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
      let tn = null;
      for (let n = walker.nextNode(); n; n = walker.nextNode()) if (n.textContent.includes("·")) tn = n;
      const r = document.createRange();
      const i = tn.textContent.lastIndexOf("·");
      r.setStart(tn, i);
      r.setEnd(tn, i + 1);
      const a = r.getBoundingClientRect(), b = chip.getBoundingClientRect();
      return Math.abs((a.top + a.bottom) / 2 - (b.top + b.bottom) / 2) < 8;
    });
    check("Studio en una pantalla estrecha: el último «·» de la cabecera va en la misma línea que el estado", dotWithChip);
    await phone.close();
    const shortWin = await open({ viewport: { width: 1280, height: 720 } });
    // con Tab de verdad: el foco puesto por código no desplaza la columna en WebKit
    await shortWin.locator(".nav a:not(.nav__brand)").first().focus();
    const covered = [];
    let walked = 0;
    for (let i = 0; i < 40; i++) {
      await shortWin.keyboard.press(TAB);
      const at = await shortWin.evaluate(() => {
        const a = document.activeElement;
        if (!(a instanceof HTMLAnchorElement) || !a.closest(".nav")) return null;
        const b = a.getBoundingClientRect();
        return { name: a.textContent, seen: document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)?.closest("a") === a };
      });
      if (!at) break;
      walked++;
      if (!at.seen) covered.push(at.name);
    }
    check("sitio: al recorrer con Tab los enlaces de la columna lateral, ninguno queda tapado por el selector de tema", walked > 20 && covered.length === 0, `${walked} enlaces; tapados: ${covered.join(", ")}`);
    await shortWin.close();
    if (CHROMIUM) {
      const fc5 = await open({ forcedColors: "active" });
      await go5(fc5, "#/text-field");
      const errOutline = await fc5.locator(".mochi-field[data-invalid] .mochi-field__box").first().evaluate(e => `${getComputedStyle(e).outlineStyle} ${getComputedStyle(e).outlineWidth}`);
      const current = await fc5.locator('.nav a[aria-current="page"]').evaluate(e => getComputedStyle(e).forcedColorAdjust);
      check("alto contraste: un campo con error lleva contorno y la página actual del sitio se distingue", errOutline === "solid 2px" && current === "none", `${errOutline}, ${current}`);
      await fc5.close();
    }
    // paleta en táctil: tocar el fondo la cierra y el toque no llega a lo de debajo
    const touch = await open({ viewport: { width: 390, height: 844 }, hasTouch: true });
    await go5(touch, "#/demo", 1800);
    await touch.locator(".studio-bar").getByRole("button").first().tap();
    await sleep(800);
    const palOpen = (await touch.locator('.mochi-cmdk-root[data-state="open"]').count()) === 1;
    const card = await box(touch.locator(".studio-projects li a").nth(2));
    await touch.touchscreen.tap(card.x + card.width / 2, card.y + card.height / 2);
    await sleep(900);
    check("paleta en táctil: tocar el fondo la cierra sin pulsar lo de debajo", palOpen && (await touch.locator(".mochi-cmdk-root").count()) === 0 && (await touch.evaluate(() => location.hash)) === "#/demo", `abierta ${palOpen}, después ${await touch.evaluate(() => location.hash)}`);
    await touch.close();
    // «reducir movimiento»: el slider no rebota contra el límite
    const calm = await open({ reducedMotion: "reduce" });
    await go5(calm, "#/slider");
    const vol = calm.getByRole("slider", { name: "Volume" });
    await vol.focus();
    await calm.keyboard.press("End");
    await sleep(300);
    const bump = sampleFrames(calm, () => document.querySelector('[role="slider"][aria-label="Volume"] .mochi-slider__shape').getBoundingClientRect().width, 400);
    await calm.keyboard.press("ArrowRight");
    const bw = (await bump).filter(x => x !== null);
    check("slider: con «reducir movimiento» no rebota contra el límite", Math.max(...bw) - Math.min(...bw) < 0.5, `ancho de ${Math.min(...bw)} a ${Math.max(...bw)}`);
    await calm.close();

    // modo desarrollo (React renderiza dos veces)
    const dv = await open({ viewport: { width: 700, height: 700 } });
    await dv.addInitScript(() => {
      const w = (window.__pw = []);
      const t0 = performance.now();
      const tick = () => {
        const el = document.querySelector(".mochi-player");
        // el ancho que escribe el muelle (el hueco lo recorta: la caja mediría siempre lo mismo)
        if (el && el.style.width) w.push(Math.round(parseFloat(el.style.width)));
        if (performance.now() - t0 < 1500) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await dv.goto(DEV_URL + "#/_cases/player-narrow");
    await sleep(1700);
    const widths = [...new Set(await dv.evaluate(() => window.__pw))];
    check("desarrollo: el reproductor en un hueco estrecho se coloca al cargar, no se anima", widths.length <= 2 && widths.includes(200), widths.join(","));
    await dv.goto(DEV_URL + "#/palette");
    await sleep(600);
    await focusClick(dv.getByRole("button", { name: "Open command palette" }).first());
    await sleep(700);
    await dv.keyboard.press("Escape");
    await sleep(700);
    check("desarrollo: al cerrar la paleta con Esc el foco vuelve a su botón", (await dv.evaluate(() => document.activeElement?.getAttribute("aria-label"))) === "Open command palette", await focusedName(dv));
    await dv.close();
  }

  // --- 0.4.0 (2026-12-01): botón a todo el ancho, campo de varias líneas, botones que se marcan,
  // etiqueta de estado y avatar (pedidos por phsport-app)
  {
    const v = await open();
    const go4 = async (p, hash, wait = 600) => {
      await p.goto(URL_ + hash);
      await sleep(wait);
    };

    // a todo el ancho
    await go4(v, "#/button");
    const fw = await v.evaluate(() => {
      const [a, b, save, link] = [...document.querySelectorAll(".full-demo .mochi-morph")];
      const w = e => e.getBoundingClientRect().width;
      return {
        a: w(a), b: w(b), save: w(save), link: w(link),
        row: w(document.querySelector(".full-demo__row")),
        form: w(document.querySelector(".full-demo")),
        tag: link.tagName,
        inline: [a, b, save, link].map(e => e.style.width).join("|"),
      };
    });
    check("a todo el ancho: dos botones se reparten la fila a partes iguales", Math.abs(fw.a - fw.b) < 1 && Math.abs(fw.a + fw.b + 10 - fw.row) < 1.5, JSON.stringify(fw));
    check("a todo el ancho: el botón y el enlace ocupan el ancho del formulario y, en reposo, el ancho lo pone el CSS", Math.abs(fw.save - fw.form) < 1 && Math.abs(fw.link - fw.form) < 1 && fw.tag === "A" && fw.inline === "|||", JSON.stringify(fw));
    await v.locator(".full-demo > button.mochi-morph").scrollIntoViewIfNeeded();
    const saveFrames = sampleFrames(v, () => {
      const s = document.querySelector(".full-demo > button.mochi-morph").getBoundingClientRect();
      return [s.width, s.height, s.x + s.width / 2, document.querySelector(".full-demo > a.mochi-morph").getBoundingClientRect().y];
    }, 3400);
    await v.locator(".full-demo > button.mochi-morph").click();
    const sf = (await saveFrames).filter(Boolean);
    // el círculo: los fotogramas en que ancho y alto coinciden (el muelle pasa un pelo de largo al llegar)
    const round = sf.filter(f => Math.abs(f[0] - f[1]) < 1);
    const below = new Set(sf.map(f => Math.round(f[3])));
    check("a todo el ancho: al cargar encoge a círculo en el centro de su hueco y después vuelve a ocupar el ancho", round.length > 10 && round.every(f => Math.abs(f[2] - sf[0][2]) < 1) && Math.abs(sf.at(-1)[0] - fw.form) < 1, `${round.length} fotogramas en círculo, centros ${[...new Set(round.map(f => Math.round(f[2])))]} (antes ${Math.round(sf[0][2])}), final ${Math.round(sf.at(-1)[0])}`);
    check("a todo el ancho: mientras carga, lo de debajo no se mueve", below.size === 1, [...below].join(","));
    await go4(v, "#/_cases/full-narrow");
    const rowFrames = sampleFrames(v, () => {
      const a = document.getElementById("fn-a").getBoundingClientRect(), b = document.getElementById("fn-b").getBoundingClientRect();
      return [a.x, a.width, b.width, b.height];
    }, 1000);
    await v.locator("#fn-b").click();
    const rf = (await rowFrames).filter(Boolean);
    const neighbour = new Set(rf.map(f => `${Math.round(f[0])}/${Math.round(f[1])}`));
    check("a todo el ancho: en una fila, el que carga queda en círculo y su vecino no se mueve", neighbour.size === 1 && rf.slice(-10).every(f => Math.abs(f[2] - f[3]) < 1.5), `vecino ${[...neighbour].join(" ")}; final ${rf.at(-1).map(Math.round)}`);
    // si el contenedor cambia mientras carga, el hueco reservado lo sigue
    await v.evaluate(() => (document.getElementById("fn").style.width = "500px"));
    await sleep(300);
    const slot = await v.evaluate(() => {
      const a = document.getElementById("fn-a").getBoundingClientRect().width;
      const b = document.getElementById("fn-b");
      return [a, b.getBoundingClientRect().width + 2 * parseFloat(b.style.marginLeft || "0")];
    });
    check("a todo el ancho: si el contenedor cambia mientras carga, los dos huecos lo siguen", Math.abs(slot[0] - 245) < 1.5 && Math.abs(slot[1] - 245) < 1.5, slot.map(Math.round).join(" + "));
    await v.evaluate(() => (document.getElementById("fn").style.width = "360px"));
    await sleep(2600);
    const nextTo = await v.evaluate(() => {
      const a = document.getElementById("fn2-a"), b = document.getElementById("fn2-b");
      return [a.getBoundingClientRect().width, a.querySelector(".mochi-morph__content").getBoundingClientRect().width, b.getBoundingClientRect().width];
    });
    check("a todo el ancho: un botón normal a su lado mide su texto y el otro ocupa el resto", Math.abs(nextTo[0] - nextTo[1]) < 0.5 && Math.abs(nextTo[0] + nextTo[2] + 10 - 360) < 1, nextTo.map(Math.round).join(", "));
    const flexFrames = sampleFrames(v, () => {
      const a = document.getElementById("fn3-a").getBoundingClientRect(), b = document.getElementById("fn3-b").getBoundingClientRect();
      return [a.width, b.width, b.height];
    }, 1000);
    await v.locator("#fn3-b").click();
    const ff = (await flexFrames).filter(Boolean);
    check("a todo el ancho: estirado desde fuera con flex: 1, al cargar también encoge a círculo y el vecino no se mueve", new Set(ff.map(f => Math.round(f[0]))).size === 1 && ff.slice(-10).every(f => Math.abs(f[1] - f[2]) < 1.5), `vecino ${[...new Set(ff.map(f => Math.round(f[0])))]}; final ${ff.at(-1).map(Math.round)}`);
    await sleep(2600);
    await v.evaluate(() => (document.getElementById("fn").style.width = "250px"));
    await sleep(150);
    const tight = await v.evaluate(() => {
      const a = document.getElementById("fn-a");
      return [a.getBoundingClientRect().width, a.querySelector(".mochi-morph__content").getBoundingClientRect().width];
    });
    check("a todo el ancho: si el texto no cabe en su mitad, el botón no lo recorta", tight[0] >= tight[1] - 0.5, tight.map(Math.round).join(" ≥ "));
    await v.evaluate(() => (document.getElementById("fn").style.width = "420px"));
    const follow = (await sampleFrames(v, () => { const b = document.getElementById("fn-b"); return `${Math.round(b.getBoundingClientRect().width)}:${b.style.width || "css"}`; }, 300)).filter(Boolean);
    check("a todo el ancho: si el contenedor cambia, lo sigue al momento (sin animar)", new Set(follow).size === 1 && follow[0].endsWith(":css"), [...new Set(follow)].join(" "));

    // campo de varias líneas
    await go4(v, "#/text-area");
    const note = v.getByRole("textbox", { name: "Note" }).first();
    const noteBox = () => note.evaluate(e => e.closest(".mochi-textarea__box").getBoundingClientRect().height);
    const th0 = await noteBox();
    await note.click();
    await note.pressSequentially("one\ntwo\nthree");
    await sleep(500);
    const th3 = await noteBox();
    const lifted = await note.evaluate(e => e.closest(".mochi-field").querySelector("label").style.transform);
    const grow = sampleFrames(v, () => {
      const bx = document.querySelector(".mochi-textarea__box");
      return [bx.getBoundingClientRect().height, Math.round(bx.querySelector("label").getBoundingClientRect().top - bx.getBoundingClientRect().top), bx.scrollTop];
    }, 600);
    await v.keyboard.press("Enter");
    await v.keyboard.type("four");
    const gr = (await grow).filter(Boolean);
    const gf = gr.map(f => f[0]);
    const th4 = gf.at(-1);
    check("campo de varias líneas: al crecer, la etiqueta y el anillo no se mueven (la caja no se desplaza)", gr.every(f => f[1] === gr[0][1] && f[2] === 0), [...new Set(gr.map(f => `${f[1]}/${f[2]}`))].join(" "));
    // lo que sale del servidor (sin lo que escribe el componente al hidratar) mide lo mismo: las
    // líneas separadas por saltos en todas partes; las que reparte el ancho, donde hay field-sizing
    const ssr = await v.evaluate(() => {
      const holder = document.createElement("div");
      holder.style.cssText = "position:fixed;left:0;top:0;width:380px";
      document.body.appendChild(holder);
      const out = [...document.querySelectorAll(".mochi-textarea")].slice(0, 2).map(f => {
        const c = f.cloneNode(true);
        const live = f.querySelector("textarea"), ta = c.querySelector("textarea");
        c.querySelector(".mochi-textarea__box").removeAttribute("style");
        ta.style.height = "";
        ta.style.overflowY = "";
        ta.value = live.value;
        holder.style.width = `${f.getBoundingClientRect().width}px`;
        holder.appendChild(c);
        const r = [Math.round(c.querySelector(".mochi-textarea__box").getBoundingClientRect().height), Math.round(f.querySelector(".mochi-textarea__box").getBoundingClientRect().height)];
        c.remove();
        return r;
      });
      holder.remove();
      return { out, fieldSizing: CSS.supports("field-sizing", "content") };
    });
    check("campo de varias líneas: sin JavaScript mide lo mismo (no salta al hidratar)", ssr.out[0][0] === ssr.out[0][1] && (!ssr.fieldSizing || ssr.out[1][0] === ssr.out[1][1]), JSON.stringify(ssr));
    check("campo de varias líneas: vacío ocupa sus 3 líneas, con 3 no crece y la etiqueta sube al enfocarlo", Math.abs(th0 - 103) < 1 && Math.abs(th3 - th0) < 0.5 && lifted.includes("scale(0.75"), `${th0} → ${th3}; ${lifted}`);
    check("campo de varias líneas: una línea más hace crecer la caja con un muelle", Math.abs(th4 - th0 - 22) < 1 && gf.some(x => x > th0 + 2 && x < th4 - 2), `${th0} → ${th4}; ${gf.map(Math.round).join(",")}`);
    const longNote = await v.getByRole("textbox", { name: "Long note" }).evaluate(e => [e.closest(".mochi-textarea__box").getBoundingClientRect().height, e.scrollHeight > e.clientHeight + 5, getComputedStyle(e).overflowY]);
    check("campo de varias líneas: en su máximo de líneas deja de crecer y se desplaza por dentro", Math.abs(longNote[0] - 125) < 1 && longNote[1] && longNote[2] === "auto", JSON.stringify(longNote));
    await note.fill("x");
    await sleep(600);
    check("campo de varias líneas: al borrar vuelve a su alto mínimo", Math.abs((await noteBox()) - th0) < 0.5, String(await noteBox()));
    await v.getByRole("textbox", { name: "Long note" }).focus();
    const nb = await box(v.locator(".mochi-textarea__box").first());
    await v.mouse.click(nb.x + nb.width - 30, nb.y + 8);
    await sleep(100);
    check("campo de varias líneas: pulsar en el margen de arriba lleva al texto", await note.evaluate(e => document.activeElement === e));
    const reason = v.getByRole("textbox", { name: "Reason" });
    const reasonMsg = await reason.evaluate(e => document.getElementById(e.getAttribute("aria-describedby"))?.textContent);
    check("campo de varias líneas: con error queda marcado y su mensaje enlazado", (await reason.getAttribute("aria-invalid")) === "true" && reasonMsg === "Tell the designer what to change", reasonMsg);

    // botones que se marcan
    await go4(v, "#/toggle-group");
    const wrong = v.getByRole("button", { name: "Wrong data" });
    const tw0 = (await box(wrong)).width;
    await wrong.click();
    await sleep(700);
    const tw1 = (await box(wrong)).width;
    check("botones que se marcan: al pulsarlo queda marcado, se dibuja el check y se ensancha", (await wrong.getAttribute("aria-pressed")) === "true" && (await wrong.locator(".mochi-checkmark").count()) === 1 && tw1 > tw0 + 10, `${tw0} → ${tw1}`);
    await wrong.click();
    await sleep(700);
    check("botones que se marcan: al pulsarlo otra vez se desmarca y vuelve a su ancho", (await wrong.getAttribute("aria-pressed")) === "false" && Math.abs((await box(wrong)).width - tw0) < 0.5);
    const faces = v.getByRole("button", { name: "Faces" });
    await faces.focus();
    await v.keyboard.press("Space");
    await v.keyboard.press(TAB);
    const afterTab = await focusedName(v);
    await v.keyboard.press("Enter");
    await sleep(100);
    check("botones que se marcan: con el teclado, Espacio desmarca, Tab pasa al siguiente e Intro marca", (await faces.getAttribute("aria-pressed")) === "false" && afterTab === "Colours" && (await v.getByRole("button", { name: "Colours" }).getAttribute("aria-pressed")) === "true", afterTab);
    check("botones que se marcan: uno desactivado no se puede pulsar", await v.getByRole("button", { name: "Archived" }).isDisabled());
    check("botones que se marcan: el grupo se nombra con su título", (await v.getByRole("group", { name: "What needs changing?" }).count()) === 1);
    await v.getByRole("button", { name: "Signings" }).click();
    await v.getByRole("button", { name: "Send", exact: true }).click();
    await sleep(200);
    const sentOut = await v.getByTestId("toggle-form-out").textContent();
    await v.getByRole("button", { name: "Reset", exact: true }).click();
    await sleep(300);
    check("botones que se marcan: en un formulario viaja cada uno marcado y al reiniciar vuelven", sentOut === "Sent: match, signings" && (await v.getByRole("button", { name: "Signings" }).getAttribute("aria-pressed")) === "false" && (await v.getByRole("button", { name: "Match day" }).getAttribute("aria-pressed")) === "true", sentOut);
    await v.evaluate(() => (document.documentElement.dataset.theme = "dark"));
    await sleep(100);
    const darkBg = await v.evaluate(() => ["true", "false"].map(p => `${p}:${getComputedStyle(document.querySelector(`.mochi-toggle[aria-pressed="${p}"]`)).backgroundColor}`).join(" "));
    check("botones que se marcan: en oscuro, lo marcado va en claro (se distingue de lo que no)", darkBg === "true:rgb(244, 242, 238) false:rgb(27, 27, 26)", darkBg);
    await v.evaluate(() => (document.documentElement.dataset.theme = "light"));
    await go4(v, "#/_cases/new-forms");
    const nfd = () => v.evaluate(() => [...new FormData(document.getElementById("nf")).entries()].map(e => e.join("=")).join("&"));
    const n0 = await nfd();
    await v.locator("#nta").fill("second");
    await v.getByRole("button", { name: "Faces" }).click();
    await v.getByRole("button", { name: "Data" }).click();
    const n1 = await nfd();
    await v.locator("#nreset").click();
    await sleep(500);
    const n2 = await nfd();
    check("formulario: el campo de varias líneas y los botones que se marcan viajan (lo desactivado no) y al reiniciar vuelven", n0 === "note=first&reasons=a" && n1 === "note=second&reasons=b" && n2 === n0 && (await v.locator("#nta").inputValue()) === "first", `${n0} → ${n1} → ${n2}`);

    // etiqueta de estado
    await go4(v, "#/badge");
    const live = v.getByTestId("badge-live");
    const badgeFrames = sampleFrames(v, () => getComputedStyle(document.querySelector('[data-testid="badge-live"] .mochi-morph__reveal')).display, 700);
    await v.getByRole("button", { name: "Next state" }).click();
    const bfr = await badgeFrames;
    await sleep(300);
    check("etiqueta: al cambiar de estado cambia el texto y el tono nuevo crece desde el centro", (await live.textContent()) === "Changes" && (await live.getAttribute("data-tone")) === "danger" && bfr.includes("block") && (await box(live)).height === 24, bfr.join(","));

    // avatar
    await go4(v, "#/avatar");
    const avs = await v.evaluate(() => [...document.querySelectorAll(".mochi-avatar")].map(a => `${a.getAttribute("aria-label") ?? "-"}:${a.dataset.state}:${getComputedStyle(a.querySelector(".mochi-avatar__initials")).visibility}`));
    check("avatar: con foto se ve la foto; sin foto o si falla, las iniciales", ["Ada Lovelace:loaded:hidden", "Linus Torvalds:error:visible", "Margaret Hamilton:error:visible"].every(x => avs.includes(x)), avs.join(" "));
    const lateFrames = sampleFrames(v, () => { const a = document.querySelector('[data-testid="avatar-late"]'); const i = a.querySelector("img"); return `${a.dataset.state}:${i ? (+getComputedStyle(i).opacity).toFixed(2) : "-"}`; }, 1600);
    await v.getByRole("button", { name: "Load photo" }).click();
    const lf = (await lateFrames).filter(Boolean);
    const fading = lf.some(x => x.startsWith("loaded:") && +x.split(":")[1] > 0.05 && +x.split(":")[1] < 0.95);
    check("avatar: la foto que llega tarde sustituye a las iniciales, con un fundido si tuvo que esperar", lf.at(-1) === "loaded:1.00" && (!lf.some(x => x.startsWith("loading")) || fading), [...new Set(lf)].join(" "));
    const deco = await v.evaluate(() => [...document.querySelectorAll(".votes .mochi-avatar")].every(a => a.getAttribute("aria-hidden") === "true" && !a.hasAttribute("role")));
    check("avatar: con el nombre escrito al lado (alt vacío) es decorativo", deco);

    // la ventana de revisión: motivos, nota y dos botones a todo el ancho
    await go4(v, "#/text-area");
    await focusClick(v.getByRole("button", { name: "Request changes" }));
    await sleep(900);
    const dlg = v.getByRole("dialog");
    const acts = await dlg.locator(".full-demo__row .mochi-morph").evaluateAll(els => els.map(e => e.getBoundingClientRect().width));
    await dlg.getByRole("button", { name: "Send", exact: true }).click();
    await sleep(500);
    const warned = await dlg.getByText("Choose a reason or write a note").count();
    await dlg.getByRole("button", { name: "Faces" }).click();
    await dlg.getByRole("button", { name: "Send", exact: true }).click();
    await sleep(2000);
    check("ventana de revisión: los dos botones a todo el ancho se reparten la fila", acts.length === 2 && Math.abs(acts[0] - acts[1]) < 1 && acts[0] > 100, acts.join(","));
    check("ventana de revisión: sin motivo ni nota avisa; con un motivo envía y se cierra", warned >= 1 && (await v.getByRole("dialog").count()) === 0 && (await v.getByText("Changes requested").count()) >= 1, `aviso ${warned}`);
    await v.close();

    if (CHROMIUM) {
      const fc4 = await open({ forcedColors: "active" });
      await go4(fc4, "#/toggle-group");
      const fca = await fc4.evaluate(() => [...document.querySelectorAll('.mochi-toggle[aria-pressed="true"]')].map(e => getComputedStyle(e).forcedColorAdjust).join(","));
      check("alto contraste: los botones marcados van en los colores de resaltado del sistema", fca.length > 0 && fca.split(",").every(x => x === "none"), fca);
      await fc4.close();
    }

    // modo desarrollo: a todo el ancho no se anima al cargar
    const dv4 = await open();
    await dv4.addInitScript(() => {
      const w = (window.__fw = []);
      const t0 = performance.now();
      const tick = () => {
        const el = document.querySelector(".full-demo > button.mochi-morph");
        if (el) w.push(el.style.width || "css");
        if (performance.now() - t0 < 1200) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await dv4.goto(DEV_URL + "#/button");
    await sleep(1400);
    const fws = [...new Set(await dv4.evaluate(() => window.__fw))];
    check("desarrollo: un botón a todo el ancho no se anima al cargar", fws.length === 1 && fws[0] === "css", fws.join(","));
    await dv4.goto(DEV_URL + "#/text-area");
    await sleep(800);
    const devTa = await dv4.evaluate(() => document.querySelector(".mochi-textarea__box").getBoundingClientRect().height);
    check("desarrollo: el campo de varias líneas sale con su alto", Math.abs(devTa - 103) < 1, String(devTa));
    await dv4.close();
  }

  // --- 0.4.1 (2026-12-01): en el móvil, con la página más ancha que la pantalla, el navegador
  // agranda innerWidth e innerHeight y no avisa al volver (lo encontró phsport-app): la hoja sale
  // del ancho de la pantalla y el bloqueo de desplazamiento no compensa una barra que no hay
  if (CHROMIUM) {
    const mob = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await mob.goto(URL_ + "#/_cases/viewport-late");
    await sleep(700);
    const inflated = await mob.evaluate(() => innerWidth);
    await mob.locator("#vl-open").tap();
    await sleep(900);
    const sheetBox = await mob.evaluate(() => {
      const c = document.querySelector(".mochi-dialog__content").getBoundingClientRect();
      return { left: c.left, right: c.right, bottom: c.bottom, pad: document.documentElement.style.paddingRight };
    });
    check("hoja en el móvil: con innerWidth agrandado por la página, sale del ancho de la pantalla y no añade margen a la página", inflated > 390 && Math.abs(sheetBox.left - 8) < 1 && Math.abs(sheetBox.right - 382) < 1 && Math.abs(sheetBox.bottom - 836) < 1 && sheetBox.pad === "", `innerWidth ${inflated}, ${JSON.stringify(sheetBox)}`);
    await mob.close();
    // con una barra clásica de 15 px (como en Windows; sin --hide-scrollbars y con estilo propio,
    // Chromium no la hace flotante), con y sin `scrollbar-gutter: stable`: al bloquear, la página
    // no cambia de ancho (se compensa justo lo que se ensancha) y la ventana queda centrada
    const classic = await chromium.launch({ ignoreDefaultArgs: ["--hide-scrollbars"] });
    for (const gutter of [false, true]) {
      const cp = await classic.newPage({ viewport: { width: 1280, height: 800 } });
      cp.on("pageerror", e => errors.push(e.message));
      await cp.goto(URL_ + "#/dialog");
      await sleep(700);
      await cp.addStyleTag({ content: "::-webkit-scrollbar { width: 15px; height: 15px } ::-webkit-scrollbar-thumb { background: #888 }" + (gutter ? " html { scrollbar-gutter: stable }" : "") });
      await sleep(200);
      const siteW = () => cp.evaluate(() => document.querySelector(".site").getBoundingClientRect().width);
      const w0 = await siteW();
      await focusClick(cp.getByRole("button", { name: "Delete project" }).first());
      await sleep(900);
      const w1 = await siteW();
      const center = await cp.evaluate(() => { const r = document.querySelector(".mochi-dialog").getBoundingClientRect(); return r.left + r.width / 2; });
      check(`bloqueo con barra clásica${gutter ? " y scrollbar-gutter: stable" : ""}: la página no cambia de ancho y la ventana queda centrada`, w0 === 1265 && w1 === w0 && Math.abs(center - 640) < 1, `página ${w0} → ${w1}, centro ${center}`);
      await cp.close();
    }
    await classic.close();
  }

  // --- 0.5.0 (2026-12-01): navegación inferior y cabecera de la ventana (pedidos por phsport-app)
  {
    const w = await open();
    const go = async (p, hash, wait = 700) => {
      await p.goto(URL_ + hash);
      await sleep(wait);
    };
    await go(w, "#/bottom-nav");
    const nav = w.getByRole("navigation", { name: "Main", exact: true });
    const cellOf = name => nav.getByRole("link", { name }).evaluate(e => [e.offsetLeft, e.offsetLeft + e.offsetWidth]);
    const ind = () =>
      nav.evaluate(n => {
        const i = n.querySelector(".mochi-bottomnav__indicator");
        const x = new DOMMatrix(getComputedStyle(i).transform).m41;
        return [x, x + i.getBoundingClientRect().width, +getComputedStyle(i).opacity];
      });
    const feedCell = await cellOf(/^Feed/);
    const i0 = await ind();
    check("navegación inferior: la actual lleva aria-current y el indicador está sobre ella", (await nav.getByRole("link", { name: /^Feed/ }).getAttribute("aria-current")) === "page" && Math.abs(i0[0] - feedCell[0]) < 1 && Math.abs(i0[1] - feedCell[1]) < 1 && i0[2] === 1, JSON.stringify({ i0, feedCell }));
    check("navegación inferior: el contador se lee una vez, con su texto", (await nav.getByRole("link", { name: /^Feed\s*, 3 to review$/ }).count()) === 1);
    const searchCell = await cellOf("Search");
    await nav.getByRole("link", { name: "Search" }).click();
    await sleep(90);
    const mid = await ind();
    await sleep(700);
    const end = await ind();
    check("navegación inferior: el indicador viaja estirándose y acaba sobre la opción pulsada", mid[1] - mid[0] > (searchCell[1] - searchCell[0]) * 1.15 && Math.abs(end[0] - searchCell[0]) < 1 && Math.abs(end[1] - searchCell[1]) < 1 && (await nav.getByRole("link", { name: "Search" }).getAttribute("aria-current")) === "page", `a mitad ${mid.map(Math.round)}, final ${end.map(Math.round)}, celda ${searchCell}`);
    await w.getByRole("button", { name: "None", exact: true }).first().click();
    await sleep(600);
    const gone = await ind();
    const noneCurrent = await nav.locator('[aria-current="page"]').count();
    const designsCell = await cellOf("Designs");
    const appear = sampleFrames(w, () => {
      const i = document.querySelector('nav[aria-label="Main"] .mochi-bottomnav__indicator');
      return [new DOMMatrix(getComputedStyle(i).transform).m41, +getComputedStyle(i).opacity];
    }, 500);
    await nav.getByRole("link", { name: "Designs" }).click();
    const af = (await appear).filter(Boolean);
    check("navegación inferior: sin opción actual el indicador se desvanece, y al volver a haberla aparece ya en su sitio", gone[2] === 0 && noneCurrent === 0 && af.filter(f => f[1] > 0.02).every(f => Math.abs(f[0] - designsCell[0]) < 1) && af.at(-1)[1] === 1, `opacidad ${gone[2]}; ${[...new Set(af.map(f => `${Math.round(f[0])}/${f[1].toFixed(2)}`))].slice(0, 6).join(" ")}`);
    const fallback = await nav.evaluate(n => {
      const c = n.cloneNode(true);
      c.querySelector(".mochi-bottomnav__indicator").removeAttribute("style");
      c.style.cssText = "position:fixed;left:0;top:0;width:320px";
      document.body.appendChild(c);
      const bg = getComputedStyle(c.querySelector('[aria-current="page"]')).backgroundColor;
      c.remove();
      return bg;
    });
    check("navegación inferior: sin JavaScript la actual se marca en su propia opción", fallback === "rgb(255, 255, 255)", fallback);
    await w.evaluate(() => (document.documentElement.dataset.theme = "dark"));
    await sleep(100);
    const bubble = await w.evaluate(() => {
      const n = document.querySelector('nav[aria-label="Main (bubble)"]');
      const cs = sel => getComputedStyle(n.querySelector(sel));
      return { pill: getComputedStyle(n).backgroundColor, bubble: cs(".mochi-bottomnav__indicator").backgroundColor, icon: cs(".mochi-bottomnav__hi .mochi-bottomnav__icon").color, label: cs(".mochi-bottomnav__hi .mochi-bottomnav__label").fontWeight };
    });
    check("navegación inferior, burbuja: del tono de la píldora pero distinta, con el icono en acento y el nombre en negrita", bubble.bubble !== bubble.pill && bubble.icon === "rgb(169, 201, 139)" && +bubble.label >= 650, JSON.stringify(bubble));
    // sin JavaScript, la actual de la burbuja se ve como con él (no cambia al hidratar)
    const bubbleSsr = await w.evaluate(() => {
      const n = document.querySelector('nav[aria-label="Main (bubble)"]');
      const c = n.cloneNode(true);
      c.querySelector(".mochi-bottomnav__indicator").removeAttribute("style");
      const host = document.createElement("div");
      host.className = "mochi-bottomnav";
      host.dataset.variant = "bubble";
      host.style.cssText = "position:fixed;left:0;top:0;width:340px";
      host.appendChild(c);
      document.body.appendChild(host);
      const cur = c.querySelector('[aria-current="page"]');
      const live = n.querySelector(".mochi-bottomnav__hi");
      const pick = root => [getComputedStyle(root.querySelector(".mochi-bottomnav__icon")).color, getComputedStyle(root.querySelector(".mochi-bottomnav__label")).fontWeight];
      const out = { ssr: [...pick(cur), getComputedStyle(cur).backgroundColor], live: [...pick(live), getComputedStyle(n.querySelector(".mochi-bottomnav__indicator")).backgroundColor] };
      host.remove();
      return out;
    });
    check("navegación inferior, burbuja: sin JavaScript la actual se ve igual que con él", JSON.stringify(bubbleSsr.ssr) === JSON.stringify(bubbleSsr.live), JSON.stringify(bubbleSsr));
    // su tono se puede redefinir en :root, como los demás valores
    const rootBubble = await w.evaluate(() => {
      document.documentElement.style.setProperty("--mochi-bottomnav-bubble", "rgb(255, 0, 0)");
      const bg = getComputedStyle(document.querySelector('nav[aria-label="Main (bubble)"] .mochi-bottomnav__indicator')).backgroundColor;
      document.documentElement.style.removeProperty("--mochi-bottomnav-bubble");
      return bg;
    });
    check("navegación inferior, burbuja: su tono se redefine desde :root", rootBubble === "rgb(255, 0, 0)", rootBubble);
    await w.evaluate(() => (document.documentElement.dataset.theme = "light"));
    // la actual no se hunde al pulsarla (su copia de encima no lo haría y se verían dobles)
    const curLink = nav.locator('[aria-current="page"]');
    const cb = await box(curLink);
    await w.mouse.move(cb.x + cb.width / 2, cb.y + cb.height / 2);
    await w.mouse.down();
    await sleep(250);
    const pressedT = await curLink.evaluate(e => getComputedStyle(e).transform);
    await w.mouse.up();
    check("navegación inferior: la actual no se hunde al pulsarla", pressedT === "none", pressedT);

    // la cabecera de la ventana: un menú «…» y la X
    await go(w, "#/dialog");
    await focusClick(w.getByRole("button", { name: "Open design" }));
    await sleep(900);
    const dlgH = w.getByRole("dialog", { name: "Night Drive cover" });
    const focusOnDialog = await w.evaluate(() => document.activeElement?.classList.contains("mochi-dialog"));
    await focusClick(dlgH.getByRole("button", { name: "Design actions" }));
    await sleep(700);
    const menus = await w.getByRole("menu").count();
    await w.keyboard.press("Escape");
    await sleep(600);
    const stillOpen = await w.getByRole("dialog", { name: "Night Drive cover" }).count();
    check("ventana con cabecera: el foco empieza en la ventana, el «…» abre su menú y Esc solo cierra el menú", focusOnDialog && menus === 1 && stillOpen === 1, `foco en la ventana ${focusOnDialog}, menús ${menus}, ventana ${stillOpen}`);
    await focusClick(dlgH.getByRole("button", { name: "Close" }));
    await sleep(900);
    const closedH = (await w.getByRole("dialog").count()) === 0;
    const backTo = await focusedName(w);
    check("ventana con cabecera: la X la cierra y el foco vuelve a su botón", closedH && backTo === "Open design", backTo);
    await w.close();

    const sh = await open({ viewport: { width: 390, height: 844 }, hasTouch: true });
    await go(sh, "#/dialog");
    await sh.getByRole("button", { name: "Open design" }).tap();
    await sleep(900);
    const presentation = await sh.evaluate(() => document.querySelector(".mochi-dialog-root")?.dataset.presentation);
    await sh.getByRole("button", { name: "Close" }).tap();
    await sleep(900);
    check("hoja con cabecera: tocar la X la cierra (no empieza a arrastrarla)", presentation === "sheet" && (await sh.getByRole("dialog").count()) === 0, presentation);
    await sh.close();

    // fija abajo de verdad, en una pantalla de móvil
    const ph = await open({ viewport: { width: 390, height: 844 }, hasTouch: true });
    await go(ph, "#/_cases/bottom-nav-fixed");
    const where = () =>
      ph.evaluate(() => {
        const r = document.querySelector(".mochi-bottomnav__pill").getBoundingClientRect();
        const a = document.querySelector(".mochi-bottomnav__action").getBoundingClientRect();
        return [Math.round(r.bottom), Math.round(a.bottom), Math.round((r.left + a.right) / 2)];
      });
    const at0 = await where();
    await ph.evaluate(() => window.scrollTo(0, 1500));
    await sleep(200);
    const at1 = await where();
    await ph.getByRole("link", { name: "Designs" }).tap();
    await sleep(600);
    check("navegación inferior fija: pegada abajo (a 12 px), centrada con su acción y quieta al desplazar", at0[0] === 832 && at0[1] === 832 && Math.abs(at0[2] - 195) <= 1 && JSON.stringify(at0) === JSON.stringify(at1) && (await ph.getByRole("link", { name: "Designs" }).getAttribute("aria-current")) === "page", `${at0} → ${at1}`);
    // su enlace no pasa la ref (como un Link envuelto): el indicador se coloca igual
    const indOn = await ph.evaluate(() => {
      const i = document.querySelector(".mochi-bottomnav__indicator");
      const c = document.querySelector('.mochi-bottomnav [aria-current="page"]').getBoundingClientRect();
      const r = i.getBoundingClientRect();
      return [Math.round(r.left - c.left), Math.round(r.width - c.width)];
    });
    check("navegación inferior: con un enlace que no pasa la ref, el indicador queda sobre la actual", indOn[0] === 0 && indOn[1] === 0, String(indOn));
    // una opción nueva que pasa a ser la actual en la misma actualización: el indicador viaja
    await ph.evaluate(() => window.scrollTo(0, 0));
    await sleep(200);
    const travel = sampleFrames(ph, () => Math.round(new DOMMatrix(getComputedStyle(document.querySelector(".mochi-bottomnav__indicator")).transform).m41), 700);
    await ph.locator("#bn-add").tap();
    const tr = (await travel).filter(x => x !== null);
    check("navegación inferior: si a la vez aparece una opción y pasa a ser la actual, el indicador viaja (no salta)", new Set(tr).size > 4, [...new Set(tr)].join(","));
    await ph.close();
    if (CHROMIUM) {
      // con la zona segura del iPhone (34 px abajo), queda encima de ella
      const sa5 = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
      const cdp5 = await sa5.context().newCDPSession(sa5);
      await cdp5.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: 47, left: 0, right: 0, bottom: 34 } });
      await go(sa5, "#/_cases/bottom-nav-fixed");
      const safeBottom = await sa5.evaluate(() => Math.round(document.querySelector(".mochi-bottomnav__pill").getBoundingClientRect().bottom));
      check("navegación inferior fija: con zona segura abajo, queda 12 px por encima de ella", safeBottom === 844 - 34 - 12, String(safeBottom));
      await sa5.close();
      const fc6 = await open({ forcedColors: "active" });
      await go(fc6, "#/bottom-nav");
      const fca6 = await fc6.evaluate(() => getComputedStyle(document.querySelector(".mochi-bottomnav__indicator")).forcedColorAdjust);
      const fcb = await fc6.evaluate(() => {
        const n = document.querySelector('nav[aria-label="Main (bubble)"]');
        const m = document.querySelector('nav[aria-label="Main"]');
        return [getComputedStyle(n.querySelector(".mochi-bottomnav__indicator")).backgroundColor === getComputedStyle(m.querySelector(".mochi-bottomnav__indicator")).backgroundColor, getComputedStyle(n.querySelector(".mochi-bottomnav__hi .mochi-bottomnav__icon")).color === getComputedStyle(n.querySelector(".mochi-bottomnav__hi .mochi-bottomnav__label")).color];
      });
      check("alto contraste: el indicador de la navegación inferior (también la burbuja) va en el color de resaltado", fca6 === "none" && fcb.every(Boolean), `${fca6} ${fcb}`);
      await fc6.close();
    }

    // modo desarrollo: el indicador no se anima al cargar
    const dv5 = await open();
    await dv5.addInitScript(() => {
      const xs = (window.__nx = []);
      const t0 = performance.now();
      const tick = () => {
        const i = document.querySelector(".mochi-bottomnav__indicator");
        if (i && i.style.transform) xs.push(`${i.style.transform}|${getComputedStyle(i).opacity}|${getComputedStyle(i).visibility}`);
        if (performance.now() - t0 < 1200) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await dv5.goto(DEV_URL + "#/bottom-nav");
    await sleep(1400);
    const nx = [...new Set(await dv5.evaluate(() => window.__nx))];
    check("desarrollo: la navegación inferior sale con su indicador en su sitio, sin animarse", nx.length === 1, nx.join(" "));
    await dv5.close();
  }

  // ---------------------------------------------------------------- avisos (0.6.0)
  // Textos de varias líneas, descripción, errores, id propio, y por encima de lo que se abre. En
  // el caso «toast», `window.__toast` es `toast`.
  {
    const LONG = "Falta el tipo, el jugador o la fecha. En un matchday, también los equipos.";
    const MID = "No se han podido repartir los diseños";
    const go6 = async (p, hash = "#/_cases/toast", base = URL_) => {
      await p.goto(base + hash);
      await p.reload();
      await p.waitForFunction(() => !!window.__toast);
      await sleep(300);
    };
    const fire = (p, o) => p.evaluate(o => window.__toast(typeof o === "string" ? o : { ...o, action: o.action && { label: o.action, onClick: () => (window.__log ??= []).push(o.action) } }), o);
    const clear = async p => {
      await p.evaluate(() => { for (let i = 0; i < 5; i++) window.__toast.dismiss(); });
      await sleep(500);
    };
    // medidas del aviso en reposo, en la página; la capa que sale no cuenta
    const read = p => p.evaluate(() => {
      const live = sel => [...document.querySelectorAll(`.mochi-toast ${sel}`)].find(e => !e.closest("[data-leaving]"));
      const r = e => { const b = e?.getBoundingClientRect(); return b && { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
      const el = document.querySelector(".mochi-toast");
      if (!el) return null;
      // lo que ocupa el texto de verdad, línea a línea: si algo se sale de la forma, se ve aquí
      const lines = [];
      const walk = document.createTreeWalker(live(".mochi-toast__text") ?? live(".mochi-toast__title"), NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) {
        const range = document.createRange();
        range.selectNodeContents(walk.currentNode);
        lines.push(...[...range.getClientRects()].filter(x => x.width > 0));
      }
      const action = live(".mochi-toast__action");
      return {
        shape: r(el),
        radius: parseFloat(getComputedStyle(el).borderTopLeftRadius),
        icon: r(live(".mochi-toast__icon svg")),
        ink: { l: Math.min(...lines.map(x => x.left)), t: Math.min(...lines.map(x => x.top)), r: Math.max(...lines.map(x => x.right)), b: Math.max(...lines.map(x => x.bottom)) },
        rows: new Set(lines.map(x => Math.round(x.top))).size,
        action: r(action),
        actionRadius: action && Math.min(parseFloat(getComputedStyle(action).borderTopLeftRadius), action.offsetHeight / 2),
        vw: document.documentElement.clientWidth,
        text: live(".mochi-toast__title").textContent,
        leaving: document.querySelectorAll(".mochi-toast [data-leaving]").length,
      };
    });
    const around = (v, want, by = 1) => Math.abs(v - want) <= by;
    const inside = (a, b, by = 0.5) => a.l >= b.l - by && a.r <= b.r + by && a.t >= b.t - by && a.b <= b.b + by;
    // (sin nada antes: si hubiera un error a la vista, este esperaría su turno)
    const show = async (p, o, wait = 900) => {
      await clear(p);
      await fire(p, typeof o === "string" ? { title: o, duration: Infinity } : { duration: Infinity, ...o });
      await sleep(wait);
      return read(p);
    };

    const tp = await open();
    await go6(tp);
    // una línea: la píldora de siempre, al píxel
    const one = await show(tp, "Changes saved");
    check("aviso de una línea: la píldora de siempre (52 px de alto, icono a 18 y texto hasta 22 del borde)",
      around(one.shape.h, 52, 0.1) && around(one.radius, 26, 0.1) && around(one.icon.l - one.shape.l, 18) && around(one.ink.l - one.shape.l, 50) && around(one.shape.r - one.ink.r, 22), JSON.stringify(one));
    const oneAct = await show(tp, { title: "Changes saved", action: "Undo" });
    check("aviso de una línea con acción: igual que siempre (píldora de 36 a 8 px del borde)",
      around(oneAct.shape.h, 52, 0.1) && around(oneAct.radius, 26, 0.1) && around(oneAct.action.h, 36, 0.1) && around(oneAct.shape.r - oneAct.action.r, 8) && around(oneAct.action.l - oneAct.ink.r, 28) && around(oneAct.actionRadius, 18), JSON.stringify(oneAct));
    const broken = await tp.evaluate(async () => {
      const bad = [];
      for (const action of [false, true])
        for (let n = 1; n < 34; n++) {
          const title = "Wi-Fi ajustado, iIlM".repeat(2).slice(0, n);
          window.__toast({ title, duration: Infinity, icon: n % 2 ? "none" : "success", ...(action && { action: { label: "Undo", onClick() {} } }) });
          await new Promise(r => setTimeout(r, 30));
          const b = [...document.querySelectorAll(".mochi-toast__body")].find(e => !e.closest("[data-leaving]"));
          if (b.offsetHeight > 52) bad.push(`${n}${action ? "a" : ""}:${b.offsetHeight}`);
        }
      return bad.join(" ");
    });
    check("aviso: con títulos cortos de cualquier ancho sale en una sola línea", broken === "", broken);
    await clear(tp);

    for (const vw of [320, 390, 1280]) {
      await tp.setViewportSize({ width: vw, height: 844 });
      const cases = { corto: { title: "Guardado" }, medio: { title: MID, tone: "danger" }, largo: { title: LONG, tone: "danger" }, "largo con acción": { title: LONG, action: "Deshacer" }, "con descripción": { title: MID, description: "Revisa la conexión y vuelve a intentarlo.", tone: "danger", action: "Reintentar" }, "una palabra muy larga": { title: "https://phsport.example.com/disenos/2026/12/16/matchday-jornada-14-local" }, "acción larga": { title: LONG, action: "Volver a intentarlo" } };
      for (const [name, o] of Object.entries(cases)) {
        const m = await show(tp, o, 1000);
        const oneRow = m.shape.h < 53;
        check(`aviso a ${vw}: ${name}, entero, con margen y sin pasar de 440 px`,
          m.shape.l >= 15.5 && m.shape.r <= m.vw - 15.5 && m.shape.w <= 440.5 && inside(m.ink, m.shape) && (!m.action || (inside(m.action, m.shape) && (m.action.l >= m.ink.r || m.action.t >= m.ink.b) && around(m.shape.r - m.action.r, 8))), JSON.stringify(m));
        check(`aviso a ${vw}: ${name}, ${oneRow ? "píldora" : "esquinas de panel (22) y no una píldora estirada"}`, around(m.radius, oneRow ? 26 : 22, 0.1) && (!m.action || around(m.actionRadius, oneRow ? 18 : 14, 0.1)), `alto ${m.shape.h}, radio ${m.radius}, acción ${m.actionRadius}`);
        await tp.screenshot({ path: `${OUT}/toast-${vw}-${name.replaceAll(" ", "-")}.png` });
        if (name === "largo con acción") {
          const beside = m.action.l > m.ink.r, below = m.action.t >= m.ink.b;
          check(`aviso a ${vw}: con texto largo, «Deshacer» ${vw === 320 ? "baja a su fila, a la derecha (al lado dejaría una columna de palabras sueltas)" : "sigue al lado, a la derecha"}`, m.rows > 1 && (vw === 320 ? below && m.rows <= 3 : beside), JSON.stringify(m));
        }
      }
    }
    await tp.setViewportSize({ width: 390, height: 844 });

    // la transformación: de una línea a varias y al revés, sin que el texto que sale se vuelva a partir
    const morph = async (from, to) => {
      await show(tp, from);
      const frames = sampleFrames(tp, () => {
        const el = document.querySelector(".mochi-toast");
        const b = el.getBoundingClientRect();
        const out = el.querySelector("[data-leaving] .mochi-toast__body");
        return { w: b.width, h: b.height, bottom: b.bottom, l: b.left, r: b.right, rad: parseFloat(getComputedStyle(el).borderTopLeftRadius), out: out && `${out.offsetWidth}x${out.offsetHeight}` };
      }, 900);
      await fire(tp, { title: to, duration: Infinity });
      return (await frames).filter(Boolean);
    };
    for (const [name, a, b] of [["de corto a largo", "Guardado", LONG], ["de largo a corto", LONG, "Guardado"]]) {
      const was = await show(tp, a);
      const fr = await morph(a, b);
      const outs = new Set(fr.map(f => f.out).filter(Boolean));
      const hs = new Set(fr.map(f => Math.round(f.h)));
      const want = `${Math.round(was.shape.w)}x${Math.round(was.shape.h)}`;
      check(`aviso ${name}: la forma pasa por tamaños intermedios y no se mueve de su borde`, hs.size > 4 && fr.every(f => around(f.bottom, 820, 0.6) && f.l >= 8 && f.r <= 382 && f.rad > 20), JSON.stringify([...hs]));
      check(`aviso ${name}: el texto que sale conserva sus líneas`, outs.size === 1 && outs.has(want), `${[...outs].join(" ")}, era ${want}`);
    }
    await clear(tp);

    // descripción
    const desc = await show(tp, { title: "Copia guardada", description: "Tienes 30 días para recuperarla." });
    check("aviso con descripción: debajo del título, en dos líneas", desc.rows === 2 && desc.shape.h > 60 && around(desc.ink.b, desc.shape.b - 15, 4), JSON.stringify(desc));

    // error: forma roja, icono de alerta y prioridad para el lector de pantalla
    const icon = p => p.evaluate(() => [...document.querySelectorAll(".mochi-toast__icon svg")].find(e => !e.closest("[data-leaving]"))?.innerHTML ?? null);
    const politeness = p => p.evaluate(() => {
      const el = [...document.querySelectorAll(".mochi-toast__body")].find(e => !e.closest("[data-leaving]"));
      for (let n = el; n; n = n.parentElement) if (n.getAttribute("role") === "alert") return "assertive"; else if (n.hasAttribute("aria-live")) return n.getAttribute("aria-live");
      return null;
    });
    const okIcon = await icon(tp);
    check("aviso normal: se anuncia sin prioridad y sin role=alert", (await politeness(tp)) === "polite" && (await tp.getByRole("alert").count()) === 0);
    await show(tp, { title: MID, description: "Revisa la conexión.", tone: "danger" });
    const errIcon = await icon(tp);
    check("aviso de error: se anuncia con prioridad, con su descripción", (await politeness(tp)) === "assertive" && /repartir los diseños.*conexión/.test((await tp.getByRole("alert").textContent()) ?? ""));
    check("aviso de error: la zona de los avisos normales calla, para no anunciarlo dos veces", (await tp.locator('.mochi-toaster [aria-live="polite"]').count()) === 0);
    check("aviso de error: lleva su icono, distinto del de «hecho»", !!errIcon && errIcon !== okIcon);
    // quien envuelve `toast` suele pasar `icon` sin valor: cuenta como no haberlo puesto
    await clear(tp);
    await tp.evaluate(() => window.__toast({ title: "Not saved", tone: "danger", icon: undefined, duration: Infinity }));
    await sleep(900);
    check("aviso de error con el icono sin definir: lleva el suyo", (await icon(tp)) === errIcon);
    check("aviso de error: en el rojo del sistema, como Button danger", await tp.evaluate(() => {
      const el = document.querySelector(".mochi-toast");
      const probe = document.body.appendChild(document.createElement("i"));
      probe.style.color = "var(--mochi-danger)";
      const same = getComputedStyle(probe).color === getComputedStyle(el).backgroundColor;
      probe.remove();
      return same;
    }));
    // el foco de su acción se distingue del rojo (3:1 como mínimo), en claro y en oscuro
    await show(tp, { title: MID, tone: "danger", action: "Reintentar" });
    for (const theme of ["light", "dark"]) {
      await tp.evaluate(t => (document.documentElement.dataset.theme = t), theme);
      await tp.locator("#open-center").focus();
      await tp.keyboard.press(TAB);
      await tp.locator(".mochi-toast__action").focus();
      await sleep(200);
      const ring = await tp.evaluate(() => {
        const a = document.querySelector(".mochi-toast__action");
        const lum = c => { const [r, g, b] = c.match(/[\d.]+/g).map(v => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
        const [x, y] = [lum(getComputedStyle(a).outlineColor), lum(getComputedStyle(a.closest(".mochi-toast")).backgroundColor)].sort((m, n) => n - m);
        return [getComputedStyle(a).outlineStyle, (x + 0.05) / (y + 0.05)];
      });
      check(`aviso de error (${theme}): el anillo de foco de su acción se ve sobre el rojo`, ring[0] === "solid" && ring[1] >= 3, ring.join(" "));
    }
    await tp.evaluate(() => { document.activeElement.blur(); document.documentElement.dataset.theme = "light"; });
    await show(tp, { title: MID, description: "Revisa la conexión.", tone: "danger" });
    if (CHROMIUM) {
      const cdp = await tp.context().newCDPSession(tp);
      const { nodes } = await cdp.send("Accessibility.getFullAXTree");
      const alert = nodes.find(n => !n.ignored && n.role?.value === "alert");
      check("aviso de error: en el árbol de accesibilidad es una alerta con prioridad", alert?.properties?.find(x => x.name === "live")?.value?.value === "assertive", JSON.stringify(alert?.properties));
    }
    await show(tp, { title: "Guardado" });
    await clear(tp);

    // cuánto dura: el normal, 3 s; el error, 6
    await fire(tp, "Guardado");
    await sleep(2300);
    const at23 = (await read(tp))?.text;
    await sleep(1400);
    check("aviso normal: sigue yéndose a los 3 s", at23 === "Guardado" && (await read(tp)) === null);
    await fire(tp, { title: MID, tone: "danger" });
    await sleep(5200);
    const at52 = (await read(tp))?.text;
    await sleep(1600);
    check("aviso de error: dura el doble, 6 s", at52 === MID && (await read(tp)) === null, at52);

    // un aviso normal no quita un error que no ha dado tiempo a leer
    await fire(tp, { title: MID, tone: "danger" });
    await sleep(600);
    await fire(tp, "Guardado");
    await sleep(2400);
    const held = (await read(tp))?.text;
    await sleep(2200);
    const after = (await read(tp))?.text;
    check("aviso normal sobre un error recién salido: espera a que se haya podido leer (4 s) y sale", held === MID && after === "Guardado", `a los 3 s «${held}», a los 5,2 s «${after}»`);
    await clear(tp);
    await fire(tp, { title: MID, tone: "danger", duration: Infinity });
    await sleep(4400);
    await fire(tp, "Guardado");
    await sleep(500);
    check("aviso normal sobre un error que ya se ha podido leer: lo sustituye al momento, como siempre", (await read(tp))?.text === "Guardado", (await read(tp))?.text);
    await clear(tp);
    // con el puntero encima, el error no se va aunque haya otro esperando
    await fire(tp, { title: MID, tone: "danger" });
    await sleep(500);
    await tp.locator(".mochi-toast").hover();
    await fire(tp, "Guardado");
    await sleep(4600);
    const hovered = (await read(tp))?.text;
    await tp.mouse.move(5, 5);
    await sleep(4400);
    check("aviso de error con el puntero encima: no se va aunque haya otro esperando; al quitarlo, sigue la cuenta", hovered === MID && (await read(tp))?.text === "Guardado", `${hovered} → ${(await read(tp))?.text}`);
    await clear(tp);

    // id propio: se actualiza en su sitio y la cuenta vuelve a empezar
    await fire(tp, { title: "Sin conexión", id: "net", tone: "danger", duration: 1600 });
    await sleep(1000);
    await tp.evaluate(() => (document.querySelector(".mochi-toast__body").dataset.mark = "1"));
    const calm = sampleFrames(tp, () => [document.querySelectorAll(".mochi-toast [data-leaving]").length, document.querySelector(".mochi-toast .mochi-swap__layer").style.opacity, getComputedStyle(document.querySelector(".mochi-toast-wrap")).opacity].join("/"), 500);
    await fire(tp, { title: "Sin conexión", id: "net", tone: "danger", duration: 1600 });
    const still = new Set(await calm);
    await sleep(600);
    const again = await tp.evaluate(() => document.querySelector(".mochi-toast__body")?.dataset.mark);
    check("aviso con id: repetirlo no lo reanima (la misma caja, sin entrar ni salir nada)", again === "1" && still.size === 1 && /^0\/1(\.0+)?\/1$/.test([...still][0]), [...still].join(" "));
    await sleep(1100);
    check("aviso con id: repetirlo reinicia la cuenta, y al acabar se va", (await read(tp)) === null);
    await fire(tp, { title: "Subiendo…", id: "up", icon: "none", duration: Infinity });
    await sleep(500);
    await fire(tp, { title: LONG, id: "up", tone: "danger", duration: Infinity });
    await sleep(900);
    const upd = await read(tp);
    check("aviso con id: al actualizarlo cambian su texto, su tono y su tamaño", upd.text === LONG && upd.rows > 1 && upd.shape.h > 60 && (await politeness(tp)) === "assertive", JSON.stringify(upd));
    await tp.evaluate(() => window.__toast.dismiss("up"));
    await sleep(600);
    check("aviso con id: dismiss(id) lo quita", (await read(tp)) === null);
    // «Reintentar» que actualiza su propio aviso: se queda con lo nuevo en vez de irse
    await tp.evaluate(() => window.__toast({ title: "No se ha subido", id: "up", tone: "danger", duration: Infinity, action: { label: "Reintentar", onClick: () => window.__toast({ title: "Subiendo…", id: "up", icon: "none", duration: Infinity }) } }));
    await sleep(700);
    await tp.locator(".mochi-toast__action").click();
    await sleep(700);
    check("aviso con id: si su acción lo actualiza, se queda con lo nuevo", (await read(tp))?.text === "Subiendo…" && (await politeness(tp)) === "polite", (await read(tp))?.text);
    await clear(tp);
    // un error que se repite cada poco no deja esperando para siempre a lo demás
    await fire(tp, { title: "Sin conexión", id: "net", tone: "danger" });
    await fire(tp, "Guardado");
    for (let i = 0; i < 4; i++) {
      await sleep(1100);
      if ((await read(tp))?.text !== "Guardado") await fire(tp, { title: "Sin conexión", id: "net", tone: "danger" });
    }
    await sleep(300);
    check("aviso con id: un error que se repite no deja esperando a otro para siempre", (await read(tp))?.text === "Guardado", (await read(tp))?.text);
    await clear(tp);
    check("aviso: la región se llama «Notifications» si no se dice otra cosa", (await tp.getByRole("region", { name: "Notifications" }).count()) === 1);

    // por encima de lo que se abre: se ve, se pulsa, no cierra lo de debajo y el foco no se mueve
    for (const [id, name] of [["center", "una ventana"], ["sheet", "una hoja"], ["drawer", "un panel lateral"]]) {
      await focusClick(tp.locator(`#open-${id}`));
      await sleep(900);
      const field = tp.locator(`#field-${id}`);
      await field.focus();
      await tp.evaluate(() => (window.__log = []));
      const m = await show(tp, { title: LONG, tone: "danger", action: "Deshacer" });
      const onTop = await tp.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest(".mochi-toast"), [m.shape.l + 30, m.shape.t + 20]);
      await tp.mouse.click(m.ink.l + 10, m.ink.t + 8);
      await sleep(300);
      const focusText = await field.evaluate(e => document.activeElement === e);
      await tp.screenshot({ path: `${OUT}/toast-over-${id}.png` });
      await tp.locator(".mochi-toast__action").click();
      await sleep(900);
      const focusAction = await field.evaluate(e => document.activeElement === e);
      const open = (await tp.getByRole("dialog").count()) === 1;
      const log = await tp.evaluate(() => window.__log);
      check(`aviso sobre ${name}: se ve por encima y su acción se puede pulsar`, onTop && log.join() === "Deshacer" && (await read(tp)) === null, `${onTop} ${log}`);
      check(`aviso sobre ${name}: pulsarlo no la cierra ni le quita el foco`, open && focusText && focusAction, `abierta ${open}, foco tras el texto ${focusText}, tras la acción ${focusAction}`);
      await tp.keyboard.press(TAB);
      await sleep(100);
      check(`aviso sobre ${name}: después, el tabulador sigue dentro`, await tp.evaluate(() => !!document.activeElement?.closest('[role="dialog"]')));
      await tp.keyboard.press("Escape");
      await sleep(900);
      check(`aviso sobre ${name}: al cerrarla, el foco vuelve a su botón`, (await tp.evaluate(() => document.activeElement?.id)) === `open-${id}`, await tp.evaluate(() => document.activeElement?.id));
    }
    // en la página, el texto del aviso se puede seguir seleccionando (para copiar un error)
    await show(tp, { title: MID, tone: "danger" });
    await tp.locator(".mochi-toast__title").dblclick();
    check("aviso: en la página, su texto se puede seleccionar", (await tp.evaluate(() => String(getSelection()).trim().length)) > 1);
    await clear(tp);

    // nombre y distancia del borde
    await go6(tp, "#/_cases/toast-custom");
    await show(tp, "Guardado");
    const far = async p => p.evaluate(() => Math.round(innerHeight - document.querySelector(".mochi-toast").getBoundingClientRect().bottom));
    check("aviso: el nombre de la región se puede cambiar", (await tp.getByRole("region", { name: "Avisos" }).count()) === 1 && (await tp.getByRole("region", { name: "Notifications" }).count()) === 0);
    check("aviso: la distancia del borde admite un valor CSS (6rem)", (await far(tp)) === 96, String(await far(tp)));
    if (CHROMIUM) {
      const cdp = await tp.context().newCDPSession(tp);
      await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: 47, left: 0, right: 0, bottom: 34 } });
      await sleep(200);
      check("aviso: con esa distancia, queda por encima de la zona segura", (await far(tp)) === 130, String(await far(tp)));
    }
    await tp.close();

    // «reducir movimiento»: el cambio es inmediato
    const tr = await open({ reducedMotion: "reduce", viewport: { width: 390, height: 844 } });
    await go6(tr);
    await show(tr, "Guardado", 300);
    const jump = sampleFrames(tr, () => Math.round(document.querySelector(".mochi-toast").getBoundingClientRect().height), 400);
    await fire(tr, { title: LONG, tone: "danger", duration: Infinity });
    const hs = [...new Set(await jump)];
    check("aviso con movimiento reducido: pasa de una línea a varias sin animar", hs.length <= 2 && hs.at(-1) > 60, hs.join(" "));
    await tr.close();

    // oscuro, y a ojo
    const td = await open({ viewport: { width: 390, height: 844 } });
    await td.evaluate(() => localStorage.setItem("mochi-site-theme", "dark"));
    await go6(td);
    for (const [name, o] of [["normal", { title: "Diseño entregado", description: "Puedes deshacerlo.", action: "Deshacer" }], ["error", { title: LONG, tone: "danger", action: "Reintentar" }]]) {
      await show(td, o);
      await td.screenshot({ path: `${OUT}/toast-dark-${name}.png` });
    }
    await td.close();

    // modo desarrollo (React pinta dos veces): sale ya con su tamaño, y la cuenta no se acorta
    const tv = await open({ viewport: { width: 390, height: 844 } });
    await go6(tv, "#/_cases/toast", DEV_URL);
    const first = sampleFrames(tv, () => Math.round(document.querySelector(".mochi-toast").offsetHeight), 500);
    await fire(tv, { title: LONG, tone: "danger", duration: Infinity });
    const fh = [...new Set((await first).filter(x => x !== null))];
    check("desarrollo: un aviso de varias líneas sale ya con su tamaño", fh.length === 1 && fh[0] > 60, fh.join(" "));
    await tv.close();
  }

  // ---------------------------------------------------------------- esquinas anidadas
  // Toda forma de Mochi que llega a la esquina de otra forma de Mochi lleva el radio de la regla
  // («Esquinas anidadas» en design-system-src/README.md, la cuenta en scripts/nested-radius.mjs):
  // se mide en cada página del sitio de pruebas y en lo que se abre encima. Así un componente
  // nuevo que no la cumpla sale aquí sin que haya que acordarse. Las tarjetas de los ejemplos no
  // son de Mochi y no cuentan. Solo se juzga hasta una separación de 1,25 veces el radio de fuera:
  // más allá entra el radio propio de la de dentro, que desde fuera no se conoce.
  {
    const ng = await open();
    await ng.addInitScript(src => {
      const rule = new Function(`return (${src})`)();
      const mochi = el => [...el.classList].some(c => c.startsWith("mochi-"));
      const shown = el => {
        const cs = getComputedStyle(el);
        if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity === 0) return false;
        return !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(cs.backgroundColor) || outlined(cs) || el.tagName === "IMG";
      };
      // un contorno que se dibuja: sombra o borde por los cuatro lados (un filo solo arriba separa,
      // no es una forma)
      const outlined = cs => cs.boxShadow !== "none" || ["Top", "Right", "Bottom", "Left"].every(k => parseFloat(cs[`border${k}Width`]) > 0);
      // algo entre las dos recorta (overflow): un relleno pegado al borde toma la forma de fuera
      const clips = (e, a) => { for (let p = e.parentElement; p; p = p.parentElement) { if (getComputedStyle(p).overflow !== "visible") return true; if (p === a) break; } return false; };
      const rad = (el, b, c) => Math.min(parseFloat(getComputedStyle(el)[`border${c}Radius`]) || 0, b.height / 2, b.width / 2);
      // no son formas de la interfaz: el disco de la carátula sin imagen (un dibujo) y las fotos de
      // personas, con el hueco que las espera (contenido: siguen redondas)
      const exempt = '.mochi-player__disc, .mochi-avatar, .mochi-skeleton[data-shape="circle"]';
      window.__nestSweep = () => {
        const out = [];
        let pairs = 0;
        for (const e of document.body.querySelectorAll("*")) {
          if (!mochi(e) || e.matches(exempt) || !shown(e)) continue;
          const ib = e.getBoundingClientRect();
          if (ib.width < 4 || ib.height < 4) continue;
          let a = e.parentElement;
          while (a && a !== document.body && !(shown(a) && rad(a, a.getBoundingClientRect(), "TopLeft") >= 1)) a = a.parentElement;
          if (!a || a === document.body || !mochi(a)) continue;
          const ob = a.getBoundingClientRect();
          const corners = { TopLeft: [ib.left - ob.left, ib.top - ob.top], TopRight: [ob.right - ib.right, ib.top - ob.top], BottomLeft: [ib.left - ob.left, ob.bottom - ib.bottom], BottomRight: [ob.right - ib.right, ob.bottom - ib.bottom] };
          for (const [c, [dx, dy]] of Object.entries(corners)) {
            const R = rad(a, ob, c);
            const d = Math.min(dx, dy);
            if (R < 1 || dx < -0.5 || dy < -0.5 || Math.max(dx, dy) >= 2 * R || d > 1.25 * R) continue;
            if (d <= 0.5 && !outlined(getComputedStyle(e)) && clips(e, a)) continue;
            pairs++;
            const r = rad(e, ib, c);
            const want = Math.min(rule(R, Math.max(0, d)), ib.height / 2, ib.width / 2);
            if (Math.abs(r - want) > 1) out.push(`${e.className} en ${a.className} (${c}): R ${R}, a ${d.toFixed(1)} px, radio ${r.toFixed(1)}, debe ser ${want.toFixed(1)}`);
          }
        }
        return { pairs, out };
      };
    }, nestedRadius.toString());
    await ng.reload();
    const fails = [];
    let pairs = 0;
    const sweepNow = async where => {
      const r = await ng.evaluate(() => window.__nestSweep());
      pairs += r.pairs;
      fails.push(...r.out.map(x => `${where}: ${x}`));
    };
    const at = async hash => {
      await ng.goto(URL_ + hash);
      await sleep(700);
    };
    // todas las páginas del menú del sitio (un componente nuevo entra solo) y Studio
    const pages = await ng.evaluate(() => [...new Set([...document.querySelectorAll('nav a[href^="#/"]')].map(a => a.getAttribute("href")))].filter(h => h !== "#/"));
    for (const hash of [...pages, "#/demo"]) {
      await at(hash);
      await sweepNow(hash.slice(2));
    }
    // lo que se abre encima, con la opción activa arriba y abajo del todo
    await at("#/menu");
    await ng.getByRole("button", { name: "Project actions" }).first().click();
    await sleep(800);
    await sweepNow("menú (primera opción)");
    await ng.keyboard.press("End");
    await sleep(600);
    await sweepNow("menú (última opción)");
    await ng.keyboard.press("Escape");
    await at("#/select");
    await ng.getByRole("combobox", { name: "Size" }).click();
    await sleep(800);
    await ng.keyboard.press("End");
    await sleep(600);
    await sweepNow("selector abierto");
    await ng.keyboard.press("Escape");
    await at("#/palette");
    await ng.locator("main .mochi-trigger").first().click();
    await sleep(900);
    await sweepNow("paleta (primera opción)");
    await ng.keyboard.press("ArrowUp");
    await sleep(600);
    await sweepNow("paleta (última opción)");
    await ng.keyboard.press("Escape");
    for (const [hash, name] of [["#/dialog", "Delete project"], ["#/dialog", "Rename"], ["#/dialog", "Open sheet"], ["#/popover", "Filters"], ["#/drawer", "Open menu"], ["#/drawer", "Edit details"]]) {
      await at(hash);
      await ng.getByRole("button", { name }).first().click();
      await sleep(1300);
      await sweepNow(name);
      await ng.keyboard.press("Escape");
      await sleep(900);
    }
    await at("#/player");
    await ng.locator(".mochi-player__toggle").first().click();
    await sleep(1300);
    await sweepNow("reproductor abierto");
    await at("#/toast");
    await ng.getByRole("button", { name: "Show toast" }).click();
    await sleep(900);
    await sweepNow("aviso con acción");
    await ng.getByRole("button", { name: "Long text" }).click();
    await sleep(900);
    await sweepNow("aviso de varias líneas con acción");
    check("esquinas anidadas: cada forma de Mochi en la esquina de otra lleva el radio de la regla", fails.length === 0 && pairs > 20, fails.length ? fails.join(" | ") : `solo ${pairs} esquinas medidas`);
    await ng.close();
  }

  // altos ajustables: con las variables del README, los botones y los campos miden lo que se pide,
  // siguen a una regla @media y lo que depende del alto (círculo al cargar, etiqueta y texto) también
  {
    const hs = await open({ viewport: { width: 1280, height: 900 } });
    await hs.addStyleTag({ content: "@media (min-width: 900px) { :root { --mochi-button-height-sm: 30px; --mochi-button-height-md: 36px; --mochi-button-height-lg: 48px; --mochi-field-height: 44px; --mochi-select-height-sm: 34px; --mochi-segment-height-md: 36px; } }" });
    const heights = sel => hs.locator(sel).evaluateAll(els => els.map(e => e.offsetHeight).filter(Boolean));
    const all = (list, n) => list.length > 0 && list.every(h => h === n);
    await hs.goto(URL_ + "#/button");
    await sleep(600);
    const md = '.mochi-button[data-size="md"]';
    check("altos: el botón toma el de su variable", all(await heights(md), 36), JSON.stringify(await heights(md)));
    const go = hs.locator(`${md}:not([data-icon-only]):not([disabled])`).first();
    await go.click();
    await sleep(450);
    const st = await go.evaluate(e => [e.dataset.status, e.offsetWidth, e.offsetHeight]);
    check("altos: cargando sigue siendo un círculo", st[0] === "idle" || Math.abs(st[1] - st[2]) <= 1, JSON.stringify(st));
    await hs.setViewportSize({ width: 800, height: 900 });
    await sleep(600);
    check("altos: al dejar de cumplirse la regla, vuelve al de fábrica", all(await heights(md), 44), JSON.stringify(await heights(md)));
    await hs.setViewportSize({ width: 1280, height: 900 });
    await hs.goto(URL_ + "#/text-field");
    await sleep(600);
    const line = '.mochi-field[data-size="md"] .mochi-field__line';
    check("altos: el campo toma el suyo", all(await heights(line), 44), JSON.stringify(await heights(line)));
    const input = hs.locator('.mochi-field[data-size="md"] .mochi-field__input').first();
    await input.fill("Prueba");
    await sleep(500);
    const f = await input.evaluate(e => {
      const b = e.getBoundingClientRect(), l = e.parentElement.querySelector(".mochi-field__label").getBoundingClientRect(), c = getComputedStyle(e);
      return { top: l.top - b.top, gap: b.top + parseFloat(c.paddingTop) - l.bottom, bottom: parseFloat(c.paddingBottom) };
    });
    check("altos: la etiqueta y el texto caben sin pisarse", f.top >= 2 && f.gap >= -1 && f.bottom >= 2, JSON.stringify(f));
    const sm = await hs.locator('.mochi-field[data-size="sm"]').first().evaluate(e => {
      const i = e.querySelector("input"), c = getComputedStyle(i);
      return { h: e.querySelector(".mochi-field__line").offsetHeight, name: i.getAttribute("aria-label"), label: !!e.querySelector("label"), hint: getComputedStyle(i, "::placeholder").opacity, pad: c.paddingTop };
    });
    check("campo compacto: 40 px, sin etiqueta a la vista y con su nombre y su marcador", sm.h === 40 && sm.name === "Search projects" && !sm.label && sm.hint === "1" && sm.pad === "0px", JSON.stringify(sm));
    // al montar y al volver a verse, nada crece desde cero (con los altos de fábrica)
    await hs.setViewportSize({ width: 800, height: 900 });
    await hs.goto(URL_ + "#/text-field");
    await sleep(300);
    const grow = await hs.evaluate(async () => {
      const seen = new Map();
      location.hash = "#/button";
      for (let i = 0; i < 40; i++) {
        await new Promise(r => requestAnimationFrame(() => setTimeout(r)));
        for (const e of document.querySelectorAll(".mochi-button[data-full-width]")) seen.set(e, [...(seen.get(e) ?? []), e.offsetWidth]);
      }
      return [...seen.values()].map(w => [w[0], Math.min(...w), w.at(-1)]);
    });
    check("a todo el ancho: al montar ya mide lo suyo", grow.length > 0 && grow.every(([a, min, end]) => end > 60 && a === end && min === end), JSON.stringify(grow));
    const back = await hs.evaluate(async () => {
      const e = document.querySelector(".mochi-button[data-icon-only]"), p = e.parentElement, wait = t => new Promise(r => setTimeout(r, t));
      p.style.display = "none";
      await wait(500);
      p.style.display = "";
      const out = [];
      for (let i = 0; i < 20; i++) {
        await new Promise(r => requestAnimationFrame(() => setTimeout(r)));
        out.push([e.offsetWidth, e.offsetHeight, parseFloat(e.style.borderRadius.replace("min(", ""))].join());
      }
      return [...new Set(out)];
    });
    check("botón de icono: escondido y vuelto a enseñar, sigue siendo su círculo", back.length === 1 && back[0].split(",")[0] === back[0].split(",")[1], JSON.stringify(back));
    await hs.close();
  }

  // buscador: la lupa que se abre en campo, y que un parón de la pantalla no se coma el arranque
  {
    const sf = await open({ viewport: { width: 1280, height: 900 } });
    await sf.goto(URL_ + "#/search-field");
    await sleep(600);
    const demo = sf.locator('[data-demo="search"]').first();
    const lens = demo.getByRole("button", { name: "Search", exact: true });
    const input = demo.locator('input[type="search"]');
    const state = () => demo.evaluate(d => {
      const f = d.querySelector(".mochi-search__field"), a = d.querySelector(".mochi-search__aside"), l = d.querySelector(".mochi-search__lens"), r = d.querySelector(".mochi-search");
      const seen = e => getComputedStyle(e).visibility === "visible";
      return { w: f.getBoundingClientRect().width, h: f.getBoundingClientRect().height, x: f.getBoundingClientRect().right - l.getBoundingClientRect().right, row: r.getBoundingClientRect().width, lens: l.getBoundingClientRect().width, field: seen(f), aside: seen(a), a: +getComputedStyle(a).opacity, moving: r.hasAttribute("data-moving") };
    });
    const s0 = await state();
    check("buscador: cerrado mide lo que la lupa y está en su sitio", !s0.field && s0.aside && Math.abs(s0.w - s0.lens) < 0.5 && s0.h === 44 && Math.abs(s0.x) < 0.5, JSON.stringify(s0));
    // se toca, sale un fotograma y la pantalla se congela, como cuando el iPhone saca el teclado
    const hit = await demo.evaluate(d => new Promise(done => {
      const w = () => d.querySelector(".mochi-search__field").getBoundingClientRect().width, row = d.querySelector(".mochi-search").getBoundingClientRect().width;
      d.querySelector(".mochi-search__lens button").click();
      const focused = document.activeElement?.tagName;
      requestAnimationFrame(() => {
        const t = performance.now();
        while (performance.now() - t < 400);
        requestAnimationFrame(() => requestAnimationFrame(() => done({ focused, w: w() / row, a: +getComputedStyle(d.querySelector(".mochi-search__aside")).opacity })));
      });
    }));
    check("buscador: el foco llega dentro del mismo toque", hit.focused === "INPUT", hit.focused);
    check("buscador: congelada la pantalla al abrirse, sigue por donde iba", hit.w < 0.6 && hit.a > 0.05, JSON.stringify(hit));
    await sleep(900);
    const s1 = await state();
    check("buscador: abierto llena la fila y lo de al lado ya no está", s1.field && !s1.aside && Math.abs(s1.w - s1.row) < 0.5 && !s1.moving, JSON.stringify(s1));
    await sf.keyboard.type("aurora");
    check("buscador: filtra lo que se escribe", (await demo.innerText()).includes("Aurora") && !(await demo.innerText()).includes("Paper"));
    await demo.getByRole("button", { name: "Clear search" }).click();
    await sleep(900);
    const s2 = await state();
    check("buscador: el aspa lo vacía y vuelve a la lupa", !s2.field && s2.aside && s2.a === 1 && Math.abs(s2.w - s2.lens) < 0.5 && !s2.moving && (await input.inputValue()) === "", JSON.stringify(s2));
    await focusClick(lens);
    await sleep(100);
    await sf.keyboard.press("Escape");
    await sleep(700);
    check("buscador: Esc lo cierra y el foco vuelve a la lupa", !(await state()).field && (await focusedName(sf)) === "Search", await focusedName(sf));
    // con el teclado se llega al aspa sin que se cierre por el camino
    await sf.keyboard.press("Enter");
    await sleep(700);
    await sf.keyboard.press(TAB);
    check("buscador: el tabulador llega al aspa", (await focusedName(sf)) === "Close search" && (await state()).field, await focusedName(sf));
    await sf.keyboard.press(TAB);
    await sleep(700);
    check("buscador: vacío, al salir se cierra", !(await state()).field);
    // desde su ancho es un campo más, y el aspa solo sale al escribir
    const wide = sf.locator('[data-demo="search-wide"]').first();
    const wideState = () => wide.evaluate(d => {
      const f = d.querySelector(".mochi-search__field"), x = getComputedStyle(d.querySelector(".mochi-search__clear"));
      return { pos: getComputedStyle(f).position, h: f.getBoundingClientRect().height, lens: d.querySelector(".mochi-search__lens").getClientRects().length, aside: getComputedStyle(d.querySelector(".mochi-search__aside")).visibility, x: x.visibility, o: +x.opacity, icon: getComputedStyle(d.querySelector(".mochi-field__icon")).left };
    });
    const w0 = await wideState();
    check("buscador: en ancho es un campo normal", w0.pos === "relative" && w0.h === 40 && w0.lens === 0 && w0.aside === "visible" && w0.x === "hidden" && w0.icon === "14px", JSON.stringify(w0));
    await wide.locator("input").fill("au");
    await sleep(500);
    const w1 = await wideState();
    check("buscador: en ancho, al escribir sale el aspa y lo de al lado sigue", w1.x === "visible" && w1.o === 1 && w1.aside === "visible", JSON.stringify(w1));
    await wide.getByRole("button", { name: "Clear search" }).click();
    check("buscador: en ancho, vaciarlo deja el foco en el campo", await wide.locator("input").evaluate(e => e === document.activeElement && e.value === ""));
    await sf.screenshot({ path: `${OUT}/search.png` });
    await sf.setViewportSize({ width: 700, height: 900 });
    await sleep(700);
    check("buscador: al estrechar pasa a lupa", (await wideState()).lens === 1);
    await sf.close();
  }

  // cambios que se arrepienten a medias
  {
    const cp = await open({ viewport: { width: 1280, height: 900 } });
    await cp.goto(URL_ + "#/toggle-group");
    await sleep(600);
    const back = await cp.evaluate(() => new Promise(done => {
      const b = document.querySelector("main .mochi-toggle"), r = b.querySelector(".mochi-morph__reveal") ?? b.closest(".mochi-morph").querySelector(".mochi-morph__reveal");
      const w = () => (r.style.display === "none" ? 0 : r.getBoundingClientRect().width), out = [];
      let n = 0, peak = 0, undone = false;
      b.click();
      const tick = () => {
        if (!undone && w() > 12) { peak = w(); undone = true; b.click(); }
        else if (undone) out.push(w());
        if (++n < 90) requestAnimationFrame(tick);
        else done({ peak, out: out.slice(0, 6), end: out.at(-1) });
      };
      requestAnimationFrame(tick);
    }));
    check("tono: si vuelve atrás a medias, la copia se recoge en vez de desaparecer", back.peak > 12 && back.out[0] > 0 && back.out[1] > 0 && back.end === 0, JSON.stringify(back));
    // las pestañas cambian de tamaño con el indicador en camino (su etiqueta lleva una cuenta)
    await cp.goto(URL_ + "#/segmented");
    await sleep(600);
    const trip = await cp.evaluate(() => new Promise(done => {
      const seg = document.querySelector("main .mochi-seg"), ind = seg.querySelector(".mochi-seg__indicator"), tabs = [...seg.querySelectorAll('[role="tab"]')];
      const right = () => ind.getBoundingClientRect().right, start = right(), out = [];
      tabs.at(-1).click();
      let n = 0, cut = -1;
      const tick = () => {
        out.push(right());
        if (cut < 0 && out.at(-1) > start + 4) { cut = out.length - 1; seg.style.width = `${seg.offsetWidth - 24}px`; }
        if (++n < 90) requestAnimationFrame(tick);
        else done({ start, at: out[cut], next: out.slice(cut + 1, cut + 3), end: out.at(-1), tab: tabs.at(-1).getBoundingClientRect().right });
      };
      requestAnimationFrame(tick);
    }));
    check("pestañas: si cambian de tamaño a medio viaje, el indicador no salta", trip.next.every(x => x < trip.end - 8) && Math.abs(trip.end - trip.tab) < 1.5, JSON.stringify(trip));
    // el rótulo de un botón
    await cp.goto(URL_ + "#/button");
    await sleep(600);
    const layers = () => cp.locator('[data-demo="relabel"] .mochi-button').evaluateAll(bs => bs.map(b => b.querySelectorAll(".mochi-swap__layer").length));
    const relabel = cp.locator('[data-demo="relabel"] .mochi-button').first();
    await relabel.click();
    const fading = await layers();
    await sleep(900);
    check("botón: si cambia lo que dice, el texto viejo se funde", fading[0] === 2 && (await layers())[0] === 1 && (await relabel.innerText()).includes("Following"), JSON.stringify(fading));
    await cp.locator('[data-demo="relabel"] .mochi-button').nth(1).click();
    check("botón: una cuenta cambia en su sitio", (await layers())[1] === 1);
    // el buscador, en sitios raros
    await cp.goto(URL_ + "#/_cases/searches");
    await sleep(600);
    const seen = await cp.locator("#hidden").evaluate(d => [...d.querySelectorAll("input, button, .mochi-search__aside")].filter(e => getComputedStyle(e).visibility === "visible").length);
    check("buscador: dentro de algo escondido no se ve ni se enfoca", seen === 0, `${seen}`);
    await focusClick(cp.locator("#open"));
    await sleep(900);
    const dlg = cp.locator('[role="dialog"]');
    const radii = await dlg.evaluate(d => [d.querySelector(".mochi-search__lens button"), d.querySelector(".mochi-search__field .mochi-field__box")].map(e => { const r = e.getBoundingClientRect(); return Math.min(parseFloat(getComputedStyle(e).borderTopLeftRadius), r.height / 2); }));
    check("buscador: en una ventana, el campo cerrado tiene las esquinas de la lupa", Math.abs(radii[0] - radii[1]) < 0.5, JSON.stringify(radii));
    await focusClick(dlg.getByRole("button", { name: "Search", exact: true }));
    await cp.keyboard.type("hola");
    await cp.keyboard.press(TAB);
    await cp.keyboard.press("Escape");
    await sleep(700);
    check("buscador: Esc desde el aspa lo cierra a él y no a la ventana", (await dlg.count()) === 1 && (await dlg.locator('input[aria-label="In dialog"]').inputValue()) === "" && (await focusedName(cp)) === "Search", await focusedName(cp));
    await dlg.locator('input[aria-label="Plain"]').fill("hola");
    await cp.keyboard.press("Escape");
    await sleep(300);
    check("buscador: sin lupa, Esc lo vacía", (await dlg.count()) === 1 && (await dlg.locator('input[aria-label="Plain"]').inputValue()) === "");
    await cp.keyboard.press("Escape");
    await sleep(900);
    check("buscador: vacío, Esc cierra la ventana", (await dlg.count()) === 0);
    // el panel sale del color que tiene el botón, no del que se quedó a medias
    await cp.goto(URL_ + "#/_cases/undecided");
    await sleep(600);
    await cp.locator("#flip").click();
    await sleep(1200);
    const born = await cp.evaluate(() => new Promise(done => {
      document.querySelector("#origin").focus();
      document.querySelector("#origin").click();
      const out = [];
      const tick = () => {
        const p = document.querySelector(".mochi-popover");
        if (p) out.push([p, ...p.querySelectorAll("*")].map(e => e.style.background).filter(Boolean).join());
        if (out.length < 5) requestAnimationFrame(tick);
        else done(out);
      };
      requestAnimationFrame(tick);
    }));
    check("tono: tras arrepentirse, el panel sale del color del botón", born.every(b => !b.includes("rgb")), JSON.stringify(born));
    await cp.keyboard.press("Escape");
    await sleep(700);
    await cp.locator('.mochi-field__input').first().focus();
    const reads = [];
    for (const c of "marinero") {
      await cp.keyboard.type(c);
      await sleep(140);
      reads.push(await cp.locator("#echo .mochi-swap__layer:not([data-leaving])").evaluate(e => +getComputedStyle(e).opacity));
    }
    check("botón: un rótulo que repite lo que se escribe se lee", Math.min(...reads.slice(3)) > 0.9, JSON.stringify(reads));
    await cp.close();
  }

  // --- lo que mueve el sistema (src/motion/system.ts), también en desarrollo (React monta dos veces)
  await systemChecks("sistema", URL_);
  await systemChecks("sistema, en desarrollo", DEV_URL);
  await dialogSizeChecks("ventana", URL_);
  await dialogSizeChecks("ventana, en desarrollo", DEV_URL);

  check("sin errores en la consola", errors.length === 0, errors.join(" | "));
} catch (e) {
  check("la prueba terminó sin excepciones", false, e.stack);
} finally {
  await browser.close();
  server.close();
  devServer.close();
}

let fails = 0;
for (const r of results) {
  if (!r.ok) fails++;
  console.log(`${r.ok ? "✓" : "✗"} ${r.name}${r.ok || !r.detail ? "" : `  →  ${r.detail}`}`);
}
console.log(`\n${results.length - fails}/${results.length} comprobaciones correctas en ${ENGINE}; capturas en ${OUT}/`);
process.exitCode = fails ? 1 : 0;
