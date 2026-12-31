// Casos límite de las superposiciones para las pruebas de interacción (test/e2e.mjs). No salen
// en el menú del sitio: se abren con #/_cases/<nombre>.
import { forwardRef, useEffect, useMemo, useRef, useState, type AnchorHTMLAttributes, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  AutoHeight,
  BottomNav,
  CheckCircleIcon,
  FileIcon,
  PlusIcon,
  SearchIcon,
  Button,
  ChartCard,
  Checkbox,
  CommandPalette,
  ContextMenu,
  Dialog,
  LineChart,
  MediaPlayer,
  Menu,
  Popover,
  Presence,
  Progress,
  ProgressRing,
  RadioGroup,
  ReorderList,
  Scrubber,
  SearchField,
  SegmentedControl,
  Select,
  SkeletonSwap,
  Skeleton,
  Slider,
  Switch,
  TextField,
  TextArea,
  Toaster,
  ToggleGroup,
  Tooltip,
  Drawer,
  toast,
  useButtonStatus,
} from "../src/index.js";

/** Un diálogo abierto dentro de otro; el de dentro puede no cerrarse con Esc. */
function Nested({ innerDismissible }: { innerDismissible: boolean }) {
  const [a, setA] = useState(false);
  const [b, setB] = useState(false);
  return (
    <div className="stage">
      <Button id="open-a" onClick={() => setA(true)}>Open A</Button>
      <Dialog open={a} onOpenChange={setA} title="A">
        <Button id="open-b" onClick={() => setB(true)}>Open B</Button>
        <Dialog open={b} onOpenChange={setB} title="B" dismissible={innerDismissible}>
          <Button id="b-1">b-1</Button> <Button id="b-2">b-2</Button>
        </Dialog>
      </Dialog>
    </div>
  );
}

/** Una ventana con un hueco que se abre encima de una casilla: la casilla no se mueve de donde está. */
function PinnedDialog({ pin }: { pin?: "bottom" }) {
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState(false);
  return (
    <div className="stage">
      <Button id="open-pin" onClick={() => setOpen(true)}>Open</Button>
      <Dialog open={open} onOpenChange={setOpen} title="Pinned" pin={pin} actions={<Button fullWidth>Done</Button>}>
        <Presence show={more} collapse>
          <div style={{ height: 220 }} />
        </Presence>
        <Checkbox id="more" label="More" checked={more} onCheckedChange={setMore} />
      </Dialog>
    </div>
  );
}

/** Un bloque que cambia de alto con su propio estado, sin que la ventana se vuelva a dibujar. */
function OwnHeight() {
  const [tall, setTall] = useState(false);
  return <button id="own" style={{ display: "block", height: tall ? 260 : 60 }} onClick={() => setTall(t => !t)}>own</button>;
}

/** Cambios de alto dentro de una ventana que no son solo un hueco que se abre. */
function SizesDialog({ kind }: { kind: "auto" | "exit" | "mixed" | "fraction" | "swap" | "gap" | "many" | "columns" }) {
  const [open, setOpen] = useState(false);
  const [on, setOn] = useState(kind === "exit");
  return (
    <div className="stage">
      <Button id="open-size" onClick={() => setOpen(true)}>Open</Button>
      <Dialog open={open} onOpenChange={setOpen} title="Sizes" pin="bottom">
        <button id="act" style={{ display: "block" }} onClick={() => setOn(v => !v)}>act</button>
        {kind === "auto" ? (
          <AutoHeight>
            <OwnHeight />
          </AutoHeight>
        ) : kind === "gap" || kind === "many" || kind === "columns" ? null : (
          <Presence show={on} collapse onExited={() => kind === "exit" && setOpen(false)}>
            <div style={{ height: 220 }} />
          </Presence>
        )}
        {kind === "mixed" && on ? <div style={{ height: 200 }} /> : null}
        {kind === "swap" && !on ? <div style={{ height: 220 }} /> : null}
        {kind === "many"
          ? Array.from({ length: 20 }, (_, i) => (
              <Presence key={i} show={on} collapse>
                <div style={{ height: 15 }} />
              </Presence>
            ))
          : null}
        {kind === "columns" ? (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", alignItems: "start" }}>
            <div style={{ height: 100 }} />
            <Presence show={on} collapse>
              <div style={{ height: 220 }} />
            </Presence>
            <Presence show={on} collapse>
              <div style={{ height: 220 }} />
            </Presence>
          </div>
        ) : null}
        {kind === "gap" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <span>gap</span>
            <Presence show={on} collapse>
              <div style={{ height: 220 }} />
            </Presence>
          </div>
        ) : null}
        <button id="below" style={{ display: "block" }}>below</button>
        {kind === "fraction" ? <div style={{ height: 22.5 }} /> : null}
      </Dialog>
    </div>
  );
}

/** El buscador dentro de una ventana y dentro de algo escondido. */
function Searches() {
  const [open, setOpen] = useState(false);
  return (
    <div className="stage col">
      <Button id="open" onClick={() => setOpen(true)}>Open</Button>
      <Dialog open={open} onOpenChange={setOpen} title="Pick one">
        <SearchField collapse label="In dialog">
          <TextField size="sm" label="Beside" />
        </SearchField>
        <SearchField label="Plain" />
      </Dialog>
      <div id="hidden" style={{ visibility: "hidden" }}>
        <SearchField label="Hidden" defaultValue="abc" />
        <SearchField collapse label="Hidden lens">beside</SearchField>
      </div>
    </div>
  );
}

/** Un botón que cambia de tono, abre un panel y repite lo que se escribe. */
function Undecided() {
  const [on, setOn] = useState(false);
  const [text, setText] = useState("");
  return (
    <div className="stage col">
      <button id="flip" type="button" onClick={() => { setOn(true); setTimeout(() => setOn(false), 70); }}>flip</button>
      <Popover label="Panel" content="Content">
        <Button id="origin" variant={on ? "solid" : "surface"}>Open panel</Button>
      </Popover>
      <TextField label="Name" value={text} onValueChange={setText} />
      <Button id="echo">{`Create “${text}”`}</Button>
    </div>
  );
}

/** Hoja que no se deja cerrar mientras guarda. */
function Veto() {
  const [open, setOpen] = useState(false);
  return (
    <div className="stage">
      <Button id="open" onClick={() => setOpen(true)}>Open sheet</Button>
      <Dialog open={open} onOpenChange={o => o && setOpen(o)} presentation="sheet" title="Saving" description="Can’t close yet.">
        <p>Content</p>
      </Dialog>
    </div>
  );
}

/** Dos botones que abren el mismo diálogo. */
function TwoOpeners() {
  const [open, setOpen] = useState(false);
  const [which, setWhich] = useState("A");
  const show = (w: string) => {
    setWhich(w);
    setOpen(true);
  };
  return (
    <div className="stage">
      <Button id="btn-a" onClick={() => show("A")}>Edit A</Button>
      <Button id="btn-b" onClick={() => show("B")}>Edit B</Button>
      <Dialog open={open} onOpenChange={setOpen} title={`Edit ${which}`} actions={<Button onClick={() => setOpen(false)}>Close</Button>} />
    </div>
  );
}

/** Un campo con autoFocus dentro del diálogo recibe el foco al abrir. */
function AutoFocus() {
  const [open, setOpen] = useState(false);
  const origin = useRef<HTMLButtonElement>(null);
  return (
    <div className="stage">
      <Button ref={origin} id="open" onClick={() => setOpen(true)}>Open</Button>
      <Dialog open={open} onOpenChange={setOpen} origin={origin} title="Autofocus">
        <Button id="first">First</Button>
        <TextField id="field" label="Name" autoFocus />
      </Dialog>
    </div>
  );
}

/** Menú y tooltip, uno dentro del otro en los dos sentidos: los dos tienen que funcionar. */
function MenuTooltip() {
  const items = [{ id: "a", label: "Archive", onSelect: () => {} }];
  return (
    <div className="stage">
      <Menu items={items}>
        <Tooltip content="More (menu outside)">
          <Button id="mt1" variant="surface" size="sm">
            Menu → Tooltip
          </Button>
        </Tooltip>
      </Menu>
      <Tooltip content="More (tooltip outside)">
        <Menu items={items}>
          <Button id="mt2" variant="surface" size="sm">
            Tooltip → Menu
          </Button>
        </Menu>
      </Tooltip>
    </div>
  );
}

/** La separación del globo: la de siempre y una mayor (una barra de iconos con margen propio). */
function TooltipOffset() {
  return (
    <div className="stage">
      <Tooltip content="Default" side="right">
        <Button id="to-default" variant="surface" size="sm">
          8
        </Button>
      </Tooltip>
      <Tooltip content="Further" side="right" offset={20}>
        <Button id="to-20" variant="surface" size="sm">
          20
        </Button>
      </Tooltip>
    </div>
  );
}

/** Formularios con casillas y radios: reinicio, desactivados y <fieldset disabled>. */
function ChoiceForms() {
  const opts = [
    { value: "a", label: "Alpha" },
    { value: "b", label: "Beta" },
  ];
  return (
    <div className="stage col form">
      <form id="f1">
        <Checkbox id="c1" name="c1" label="One" />
        <RadioGroup name="r1" label="Radios" defaultValue="a" options={opts} />
        <Checkbox id="c2" name="c2" label="Disabled" defaultChecked disabled />
        <RadioGroup name="r2" label="Disabled group" defaultValue="a" disabled options={opts} />
        <RadioGroup name="r3" label="Disabled choice" defaultValue="a" options={[{ value: "a", label: "Gamma", disabled: true }, { value: "b", label: "Delta" }]} />
        <RadioGroup name="r4" label="Empty value" options={[{ value: "", label: "Any" }, { value: "x", label: "Other" }]} />
        <fieldset disabled>
          <Checkbox id="c3" name="c3" label="In a disabled fieldset" />
        </fieldset>
        <button type="reset" id="reset">Reset</button>
      </form>
    </div>
  );
}

/** Progreso con valores raros: NaN (0/0), max 0 y paso de indeterminado a un valor. */
function ProgressEdges() {
  const [v, setV] = useState<number | null>(Number.NaN);
  return (
    <div className="stage col form">
      <Progress id="p-nan" value={v} label="Upload" showValue />
      <ProgressRing id="r-nan" value={v} aria-label="Upload ring" />
      <Progress id="p-max0" value={0} max={0} label="Nothing" showValue />
      <Progress id="p-files" value={v} max={12} label="Files" showValue formatValue={(x, m) => `${x} of ${m} files`} />
      <div className="row">
        <Button id="to60" size="sm" onClick={() => setV(60)}>60</Button>
        <Button id="to7" size="sm" onClick={() => setV(7)}>7</Button>
        <Button id="toNull" size="sm" onClick={() => setV(null)}>null</Button>
      </div>
    </div>
  );
}

/** El contenido cambia mientras se ve y luego vuelve a cargar: lo que se va es lo último. */
function SkeletonStale() {
  const [loading, setLoading] = useState(false);
  const [n, setN] = useState(1);
  return (
    <div className="stage col form">
      <SkeletonSwap id="sk" loading={loading} skeleton={<Skeleton lines={2} />}>
        <p>content v{n}</p>
      </SkeletonSwap>
      <div className="row">
        <Button id="bump" size="sm" onClick={() => setN(x => x + 1)}>Bump</Button>
        <Button id="load" size="sm" onClick={() => setLoading(l => !l)}>Toggle</Button>
      </div>
      <div style={{ width: 400 }}>
        <Skeleton id="lines" lines={3} width={120} />
      </div>
    </div>
  );
}

/** Lista que cambia desde fuera a mitad de un arrastre: `window.__reorder.append()` y `.remove(id)`. */
function ReorderLive() {
  const [items, setItems] = useState(() => Array.from({ length: 40 }, (_, i) => ({ id: `i${i}`, title: `Item ${i}` })));
  const next = useRef(40);
  useEffect(() => {
    (window as unknown as { __reorder: unknown }).__reorder = {
      append: () => setItems(l => [...l, { id: `i${next.current}`, title: `Item ${next.current++}` }]),
      remove: (id: string) => setItems(l => l.filter(t => t.id !== id)),
    };
  }, []);
  return (
    <div className="stage col">
      <ReorderList
        aria-label="Live"
        items={items}
        getKey={t => t.id}
        getLabel={t => t.title}
        onReorder={setItems}
        renderItem={(t, { handle }) => (
          <div className="track">
            {handle}
            <span className="track__title">{t.title}</span>
          </div>
        )}
      />
    </div>
  );
}

// --- casos de la quinta revisión ---------------------------------------------------------

/** Apunta lo que pasa en `window.__log`, para que la prueba lo lea. */
const log = (entry: string) => ((window as unknown as { __log?: string[] }).__log ??= []).push(entry);

/** El botón que abrió la ventana se quita en el mismo cambio que la cierra (sin Presence). */
function LostOrigin() {
  const [rows, setRows] = useState(["a", "b", "c"]);
  const [asking, setAsking] = useState<string | null>(null);
  return (
    <div className="stage col">
      {rows.map(r => (
        <Button key={r} id={`del-${r}`} variant="surface" size="sm" onClick={() => setAsking(r)}>
          Delete {r}
        </Button>
      ))}
      <Dialog
        open={asking !== null}
        onOpenChange={o => !o && setAsking(null)}
        role="alertdialog"
        title="Delete it?"
        actions={
          <Button
            id="confirm"
            variant="danger"
            onClick={() => {
              setRows(l => l.filter(x => x !== asking));
              setAsking(null);
            }}
          >
            Delete
          </Button>
        }
      />
    </div>
  );
}

/** Interruptor, selector y campo de texto dentro de un formulario que se reinicia. */
function FormsReset() {
  return (
    <div className="stage col form">
      <form id="ff">
        <Switch id="fs" name="notify" aria-label="Notify" />
        <Switch id="fsd" name="locked" aria-label="Locked" defaultChecked disabled />
        <Select
          id="fsel"
          name="country"
          label="Country"
          defaultValue="es"
          options={[
            { value: "es", label: "Spain" },
            { value: "fr", label: "France" },
          ]}
        />
        <TextField id="ftf" name="email" label="Email" defaultValue="abc" />
        <button type="reset" id="freset">
          Reset
        </button>
      </form>
    </div>
  );
}

/** Campo de varias líneas y botones que se marcan dentro de un formulario que se reinicia. */
function NewFormsReset() {
  return (
    <div className="stage col form">
      <form id="nf">
        <TextArea id="nta" name="note" label="Note" defaultValue="first" />
        <ToggleGroup
          name="reasons"
          aria-label="Reasons"
          defaultValue={["a"]}
          options={[
            { value: "a", label: "Data" },
            { value: "b", label: "Faces" },
            { value: "c", label: "Colours", disabled: true },
          ]}
        />
        <button type="reset" id="nreset">
          Reset
        </button>
      </form>
    </div>
  );
}

/** Dos botones a todo el ancho en una fila de ancho variable (las pruebas lo cambian). */
function FullNarrow() {
  const go = useButtonStatus(() => new Promise(r => setTimeout(r, 1200)));
  const go3 = useButtonStatus(() => new Promise(r => setTimeout(r, 1200)));
  return (
    <div className="stage col" style={{ alignItems: "flex-start" }}>
      <div id="fn" style={{ width: 360, display: "flex", gap: 10 }}>
        <Button variant="surface" fullWidth id="fn-a">
          Request changes
        </Button>
        <Button fullWidth id="fn-b" status={go.status} onClick={go.run}>
          Approve
        </Button>
      </div>
      {/* uno normal junto a uno a todo el ancho */}
      <div id="fn2" style={{ width: 360, display: "flex", gap: 10 }}>
        <Button variant="surface" id="fn2-a">
          Back to list
        </Button>
        <Button fullWidth id="fn2-b">
          Continue
        </Button>
      </div>
      {/* estirados desde fuera con flex: 1 */}
      <div id="fn3" style={{ width: 400, display: "flex", gap: 10 }}>
        <Button variant="surface" fullWidth style={{ flex: 1 }} id="fn3-a">
          Cancel
        </Button>
        <Button fullWidth style={{ flex: 1 }} id="fn3-b" status={go3.status} onClick={go3.run}>
          Send
        </Button>
      </div>
    </div>
  );
}

/**
 * En el móvil, la página es más ancha que la pantalla (un bloque de 466 px, hasta pulsar
 * «Settle»): el navegador agranda `innerWidth` y, al volver, no avisa. La hoja tiene que salir
 * del ancho de la pantalla igualmente, y el bloqueo de desplazamiento no debe compensar una barra
 * que no existe.
 */
function ViewportLate() {
  const [wide, setWide] = useState(true);
  const [open, setOpen] = useState(false);
  return (
    <div className="stage col">
      {wide ? createPortal(<div id="vl-wide" style={{ position: "absolute", left: 0, top: 0, width: 466, height: 10 }} />, document.body) : null}
      <Button id="vl-open" onClick={() => setOpen(true)}>
        Open sheet
      </Button>
      <Button id="vl-settle" variant="surface" onClick={() => setWide(false)}>
        Settle
      </Button>
      <Dialog open={open} onOpenChange={setOpen} title="Late viewport">
        Body
      </Dialog>
    </div>
  );
}

/**
 * La navegación inferior fija de verdad, sobre una página larga, con `viewport-fit=cover` (para la
 * zona segura del iPhone) mientras está abierto el caso. Su enlace es una función que no pasa la
 * ref (como un `Link` envuelto) y no navega: marca su opción. «Add team» añade una opción y la
 * marca en la misma actualización.
 */
function BottomNavFixed() {
  const [tab, setTab] = useState("/feed");
  const [team, setTeam] = useState(false);
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
    const before = meta?.content;
    if (meta) meta.content = `${before}, viewport-fit=cover`;
    return () => {
      if (meta && before !== undefined) meta.content = before;
    };
  }, []);
  const Link = useMemo(
    () =>
      function CaseLink({ href, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
        return (
          <a
            href={href}
            {...rest}
            onClick={e => {
              e.preventDefault();
              if (href) setTab(href);
              onClick?.(e);
            }}
          />
        );
      },
    [],
  );
  return (
    <div className="stage col" style={{ alignItems: "stretch" }}>
      <Button
        id="bn-add"
        variant="surface"
        size="sm"
        onClick={() => {
          setTeam(true);
          setTab("/team");
        }}
      >
        Add team
      </Button>
      {Array.from({ length: 30 }, (_, i) => (
        <p key={i} className="hint">
          Row {i + 1}
        </p>
      ))}
      <BottomNav
        aria-label="Main"
        current={tab}
        as={Link}
        items={[
          { href: "/feed", label: "Feed", icon: <CheckCircleIcon />, count: 120 },
          { href: "/designs", label: "Designs", icon: <FileIcon /> },
          { href: "/search", label: "Search", icon: <SearchIcon /> },
          ...(team ? [{ href: "/team", label: "Team", icon: <PlusIcon /> }] : []),
        ]}
        action={
          <Button size="lg" iconOnly aria-label="Create">
            <PlusIcon size={22} />
          </Button>
        }
      />
    </div>
  );
}

/** Valores que no son un número (0/0), pasos decimales y controles desactivados. */
function OddValues() {
  const [v, setV] = useState(Number.NaN);
  const data = [1, 3, 2, 5].map((value, i) => ({ label: `D${i}`, value }));
  return (
    <div className="stage col form">
      <Slider aria-label="NaN slider" value={v} onValueChange={setV} />
      <ChartCard label="NaN card" value={v} data={data} />
      <div className="row">
        <Button id="to50" size="sm" onClick={() => setV(50)}>
          50
        </Button>
        <Button id="toNaN" size="sm" onClick={() => setV(Number.NaN)}>
          NaN
        </Button>
      </div>
      <Slider aria-label="Step slider" min={0} max={1} step={0.1} defaultValue={0} onValueChange={x => log(`step:${x}`)} />
      <button id="seg-before">before</button>
      <SegmentedControl
        aria-label="First off"
        options={[
          { value: "a", label: "Day", disabled: true },
          { value: "b", label: "Week" },
          { value: "c", label: "Month" },
        ]}
      />
      <div className="row">
        <Button id="dis-button" disabled>
          Off
        </Button>
        <Switch id="dis-switch" aria-label="Off switch" disabled />
      </div>
      <MediaPlayer title="Live" artist="No duration" duration={Number.NaN} defaultExpanded onSeek={s => log(`seek:${s}`)} />
      <Scrubber aria-label="Off scrubber" value={10} duration={100} disabled onSeek={s => log(`off-seek:${s}`)} style={{ width: 240 }} />
      <LineChart aria-label="Empty chart" data={[]} />
      <LineChart
        aria-label="Repeated labels"
        data={[
          { label: "Mon", value: 1 },
          { label: "Tue", value: 3 },
          { label: "Mon", value: 2 },
        ]}
      />
    </div>
  );
}

/** Capas que se abren desde otras capas. */
function Layers() {
  const [fromPop, setFromPop] = useState(false);
  const [withMenu, setWithMenu] = useState(false);
  const [inZone, setInZone] = useState(false);
  return (
    <div className="stage col">
      <Popover
        label="Pop"
        content={
          <Button id="pop-open-dialog" size="sm" onClick={() => setFromPop(true)}>
            Open dialog
          </Button>
        }
      >
        <Button id="pop-trigger" variant="surface">
          Pop
        </Button>
      </Popover>
      <Dialog
        open={fromPop}
        onOpenChange={setFromPop}
        title="From a popover"
        actions={
          <Button
            id="layer-confirm"
            onClick={() => {
              log("confirm");
              setFromPop(false);
            }}
          >
            Confirm
          </Button>
        }
      />
      <Button id="dm-open" variant="surface" onClick={() => setWithMenu(true)}>
        Dialog with a menu
      </Button>
      <Dialog open={withMenu} onOpenChange={setWithMenu} title="Menu inside">
        <Button id="dm-first" size="sm" variant="surface">
          First
        </Button>{" "}
        <Menu items={[{ id: "x", label: "Archive", onSelect: () => {} }]}>
          <Button id="dm-menu" size="sm" variant="surface">
            More
          </Button>
        </Menu>
      </Dialog>
      <ContextMenu items={[{ id: "x", label: "Archive", onSelect: () => {} }]} label="Zone actions">
        <div id="ctx-zone" className="ctx-area">
          <Button id="zone-open" size="sm" onClick={() => setInZone(true)}>
            Open a dialog from the zone
          </Button>
          <Dialog open={inZone} onOpenChange={setInZone} title="Inside the zone">
            <TextField id="zone-field" label="Name" />
          </Dialog>
        </div>
      </ContextMenu>
    </div>
  );
}

/** La fila levantada se pinta con otra estructura: el asa se vuelve a montar y pierde el puntero. */
function ReorderRemount() {
  const [items, setItems] = useState(["a", "b", "c", "d"]);
  return (
    <div className="stage col" style={{ width: 300 }}>
      <ReorderList
        aria-label="Remount"
        items={items}
        getKey={x => x}
        getLabel={x => `Item ${x}`}
        onReorder={setItems}
        renderItem={(x, { handle, dragging }) =>
          dragging ? (
            <div className="track">
              <span>{handle}</span>
              <span className="track__title">Item {x}</span>
            </div>
          ) : (
            <div className="track">
              {handle}
              <span className="track__title">Item {x}</span>
            </div>
          )
        }
      />
    </div>
  );
}

/** Paleta cuyos comandos cambian con ella abierta (`window.__bump()`). */
function PaletteLive() {
  const [open, setOpen] = useState(false);
  const [n, setN] = useState(0);
  useEffect(() => {
    (window as unknown as { __bump: () => void }).__bump = () => setN(x => x + 1);
  }, []);
  return (
    <div className="stage">
      <Button id="pal-open" onClick={() => setOpen(true)}>
        Open palette
      </Button>
      <CommandPalette
        open={open}
        onOpenChange={setOpen}
        commands={[
          { id: "count", label: `Count is ${n}`, onSelect: () => log(`count:${n}`) },
          { id: "other", label: "Other", onSelect: () => log("other") },
        ]}
      />
    </div>
  );
}

/**
 * Avisos: `window.__toast` es `toast`, para lanzar desde la prueba el que haga falta, y una ventana,
 * una hoja y un panel lateral con un campo, para verlos encima.
 */
function Toasts() {
  const [layer, setLayer] = useState<"center" | "sheet" | "drawer" | null>(null);
  useEffect(() => {
    (window as unknown as { __toast: typeof toast }).__toast = toast;
  }, []);
  const close = (open: boolean) => !open && setLayer(null);
  return (
    <div className="stage">
      <Button id="open-center" onClick={() => setLayer("center")}>Open dialog</Button>
      <Button id="open-sheet" onClick={() => setLayer("sheet")}>Open sheet</Button>
      <Button id="open-drawer" onClick={() => setLayer("drawer")}>Open drawer</Button>
      <Dialog open={layer === "center"} onOpenChange={close} presentation="center" title="Edit">
        <TextField label="Name" id="field-center" />
      </Dialog>
      <Dialog open={layer === "sheet"} onOpenChange={close} presentation="sheet" title="Edit">
        <TextField label="Name" id="field-sheet" />
      </Dialog>
      <Drawer open={layer === "drawer"} onOpenChange={close} title="Edit">
        <TextField label="Name" id="field-drawer" />
      </Drawer>
    </div>
  );
}

const CASES: Record<string, () => ReactNode> = {
  toast: () => <Toasts />,
  // el aviso con otro nombre y la distancia en CSS (por encima de una barra de abajo y de la zona
  // segura); aquí no sale el <Toaster /> del sitio
  "toast-custom": () => (
    <>
      <Toasts />
      <Toaster label="Avisos" offset="calc(env(safe-area-inset-bottom) + 6rem)" />
    </>
  ),
  "lost-origin": () => <LostOrigin />,
  "forms-reset": () => <FormsReset />,
  "new-forms": () => <NewFormsReset />,
  "full-narrow": () => <FullNarrow />,
  "viewport-late": () => <ViewportLate />,
  "bottom-nav-fixed": () => <BottomNavFixed />,
  "odd-values": () => <OddValues />,
  layers: () => <Layers />,
  "reorder-remount": () => <ReorderRemount />,
  "palette-live": () => <PaletteLive />,
  // reproductor en un hueco más estrecho que su ancho: al cargar se coloca, no se anima
  "player-narrow": () => (
    <div style={{ width: 200 }}>
      <MediaPlayer title="Narrow" artist="Mochi" duration={100} />
    </div>
  ),
  "reorder-live": () => <ReorderLive />,
  "choice-forms": () => <ChoiceForms />,
  "progress-edges": () => <ProgressEdges />,
  "skeleton-stale": () => <SkeletonStale />,
  "menu-tooltip": () => <MenuTooltip />,
  "tooltip-offset": () => <TooltipOffset />,
  "dialog-pinned": () => <PinnedDialog pin="bottom" />,
  "dialog-auto": () => <SizesDialog kind="auto" />,
  "dialog-exit": () => <SizesDialog kind="exit" />,
  "dialog-mixed": () => <SizesDialog kind="mixed" />,
  "dialog-swap": () => <SizesDialog kind="swap" />,
  "dialog-gap": () => <SizesDialog kind="gap" />,
  "dialog-columns": () => <SizesDialog kind="columns" />,
  "dialog-many": () => <SizesDialog kind="many" />,
  "dialog-fraction": () => <SizesDialog kind="fraction" />,
  "dialog-centered": () => <PinnedDialog />,
  nested: () => <Nested innerDismissible />,
  "nested-locked": () => <Nested innerDismissible={false} />,
  searches: () => <Searches />,
  undecided: () => <Undecided />,
  veto: () => <Veto />,
  "two-openers": () => <TwoOpeners />,
  autofocus: () => <AutoFocus />,
};

export function CasePage({ name }: { name: string }) {
  const render = CASES[name];
  return render ? render() : <p className="hint">No hay ningún caso «{name}».</p>;
}
