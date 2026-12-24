// Demos conectadas de cada componente. Las usan la portada (todas juntas) y la página de cada
// componente. Sirven también como ejemplo de uso.
import { forwardRef, useEffect, useMemo, useRef, useState, type AnchorHTMLAttributes } from "react";
import {
  type MenuEntry,
  type BottomNavItem,
  BottomNav,
  CheckCircleIcon,
  FileIcon,
  SearchIcon,
  Avatar,
  Badge,
  TextArea,
  ToggleGroup,
  Accordion,
  AccordionItem,
  AlertIcon,
  AutoHeight,
  CloseIcon,
  Collapsible,
  PlusIcon,
  Presence,
  PresenceGroup,
  SaveIcon,
  SlidersIcon,
  Tabs,
  UserPlusIcon,
  ArrowRightIcon,
  Button,
  LinkButton,
  ChartCard,
  Checkbox,
  Drawer,
  Popover,
  ReorderList,
  Progress,
  ProgressRing,
  RadioGroup,
  Skeleton,
  SkeletonSwap,
  ContextMenu,
  CopyIcon,
  Dialog,
  Menu,
  MoreIcon,
  PencilIcon,
  Select,
  ShareIcon,
  Tooltip,
  CommandPaletteTrigger,
  Kbd,
  MediaPlayer,
  SegmentedControl,
  Slider,
  Switch,
  SearchField,
  TextField,
  TrashIcon,
  VolumeIcon,
  toast,
  useButtonStatus,
  type ChartPoint,
} from "../src/index.js";

export const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const dollars = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;

const SERIES: Record<string, { total: number; delta: string; data: ChartPoint[] }> = {
  day: {
    total: 1840,
    delta: "+3.1%",
    data: ["9", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20"].map((h, i) => ({ label: `${h}:00`, value: [120, 180, 140, 210, 260, 190, 240, 310, 280, 350, 300, 380][i]! })),
  },
  week: {
    total: 11920,
    delta: "+8.7%",
    data: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => ({ label: d, value: [1400, 1650, 1520, 1880, 2100, 1700, 1670][i]! })),
  },
  month: {
    total: 48290,
    delta: "+12.4%",
    data: [8.2, 9.1, 8.6, 10.4, 9.8, 11.9, 12.4, 11.2, 13.8, 16.9, 15.2, 17.6].map((v, i) => ({ label: `Mar ${1 + Math.round(i * 2.55)}`, value: v * 1000 })),
  },
};

export function ButtonDemo() {
  const a = useButtonStatus(() => wait(1300));
  const b = useButtonStatus(() => wait(900));
  return (
    <div className="stage">
      <Button size="lg" icon={<ArrowRightIcon size={20} />} status={a.status} onClick={a.run}>
        Get started
      </Button>
      <Button variant="surface" status={b.status} onClick={b.run}>
        Save
      </Button>
      <Button variant="accent" size="sm">
        Upgrade
      </Button>
    </div>
  );
}

/** Botones que llevan a otra página: enlaces de verdad con la forma del botón. */
/** Un rótulo que cambia sin cargar nada: el texto se funde; una cuenta avanza en su sitio. */
export function RelabelDemo() {
  const [on, setOn] = useState(false);
  const [n, setN] = useState(1);
  return (
    <div className="stage row" data-demo="relabel">
      <Button variant="surface" onClick={() => setOn(o => !o)}>{on ? "Following" : "Follow"}</Button>
      <Button variant="surface" onClick={() => setN(v => v + 1)}>Add {n}</Button>
    </div>
  );
}

export function LinkButtonDemo() {
  return (
    <div className="stage">
      <LinkButton href="#/menu" size="lg" icon={<ArrowRightIcon size={20} />}>
        See the menu
      </LinkButton>
      <LinkButton href="#/dialog" variant="surface">
        Dialogs
      </LinkButton>
      <LinkButton href="https://github.com/RodzCantCode/mochi" target="_blank" rel="noreferrer" variant="accent" size="sm">
        GitHub
      </LinkButton>
    </div>
  );
}

/**
 * A todo el ancho, como en un móvil: dos botones que se reparten la fila bajo una tarjeta y uno al
 * pie de un formulario, que al cargar encoge a círculo en el centro de su hueco.
 */
export function FullWidthDemo() {
  const approve = useButtonStatus(() => wait(1100));
  const save = useButtonStatus(() => wait(1300));
  return (
    <div className="stage col form full-demo">
      <div className="full-demo__row">
        <Button variant="surface" fullWidth>
          Request changes
        </Button>
        <Button variant="accent" fullWidth status={approve.status} onClick={approve.run}>
          Approve
        </Button>
      </div>
      <Button fullWidth size="lg" status={save.status} onClick={save.run}>
        Save
      </Button>
      <LinkButton href="#/text-field" variant="surface" fullWidth>
        Open the form
      </LinkButton>
    </div>
  );
}

export function SwitchDemo() {
  const [on, setOn] = useState(false);
  return (
    <div className="stage col">
      <div className="row">
        <Switch id="sw-notify" aria-labelledby="sw-notify-label" checked={on} onCheckedChange={setOn} />
        <label id="sw-notify-label" htmlFor="sw-notify">Notifications</label>
      </div>
      <div className="row">
        <Switch size="sm" defaultChecked aria-label="Compact mode" />
        <span className="hint">sm, encendido de partida</span>
      </div>
    </div>
  );
}

export function SegmentedDemo() {
  return (
    <div className="stage">
      <SegmentedControl aria-label="Period" defaultValue="day" options={[{ value: "day", label: "Day" }, { value: "week", label: "Week" }, { value: "month", label: "Month" }]} />
    </div>
  );
}

export function SliderDemo() {
  const [v, setV] = useState(40);
  return (
    <div className="stage col">
      <div className="slider-wrap">
        <Slider aria-label="Volume" value={v} onValueChange={setV} icon={f => <VolumeIcon level={f} />} formatValue={x => `${x}%`} />
      </div>
      <span className="hint">{v}% · arrástralo más allá del final para estirarlo</span>
    </div>
  );
}

export function PlayerDemo() {
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(48);
  const duration = 160;
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setTime(t => (t + 0.25 >= duration ? 0 : t + 0.25)), 250);
    return () => clearInterval(id);
  }, [playing]);
  return (
    <div className="stage">
      <MediaPlayer
        title="Night Drive"
        artist="Soft Machines"
        duration={duration}
        currentTime={time}
        onSeek={setTime}
        playing={playing}
        onPlayingChange={setPlaying}
        onPrevious={() => setTime(0)}
        onNext={() => setTime(0)}
      />
    </div>
  );
}

export function ChartDemo() {
  const [range, setRange] = useState("month");
  const s = SERIES[range]!;
  return (
    <div className="stage">
      <div className="card-wrap">
        <ChartCard
          label="Revenue"
          value={s.total}
          formatValue={dollars}
          delta={s.delta}
          data={s.data}
          ranges={[
            { value: "day", label: "Day" },
            { value: "week", label: "Week" },
            { value: "month", label: "Month" },
          ]}
          range={range}
          onRangeChange={setRange}
          chartLabel={`Revenue by ${range}`}
        />
      </div>
    </div>
  );
}

export function PaletteDemo({ setOpen }: { setOpen: (o: boolean) => void }) {
  return (
    <div className="stage col">
      <CommandPaletteTrigger onClick={() => setOpen(true)} />
      <CommandPaletteTrigger onClick={() => setOpen(true)}>Search commands</CommandPaletteTrigger>
      <span className="hint">
        o pulsa <Kbd keys={["mod", "K"]} />
      </span>
    </div>
  );
}

export function ToastDemo() {
  return (
    <div className="stage">
      <Button variant="surface" onClick={() => toast({ title: "Changes saved", action: { label: "Undo", onClick: () => toast({ title: "Change undone", icon: "none" }) } })}>
        Show toast
      </Button>
      <Button variant="surface" onClick={() => toast("Link copied")}>
        Another
      </Button>
    </div>
  );
}

/** Frases enteras: se parten en líneas y la forma crece, con o sin acción y con una segunda línea. */
export function ToastTextDemo() {
  const undo = { label: "Undo", onClick: () => toast({ title: "Change undone", icon: "none" }) };
  return (
    <div className="stage">
      <Button variant="surface" onClick={() => toast({ title: "The project moved to the archive. You can bring it back any time in the next 30 days.", duration: 6000, action: undo })}>
        Long text
      </Button>
      <Button variant="surface" onClick={() => toast({ title: "Project archived", description: "You have 30 days to bring it back.", action: undo })}>
        With a description
      </Button>
      <Button variant="surface" onClick={() => toast("Saved")}>
        Short again
      </Button>
    </div>
  );
}

/** Errores: en rojo, con su icono; repetir uno con el mismo `id` lo actualiza en vez de sumar otro. */
export function ToastErrorDemo() {
  return (
    <div className="stage">
      <Button variant="surface" onClick={() => toast({ title: "The designs couldn’t be shared out", tone: "danger" })}>
        Show error
      </Button>
      <Button variant="surface" onClick={() => toast({ id: "sync", title: "Couldn’t refresh", description: "Check your connection.", tone: "danger", action: { label: "Retry", onClick: () => toast({ id: "sync", title: "Up to date" }) } })}>
        Error that repeats
      </Button>
      <Button variant="surface" onClick={() => toast("Changes saved")}>
        Then a normal one
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------------------------------
// Campo de texto

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const PROJECTS = ["Night Drive", "Aurora", "Paper Planes", "Slow Motion"];
/** Una lista con su buscador: la lupa crece sobre las pestañas y vuelve a ella. */
export function SearchDemo({ collapse = true }: { collapse?: boolean | "md" }) {
  const [query, setQuery] = useState("");
  const [view, setView] = useState("active");
  const found = PROJECTS.filter(p => p.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <div className="stage col form" data-demo={collapse === true ? "search" : "search-wide"}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <SearchField collapse={collapse} label="Search projects" placeholder="Search" value={query} onValueChange={setQuery}>
          <SegmentedControl
            aria-label="View"
            value={view}
            onValueChange={setView}
            options={[
              { value: "active", label: "Active" },
              { value: "done", label: "Done" },
            ]}
          />
        </SearchField>
      </div>
      <span style={{ font: "var(--mochi-text-body)", color: "var(--mochi-on-canvas-muted)" }}>{found.length ? found.join(", ") : "Nothing found"}</span>
    </div>
  );
}

/** Alta de cuenta: valida al salir de cada campo y al enviar. */
export function SignUpDemo() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState({ email: false, password: false });
  const emailOk = EMAIL.test(email);
  const passOk = password.length >= 8;
  const submit = useButtonStatus(() => wait(1100));
  const emailError = touched.email && !emailOk ? (email ? "Enter a valid email address" : "Email is required") : undefined;
  const passError = touched.password && !passOk ? "Use at least 8 characters" : undefined;
  return (
    <form
      className="stage col form"
      noValidate
      onSubmit={e => {
        e.preventDefault();
        setTouched({ email: true, password: true });
        if (!emailOk || !passOk) {
          const first = e.currentTarget.querySelector<HTMLInputElement>(!emailOk ? 'input[name="email"]' : 'input[name="password"]');
          first?.focus();
          return;
        }
        submit.run().then(() => toast("Account created"));
      }}
    >
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={email}
        onValueChange={setEmail}
        onBlur={() => setTouched(t => ({ ...t, email: true }))}
        error={emailError}
        valid={touched.email && emailOk}
      />
      <TextField
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        value={password}
        onValueChange={setPassword}
        onBlur={() => setTouched(t => ({ ...t, password: true }))}
        description="At least 8 characters"
        error={passError}
        valid={passOk}
      />
      <Button type="submit" size="lg" status={submit.status} icon={<ArrowRightIcon size={20} />}>
        Create account
      </Button>
    </form>
  );
}

// ---------------------------------------------------------------------------------------
// Diálogo y hoja

/** Confirmación destructiva: la ventana crece desde el botón y vuelve a él. */
export function DeleteDialogDemo() {
  const [open, setOpen] = useState(false);
  const origin = useRef<HTMLButtonElement>(null);
  const del = useButtonStatus(() => wait(900));
  return (
    <div className="stage">
      <Button ref={origin} variant="solid" icon={<TrashIcon size={18} />} onClick={() => setOpen(true)}>
        Delete project
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        origin={origin}
        role="alertdialog"
        title="Delete “Night Drive”?"
        description="The project and its 24 files will be removed for everyone. This can’t be undone."
        actions={
          <>
            <Button variant="surface" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              status={del.status}
              onClick={() =>
                del.run().then(() => {
                  setOpen(false);
                  toast("Project deleted");
                })
              }
            >
              Delete
            </Button>
          </>
        }
      />
    </div>
  );
}

/** Formulario dentro de la ventana: el foco empieza en el campo. */
export function RenameDialogDemo() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("Night Drive");
  const [draft, setDraft] = useState(name);
  const origin = useRef<HTMLButtonElement>(null);
  const empty = draft.trim() === "";
  const save = () => {
    if (empty) return;
    setName(draft.trim());
    setOpen(false);
    toast("Project renamed");
  };
  return (
    <div className="stage col">
      <Button
        ref={origin}
        variant="surface"
        onClick={() => {
          setDraft(name);
          setOpen(true);
        }}
      >
        Rename
      </Button>
      <span className="hint">Nombre actual: {name}</span>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        origin={origin}
        title="Rename project"
        actions={
          <>
            <Button variant="surface" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={save} disabled={empty}>
              Save
            </Button>
          </>
        }
      >
        <form
          onSubmit={e => {
            e.preventDefault();
            save();
          }}
        >
          <TextField label="Project name" value={draft} onValueChange={setDraft} error={empty ? "Give it a name" : undefined} />
        </form>
      </Dialog>
    </div>
  );
}

/** Hoja: siempre desde abajo, se cierra arrastrándola. */
export function SheetDemo() {
  const [open, setOpen] = useState(false);
  const [wifi, setWifi] = useState(true);
  const [bt, setBt] = useState(false);
  return (
    <div className="stage col">
      <Button variant="surface" onClick={() => setOpen(true)}>
        Open sheet
      </Button>
      <span className="hint">En móvil todas las ventanas salen así</span>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        presentation="sheet"
        title="Connections"
        description="Drag it down or tap outside to close."
      >
        <div className="sheet-rows">
          <label className="sheet-row">
            <span>Wi-Fi</span>
            <Switch checked={wifi} onCheckedChange={setWifi} aria-label="Wi-Fi" />
          </label>
          <label className="sheet-row">
            <span>Bluetooth</span>
            <Switch checked={bt} onCheckedChange={setBt} aria-label="Bluetooth" />
          </label>
        </div>
      </Dialog>
    </div>
  );
}

// ---------------------------------------------------------------------------------------
// Menú

function useProjectActions(onDelete: () => void): MenuEntry[] {
  return [
    { id: "rename", label: "Rename", icon: <PencilIcon size={18} />, shortcut: ["mod", "E"], onSelect: () => toast({ title: "Rename", icon: "none" }) },
    { id: "duplicate", label: "Duplicate", icon: <CopyIcon size={18} />, shortcut: ["mod", "D"], onSelect: () => toast("Project duplicated") },
    { id: "share", label: "Share…", icon: <ShareIcon size={18} />, onSelect: () => toast("Link copied") },
    { id: "archive", label: "Archive", disabled: true, onSelect: () => {} },
    { type: "separator" },
    { id: "delete", label: "Delete", icon: <TrashIcon size={18} />, destructive: true, onSelect: onDelete },
  ];
}

/** El botón «…» se transforma en el menú; «Delete» abre la confirmación desde el mismo botón. */
export function MenuDemo() {
  const [confirm, setConfirm] = useState(false);
  const items = useProjectActions(() => setConfirm(true));
  return (
    <div className="stage">
      <div className="project-card">
        <span className="project-card__art" aria-hidden="true" />
        <span className="project-card__text">
          <b>Night Drive</b>
          <span>Edited 2 hours ago</span>
        </span>
        <Menu items={items} placement="bottom-end">
          <Button variant="surface" size="sm" iconOnly aria-label="Project actions">
            <MoreIcon size={20} />
          </Button>
        </Menu>
      </div>
      <Dialog
        open={confirm}
        onOpenChange={setConfirm}
        role="alertdialog"
        title="Delete “Night Drive”?"
        description="This can’t be undone."
        actions={
          <>
            <Button variant="surface" onClick={() => setConfirm(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setConfirm(false);
                toast("Project deleted");
              }}
            >
              Delete
            </Button>
          </>
        }
      />
    </div>
  );
}

/** Clic derecho o pulsación larga: el menú crece desde el punto. */
export function ContextMenuDemo() {
  const items = useProjectActions(() => toast("Project deleted"));
  return (
    <div className="stage">
      <ContextMenu items={items} label="Project actions">
        <div className="ctx-area" tabIndex={0}>
          Haz clic derecho o mantén pulsado aquí
          <span className="hint">con teclado: Mayús + F10</span>
        </div>
      </ContextMenu>
    </div>
  );
}

/** Cerca de los bordes el menú se da la vuelta para no salirse. */
export function MenuEdgesDemo() {
  const items = useProjectActions(() => toast("Project deleted"));
  const trigger = (label: string) => (
    <Button variant="surface" size="sm">
      {label}
    </Button>
  );
  return (
    <div className="stage edges">
      <Menu items={items} placement="bottom-start">{trigger("bottom-start")}</Menu>
      <Menu items={items} placement="bottom-end">{trigger("bottom-end")}</Menu>
      <Menu items={items} placement="top-start">{trigger("top-start")}</Menu>
      <Menu items={items} placement="top-end">{trigger("top-end")}</Menu>
    </div>
  );
}

// ---------------------------------------------------------------------------------------
// Tooltip

/** Barra de iconos: el primero espera; al pasar al siguiente, sale al momento. */
export function TooltipDemo() {
  const tools = [
    { label: "Rename", icon: <PencilIcon size={18} /> },
    { label: "Duplicate", icon: <CopyIcon size={18} /> },
    { label: "Share", icon: <ShareIcon size={18} /> },
    { label: "Delete", icon: <TrashIcon size={18} /> },
  ];
  return (
    <div className="stage">
      <div className="toolbar">
        {tools.map(t => (
          <Tooltip key={t.label} content={t.label}>
            <Button variant="surface" size="sm" iconOnly aria-label={t.label} onClick={() => toast(t.label)}>
              {t.icon}
            </Button>
          </Tooltip>
        ))}
      </div>
    </div>
  );
}

/** Cada uno prefiere un lado; junto al borde se da la vuelta. */
export function TooltipSidesDemo() {
  return (
    <div className="stage">
      {(["top", "bottom", "left", "right"] as const).map(side => (
        <Tooltip key={side} content={`On the ${side}`} side={side}>
          <Button variant="surface" size="sm">
            {side}
          </Button>
        </Tooltip>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------------------
// Selector

const COUNTRIES = ["Argentina", "Australia", "Brazil", "Canada", "Chile", "Colombia", "France", "Germany", "Italy", "Japan", "Mexico", "Netherlands", "Portugal", "Spain", "Sweden", "United Kingdom", "United States"];

/** En un formulario, junto a campos de texto. */
export function SelectFormDemo() {
  const [size, setSize] = useState("m");
  const [country, setCountry] = useState("");
  return (
    <div className="stage col form">
      <Select
        label="Size"
        value={size}
        onValueChange={setSize}
        options={[
          { value: "s", label: "Small" },
          { value: "m", label: "Medium" },
          { value: "l", label: "Large" },
          { value: "xl", label: "Extra large", disabled: true },
        ]}
      />
      <Select label="Country" placeholder="Choose a country" value={country} onValueChange={setCountry} options={COUNTRIES.map(c => ({ value: c.toLowerCase(), label: c }))} />
      <span className="hint">
        Talla: {size} · País: {country || "—"}
      </span>
    </div>
  );
}

/** Compacto, para barras: la píldora cambia de ancho con el valor. */
export function SelectPillDemo() {
  const [sort, setSort] = useState("newest");
  return (
    <div className="stage">
      <Select
        size="sm"
        label="Sort by"
        value={sort}
        onValueChange={setSort}
        options={[
          { value: "newest", label: "Newest first" },
          { value: "oldest", label: "Oldest" },
          { value: "name", label: "Name" },
        ]}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------------------
// Desplegable y acordeón

const FAQ = [
  { value: "ship", title: "How long does shipping take?", body: "Orders leave our warehouse within two working days. Delivery takes 2–4 days in Europe and 5–8 days everywhere else." },
  { value: "return", title: "Can I return an item?", body: "Yes, within 30 days. Start the return from your account and print the label; refunds arrive within a week of us receiving the parcel. Items must be unused and in their original packaging, and sale items can be exchanged but not refunded." },
  { value: "size", title: "How do I pick my size?", body: "Each product page has a size guide. If you are between two sizes, choose the larger one." },
  { value: "gift", title: "Do you offer gift wrapping?", body: "Not yet." },
];

/** Una abierta cada vez: abrir otra cierra la anterior en el mismo movimiento. */
export function AccordionFaqDemo() {
  return (
    <div className="stage wide-stage">
      <Accordion defaultValue={["ship"]} className="demo-accordion">
        {FAQ.map(f => (
          <AccordionItem key={f.value} value={f.value} title={f.title}>
            <p>{f.body}</p>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}

/** Varias abiertas; lo de dentro se conserva al cerrar (escribe algo y ciérrala). */
export function AccordionSettingsDemo() {
  const [push, setPush] = useState(true);
  const [digest, setDigest] = useState(false);
  const [name, setName] = useState("");
  return (
    <div className="stage wide-stage">
      <Accordion multiple defaultValue={["notify"]} className="demo-accordion">
        <AccordionItem value="notify" title="Notifications" icon={<SlidersIcon size={18} />}>
          <label className="setting-row">
            <span>Push notifications</span>
            <Switch size="sm" checked={push} onCheckedChange={setPush} aria-label="Push notifications" />
          </label>
          <label className="setting-row">
            <span>Weekly digest</span>
            <Switch size="sm" checked={digest} onCheckedChange={setDigest} aria-label="Weekly digest" />
          </label>
        </AccordionItem>
        <AccordionItem value="team" title="Team" icon={<UserPlusIcon size={18} />}>
          <div className="setting-form">
            <TextField label="Invite by email" value={name} onValueChange={setName} placeholder="name@company.com" />
          </div>
        </AccordionItem>
        <AccordionItem value="billing" title="Billing" icon={<SaveIcon size={18} />} disabled>
          <p>Only admins can change billing.</p>
        </AccordionItem>
      </Accordion>
    </div>
  );
}

/** Suelto y plano, dentro de un formulario. */
export function CollapsibleDemo() {
  return (
    <div className="stage col form">
      <TextField label="Project name" defaultValue="Night Drive" />
      <Collapsible title="Advanced options" variant="plain">
        <div className="setting-form">
          <TextField label="Slug" defaultValue="night-drive" />
          <TextField label="Webhook URL" placeholder="https://" />
        </div>
      </Collapsible>
    </div>
  );
}

// ---------------------------------------------------------------------------------------
// Pestañas con contenido

const ACTIVITY = ["Ada renamed the project", "Grace invited Linus", "Linus uploaded 12 files", "Ada changed the cover", "Grace left a comment"];

export function TabsDemo() {
  const [wifi, setWifi] = useState(true);
  return (
    <div className="stage wide-stage">
      <div className="tabs-card">
        <Tabs
          aria-label="Project"
          items={[
            {
              value: "overview",
              label: "Overview",
              content: <p className="tabs-copy">Night Drive is a synth-pop record in progress: nine tracks, two collaborators and a release planned for spring.</p>,
            },
            {
              value: "activity",
              label: "Activity",
              content: (
                <ul className="tabs-list">
                  {ACTIVITY.map(a => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              ),
            },
            {
              value: "settings",
              label: "Settings",
              content: (
                <label className="setting-row">
                  <span>Public link</span>
                  <Switch size="sm" checked={wifi} onCheckedChange={setWifi} aria-label="Public link" />
                </label>
              ),
            },
          ]}
        />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------
// Movimiento

/** Un aviso en línea que abre su hueco: los párrafos de alrededor se deslizan. */
export function PresenceDemo() {
  const [show, setShow] = useState(false);
  return (
    <div className="stage col wide-stage">
      <div className="presence-copy">
        <p>Your changes are saved automatically while you edit.</p>
        <Presence show={show} collapse effect="rise">
          <div className="inline-notice" role="status">
            <AlertIcon size={18} />
            <span>You are offline. Changes will sync when you reconnect.</span>
          </div>
        </Presence>
        <p>Export the project any time from the menu.</p>
      </div>
      <Button variant="surface" size="sm" onClick={() => setShow(s => !s)}>
        {show ? "Hide notice" : "Show notice"}
      </Button>
    </div>
  );
}

/** Lista con presencia: las filas nuevas abren su hueco; las que se quitan lo cierran. */
export function PresenceGroupDemo() {
  const [tasks, setTasks] = useState([
    { id: 1, text: "Mix the second track" },
    { id: 2, text: "Send stems to Grace" },
    { id: 3, text: "Pick a cover photo" },
  ]);
  const [draft, setDraft] = useState("");
  const nextId = useRef(4);
  const add = () => {
    const text = draft.trim();
    if (!text) return;
    setTasks(t => [...t, { id: nextId.current++, text }]);
    setDraft("");
  };
  return (
    <div className="stage col form">
      <form
        className="task-add"
        onSubmit={e => {
          e.preventDefault();
          add();
        }}
      >
        <TextField label="New task" value={draft} onValueChange={setDraft} />
        <Button type="submit" iconOnly aria-label="Add task" size="lg">
          <PlusIcon size={20} />
        </Button>
      </form>
      <PresenceGroup as="ul" itemAs="li" className="task-list">
        {tasks.map(t => (
          <div key={t.id} className="task">
            <span>{t.text}</span>
            <button type="button" className="task__remove" aria-label={`Remove ${t.text}`} onClick={() => setTasks(ts => ts.filter(x => x.id !== t.id))}>
              <CloseIcon size={16} />
            </button>
          </div>
        ))}
      </PresenceGroup>
    </div>
  );
}

/** La tarjeta se estira o se recoge con su texto. */
export function AutoHeightDemo() {
  const [more, setMore] = useState(false);
  return (
    <div className="stage wide-stage">
      <div className="autoheight-card">
        <AutoHeight>
          <p>Mochi is a small set of interface pieces built around a single idea: one shape that transforms.</p>
          {more ? (
            <p>
              Every control is the same piece changing its size, corners and colour with soft springs, and its content with a short blur. Nothing stops on a fixed curve and nothing
              bounces; everything can be interrupted halfway without a jump.
            </p>
          ) : null}
        </AutoHeight>
        <Button variant="surface" size="sm" onClick={() => setMore(m => !m)}>
          {more ? "Show less" : "Read more"}
        </Button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------
// Casilla y botón de opción

const MEDIA = [
  { id: "photos", label: "Photos" },
  { id: "videos", label: "Videos" },
  { id: "docs", label: "Documents" },
];

/** «Todas» queda en mixto mientras solo hay algunas marcadas. */
export function CheckboxDemo() {
  const [picked, setPicked] = useState<string[]>(["photos"]);
  const [news, setNews] = useState(true);
  const all = picked.length === MEDIA.length ? true : picked.length ? "indeterminate" : false;
  return (
    <div className="stage col form">
      <div className="check-list">
        <Checkbox label="Back up everything" checked={all} onCheckedChange={on => setPicked(on ? MEDIA.map(m => m.id) : [])} />
        <div className="check-list__children">
          {MEDIA.map(m => (
            <Checkbox
              key={m.id}
              label={m.label}
              checked={picked.includes(m.id)}
              onCheckedChange={on => setPicked(p => (on ? [...p, m.id] : p.filter(x => x !== m.id)))}
            />
          ))}
        </div>
      </div>
      <Checkbox label="Email me product updates" description="About once a month. You can stop them any time." checked={news} onCheckedChange={setNews} />
      <Checkbox label="Sync over mobile data" disabled />
    </div>
  );
}

export function RadioDemo() {
  const [ship, setShip] = useState("standard");
  return (
    <div className="stage col form">
      <RadioGroup
        label="Delivery"
        value={ship}
        onValueChange={setShip}
        options={[
          { value: "standard", label: "Standard", description: "3–5 working days · Free" },
          { value: "express", label: "Express", description: "Next working day · $9" },
          { value: "pickup", label: "Pick up in store", description: "Not available in your area", disabled: true },
        ]}
      />
      <RadioGroup
        label="Density"
        size="sm"
        orientation="horizontal"
        defaultValue="comfortable"
        options={[
          { value: "compact", label: "Compact" },
          { value: "comfortable", label: "Comfortable" },
          { value: "spacious", label: "Spacious" },
        ]}
      />
    </div>
  );
}

/** Formulario: los errores salen al enviar y el foco va al primero. */
export function ChoiceFormDemo() {
  const [plan, setPlan] = useState("");
  const [terms, setTerms] = useState(false);
  const [sent, setSent] = useState(false);
  const submit = useButtonStatus(() => wait(1000));
  return (
    <form
      className="stage col form"
      noValidate
      onSubmit={e => {
        e.preventDefault();
        setSent(true);
        if (!plan || !terms) {
          const first = e.currentTarget.querySelector<HTMLElement>(!plan ? '[role="radio"]:not([disabled])' : '[role="checkbox"]');
          first?.focus();
          return;
        }
        const data = new FormData(e.currentTarget);
        submit.run().then(() => toast(`Subscribed: ${data.get("plan")}, terms ${data.get("terms")}`));
      }}
    >
      <RadioGroup
        label="Plan"
        name="plan"
        value={plan}
        onValueChange={setPlan}
        error={sent && !plan ? "Choose a plan" : undefined}
        options={[
          { value: "monthly", label: "Monthly", description: "$12 a month" },
          { value: "yearly", label: "Yearly", description: "$120 a year · two months free" },
        ]}
      />
      <Checkbox
        label="I accept the terms of service"
        name="terms"
        value="accepted"
        checked={terms}
        onCheckedChange={setTerms}
        error={sent && !terms ? "Accept the terms to continue" : undefined}
      />
      <Button type="submit" status={submit.status}>
        Subscribe
      </Button>
    </form>
  );
}

// ---------------------------------------------------------------------------------------
// Progreso

/** Primero prepara (indeterminado), luego sube por partes y el anillo acaba en check. */
export function UploadDemo() {
  const [value, setValue] = useState<number | null>(0);
  const [running, setRunning] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const start = () => {
    clearTimeout(timer.current);
    setRunning(true);
    setValue(null);
    let v = 0;
    const tick = () => {
      v = Math.min(100, v + 6 + Math.round(Math.random() * 14));
      setValue(v);
      if (v < 100) timer.current = setTimeout(tick, 380);
      else setRunning(false);
    };
    timer.current = setTimeout(tick, 1600);
  };
  const label = value === null ? "Preparing photos…" : value >= 100 ? "Upload complete" : "Uploading 12 photos";
  return (
    <div className="stage col form">
      <div className="upload">
        <ProgressRing value={value} aria-label="Upload" />
        <div className="upload__bar">
          <Progress value={value} label={label} showValue />
        </div>
      </div>
      <Button variant="surface" size="sm" onClick={start} disabled={running}>
        {value === 0 ? "Upload" : "Upload again"}
      </Button>
    </div>
  );
}

export function ProgressStatesDemo() {
  return (
    <div className="stage col form">
      <Progress label="Syncing library" />
      <Progress size="sm" value={64} label="Storage" showValue formatValue={v => `${(v / 10).toFixed(1)} of 10 GB`} />
      <div className="row">
        <ProgressRing size="sm" aria-label="Loading" />
        <ProgressRing size="sm" value={40} aria-label="Download" />
        <ProgressRing size="sm" value={100} aria-label="Download" />
        <ProgressRing aria-label="Loading" />
        <ProgressRing value={100} aria-label="Done" />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------
// Esqueleto de carga

function ProfileSkeleton() {
  return (
    <div className="profile">
      <div className="profile__head">
        <Skeleton shape="circle" size={48} />
        <div className="profile__who">
          <Skeleton width="45%" />
          <Skeleton width="30%" className="profile__sub" />
        </div>
      </div>
      <Skeleton lines={3} />
      <Skeleton shape="block" height={140} />
    </div>
  );
}

export function SkeletonShapesDemo() {
  return (
    <div className="stage wide-stage">
      <div className="profile-card">
        <ProfileSkeleton />
      </div>
    </div>
  );
}

/** Carga, se sustituye por el contenido y la altura se adapta; «Reload» vuelve a cargar. */
export function SkeletonSwapDemo() {
  const [loading, setLoading] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const load = () => {
    clearTimeout(timer.current);
    setLoading(true);
    timer.current = setTimeout(() => setLoading(false), 1600);
  };
  useEffect(() => {
    load();
    return () => clearTimeout(timer.current);
  }, []);
  return (
    <div className="stage col wide-stage">
      <div className="profile-card">
        <SkeletonSwap loading={loading} skeleton={<ProfileSkeleton />}>
          <div className="profile">
            <div className="profile__head">
              <span className="profile__avatar" aria-hidden="true">
                AL
              </span>
              <div className="profile__who">
                <b>Ada Lovelace</b>
                <span className="profile__sub">Analytical Engines · London</span>
              </div>
            </div>
            <p>Writes the programs before the machine exists. Currently annotating a translation that has grown three times longer than the original.</p>
          </div>
        </SkeletonSwap>
      </div>
      <Button variant="surface" size="sm" onClick={load} disabled={loading}>
        Reload
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------------------------------
// Panel flotante

/** Filtros: el botón se transforma en el panel; «Apply» lo cierra. */
export function PopoverDemo() {
  const [types, setTypes] = useState(["photos", "videos"]);
  const [applied, setApplied] = useState(["photos", "videos"]);
  const toggle = (id: string, on: boolean) => setTypes(t => (on ? [...t, id] : t.filter(x => x !== id)));
  return (
    <div className="stage col">
      <div className="row">
        <Popover
          label="Filters"
          title="Show"
          onOpenChange={o => o && setTypes(applied)}
          content={({ close }) => (
            <div className="popover-form">
              {MEDIA.map(m => (
                <Checkbox key={m.id} label={m.label} checked={types.includes(m.id)} onCheckedChange={on => toggle(m.id, on)} />
              ))}
              <div className="popover-form__actions">
                <Button
                  size="sm"
                  onClick={() => {
                    setApplied(types);
                    close();
                  }}
                >
                  Apply
                </Button>
              </div>
            </div>
          )}
        >
          <Button variant="surface" icon={<SlidersIcon size={18} />}>
            Filters
          </Button>
        </Popover>
        <Popover
          label="Ada Lovelace"
          placement="bottom-end"
          content={({ close }) => (
            <div className="person">
              <span className="profile__avatar" aria-hidden="true">
                AL
              </span>
              <div className="profile__who">
                <b>Ada Lovelace</b>
                <span className="profile__sub">Analytical Engines · London</span>
              </div>
              <Button
                size="sm"
                variant="surface"
                onClick={() => {
                  close();
                  toast("Message sent");
                }}
              >
                Message
              </Button>
            </div>
          )}
        >
          <button type="button" className="avatar-button" aria-label="Ada Lovelace">
            AL
          </button>
        </Popover>
      </div>
      <span className="hint">Mostrando: {applied.map(a => MEDIA.find(m => m.id === a)?.label).join(", ") || "nada"}</span>
    </div>
  );
}

// ---------------------------------------------------------------------------------------
// Panel lateral

const NAV = ["Home", "Projects", "Files", "Team", "Settings"];

/** Navegación desde la izquierda. */
export function DrawerNavDemo() {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState("Projects");
  return (
    <div className="stage col">
      <Button variant="surface" onClick={() => setOpen(true)}>
        Open menu
      </Button>
      <span className="hint">Página: {page}</span>
      <Drawer open={open} onOpenChange={setOpen} side="left" width={320} title="Mochi">
        <nav className="drawer-nav" aria-label="Main">
          {NAV.map(n => (
            <button
              key={n}
              type="button"
              className="drawer-nav__link"
              aria-current={n === page ? "page" : undefined}
              onClick={() => {
                setPage(n);
                setOpen(false);
              }}
            >
              {n}
            </button>
          ))}
        </nav>
      </Drawer>
    </div>
  );
}

/** Detalles desde la derecha, con acciones fijas abajo. */
export function DrawerDetailsDemo() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("Night Drive");
  const [draft, setDraft] = useState(name);
  const [notes, setNotes] = useState(true);
  return (
    <div className="stage col">
      <Button
        onClick={() => {
          setDraft(name);
          setOpen(true);
        }}
      >
        Edit details
      </Button>
      <span className="hint">Nombre: {name}</span>
      <Drawer
        open={open}
        onOpenChange={setOpen}
        title="Project details"
        description="Changes are shared with everyone on the project."
        actions={
          <>
            <Button variant="surface" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                setName(draft.trim() || name);
                setOpen(false);
                toast("Details saved");
              }}
            >
              Save
            </Button>
          </>
        }
      >
        <div className="setting-form">
          <TextField label="Name" value={draft} onValueChange={setDraft} />
          <TextField label="Artist" defaultValue="Soft Machines" />
          <label className="setting-row">
            <span>Show notes to the team</span>
            <Switch size="sm" checked={notes} onCheckedChange={setNotes} aria-label="Show notes to the team" />
          </label>
          {ACTIVITY.map(a => (
            <p key={a} className="drawer-note">
              {a}
            </p>
          ))}
        </div>
      </Drawer>
    </div>
  );
}

// ---------------------------------------------------------------------------------------
// Lista que se reordena

const TRACKS = [
  { id: "t1", title: "Night Drive", time: "3:12" },
  { id: "t2", title: "Glass Harbour", time: "4:05" },
  { id: "t3", title: "Paper Moons", time: "2:48" },
  { id: "t4", title: "Afterglow", time: "3:37" },
  { id: "t5", title: "Soft Machines", time: "5:01" },
];

export function ReorderDemo() {
  const [tracks, setTracks] = useState(TRACKS);
  return (
    <div className="stage col form">
      <ReorderList
        aria-label="Playlist"
        items={tracks}
        getKey={t => t.id}
        getLabel={t => t.title}
        onReorder={setTracks}
        renderItem={(t, { handle }) => (
          <div className="track">
            {handle}
            <span className="track__title">{t.title}</span>
            <span className="track__time">{t.time}</span>
          </div>
        )}
      />
      <div className="row">
        <Button variant="surface" size="sm" onClick={() => setTracks(t => [...t].sort((a, b) => a.title.localeCompare(b.title)))}>
          Sort A–Z
        </Button>
        <Button variant="surface" size="sm" onClick={() => setTracks(TRACKS)}>
          Reset
        </Button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------
// Campo de varias líneas, botones que se marcan, etiqueta de estado y avatar

const REASONS = [
  { value: "data", label: "Wrong data" },
  { value: "faces", label: "Faces" },
  { value: "colors", label: "Colours" },
];

const LONG_NOTE =
  "The score in the top corner is from last season, so please swap it for this week's result. " +
  "The second player from the left is cropped at the shoulder; there is more room on the right. " +
  "The club green looks too yellow next to the badge: use the one from the kit guide. " +
  "Everything else is ready to go once these are fixed.";

/** Campos de varias líneas: vacío, que crece al escribir; largo, que se desplaza; con error y desactivado. */
export function TextAreaDemo() {
  const [note, setNote] = useState("");
  return (
    <div className="stage col form">
      <TextArea
        label="Note"
        placeholder="What should change?"
        maxLength={1000}
        value={note}
        onValueChange={setNote}
        description={`Optional · ${note.length}/1000`}
      />
      <TextArea label="Long note" defaultValue={LONG_NOTE} maxRows={4} />
      <TextArea label="Reason" minRows={2} error="Tell the designer what to change" />
      <TextArea label="Archived note" minRows={2} disabled defaultValue="This design was approved on 12 May." />
    </div>
  );
}

/** Lo que pide la revisión de un diseño: motivos que se marcan, una nota y los dos botones. */
export function ReviewDialogDemo() {
  const [open, setOpen] = useState(false);
  const [reasons, setReasons] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(false);
  const origin = useRef<HTMLButtonElement>(null);
  const send = useButtonStatus(() => wait(900));
  const missing = sent && reasons.length === 0 && note.trim() === "";
  return (
    <div className="stage">
      <Button ref={origin} variant="surface" onClick={() => setOpen(true)}>
        Request changes
      </Button>
      <Dialog
        open={open}
        onOpenChange={o => {
          setOpen(o);
          if (!o) setSent(false);
        }}
        origin={origin}
        title="Request changes"
        description="The designer gets your reasons and note."
        actions={
          <div className="full-demo__row">
            <Button variant="surface" fullWidth onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              fullWidth
              status={send.status}
              onClick={() => {
                setSent(true);
                if (reasons.length === 0 && note.trim() === "") return;
                send.run().then(() => {
                  setOpen(false);
                  setReasons([]);
                  setNote("");
                  setSent(false);
                  toast("Changes requested");
                });
              }}
            >
              Send
            </Button>
          </div>
        }
      >
        <div className="stack">
          <ToggleGroup label="What needs changing?" options={REASONS} value={reasons} onValueChange={setReasons} error={missing ? "Choose a reason or write a note" : undefined} />
          <TextArea label="Note" maxLength={1000} value={note} onValueChange={setNote} description="Optional" error={missing ? true : undefined} />
        </div>
      </Dialog>
    </div>
  );
}

/** Motivos de la revisión y filtros: ninguno, uno o varios. */
export function ToggleGroupDemo() {
  const [reasons, setReasons] = useState<string[]>(["faces"]);
  return (
    <div className="stage col form">
      <ToggleGroup label="What needs changing?" description="Choose as many as you like." options={REASONS} value={reasons} onValueChange={setReasons} />
      <ToggleGroup
        label="Show"
        size="sm"
        defaultValue={["pending"]}
        options={[
          { value: "pending", label: "Pending" },
          { value: "changes", label: "Changes" },
          { value: "approved", label: "Approved" },
          { value: "archived", label: "Archived", disabled: true },
        ]}
      />
    </div>
  );
}

/** En un formulario: viaja un valor por cada botón marcado, y al reiniciar vuelven a como empezaron. */
export function ToggleFormDemo() {
  const [sent, setSent] = useState<string | null>(null);
  return (
    <form
      className="stage col form"
      onSubmit={e => {
        e.preventDefault();
        setSent(new FormData(e.currentTarget).getAll("topics").join(", ") || "nothing");
      }}
      onReset={() => setSent(null)}
    >
      <ToggleGroup
        label="Topics"
        name="topics"
        defaultValue={["match"]}
        options={[
          { value: "match", label: "Match day" },
          { value: "signings", label: "Signings" },
          { value: "academy", label: "Academy" },
          { value: "shop", label: "Shop" },
        ]}
      />
      <div className="row">
        <Button type="submit" size="sm">
          Send
        </Button>
        <Button type="reset" variant="surface" size="sm">
          Reset
        </Button>
      </div>
      <span className="hint" data-testid="toggle-form-out">
        {sent === null ? "Not sent yet" : `Sent: ${sent}`}
      </span>
    </form>
  );
}

const STATUSES = [
  { label: "Pending", variant: "surface" },
  { label: "Changes", variant: "danger" },
  { label: "Approved", variant: "accent" },
] as const;

/** Los tonos y una etiqueta que cambia de estado: cambia de ancho y el tono nuevo crece desde el centro. */
export function BadgeDemo() {
  const [i, setI] = useState(0);
  const st = STATUSES[i]!;
  return (
    <div className="stage col">
      <div className="row">
        <Badge>Pending</Badge>
        <Badge variant="danger">Changes</Badge>
        <Badge variant="accent">Approved</Badge>
        <Badge variant="solid">Draft</Badge>
      </div>
      <div className="row">
        <Badge variant={st.variant} data-testid="badge-live">
          {st.label}
        </Badge>
        <Button variant="surface" size="sm" onClick={() => setI((i + 1) % STATUSES.length)}>
          Next state
        </Button>
      </div>
    </div>
  );
}

// retratos dibujados (sin red): un degradado de fondo, la cabeza y los hombros
const portrait = (a: string, b: string, skin: string) =>
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="80" height="80" fill="url(#g)"/><circle cx="40" cy="33" r="14" fill="${skin}"/><path d="M13 80c2-16 13-25 27-25s25 9 27 25z" fill="#2b2925"/></svg>`,
  );
export const PHOTOS = [portrait("#cfe0bd", "#7fa35f", "#f1d9c4"), portrait("#f3d3c9", "#c9776a", "#c8956f"), portrait("#d9d4ea", "#8a7fb5", "#e9c7a6")];
// una imagen que no se puede leer: falla sin pedir nada a la red
export const BROKEN_PHOTO = "data:image/png;base64,AAAA";

/** Tamaños, sin foto y con una foto que falla: quedan las iniciales. La lenta entra con un fundido. */
export function AvatarDemo() {
  const [late, setLate] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <div className="stage col">
      <div className="row">
        <Avatar name="Ada Lovelace" src={PHOTOS[0]} size="lg" />
        <Avatar name="Grace Hopper" src={PHOTOS[1]} />
        <Avatar name="Katherine Johnson" src={PHOTOS[2]} size="sm" />
      </div>
      <div className="row">
        <Avatar name="Linus Torvalds" size="lg" />
        <Avatar name="Margaret Hamilton" src={BROKEN_PHOTO} />
        <Avatar name="Álvaro" size="sm" />
      </div>
      <div className="row">
        <Avatar name="Hedy Lamarr" src={late} data-testid="avatar-late" />
        <Button
          variant="surface"
          size="sm"
          onClick={() => {
            setLate(null);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => setLate(PHOTOS[(Math.random() * 3) | 0]!), 700);
          }}
        >
          Load photo
        </Button>
      </div>
    </div>
  );
}

const VOTES = [
  { name: "Ada Lovelace", photo: PHOTOS[0], vote: "Approved" },
  { name: "Grace Hopper", photo: PHOTOS[1], vote: "Changes" },
  { name: "Linus Torvalds", photo: null, vote: "Pending" },
] as const;

/** Quién ha votado: avatar (decorativo, con el nombre al lado) y etiqueta de estado. */
export function VotesDemo() {
  return (
    <ul className="votes" aria-label="Votes">
      {VOTES.map(v => (
        <li key={v.name} className="votes__row">
          <Avatar name={v.name} src={v.photo} size="sm" alt="" />
          <span className="votes__name">{v.name}</span>
          <Badge variant={v.vote === "Approved" ? "accent" : v.vote === "Changes" ? "danger" : "surface"}>{v.vote}</Badge>
        </li>
      ))}
    </ul>
  );
}

// ---------------------------------------------------------------------------------------
// Navegación inferior y cabecera de la ventana

const TABS: BottomNavItem[] = [
  { href: "#feed", label: "Feed", icon: <CheckCircleIcon />, count: 3, countLabel: "3 to review" },
  { href: "#designs", label: "Designs", icon: <FileIcon /> },
  { href: "#search", label: "Search", icon: <SearchIcon /> },
  { href: "#team", label: "Team", icon: <UserPlusIcon /> },
];

/** Un enlace que no navega (en el sitio de pruebas cambiaría de página): marca su opción. Hace de `Link`. */
function useDemoLink(go: (href: string) => void) {
  return useMemo(
    () =>
      forwardRef<HTMLAnchorElement, AnchorHTMLAttributes<HTMLAnchorElement>>(function DemoLink({ href, onClick, ...rest }, ref) {
        return (
          <a
            ref={ref}
            href={href}
            {...rest}
            onClick={e => {
              e.preventDefault();
              if (href) go(href);
              onClick?.(e);
            }}
          />
        );
      }),
    [go],
  );
}

/** Dentro de un marco de móvil: el indicador viaja a la opción pulsada; «None» quita la actual. */
export function BottomNavDemo({ variant = "indicator" }: { variant?: "indicator" | "bubble" }) {
  const [current, setCurrent] = useState<string | null>("#feed");
  const Link = useDemoLink(setCurrent);
  return (
    <div className="stage col">
      <div className="phone" data-variant={variant}>
        <div className="phone__screen">
          <span className="hint">{current ? `Page: ${current.slice(1)}` : "A page outside the tabs"}</span>
        </div>
        <BottomNav
          aria-label={variant === "bubble" ? "Main (bubble)" : "Main"}
          items={TABS}
          current={current}
          as={Link}
          variant={variant}
          placement="inline"
          action={
            <Button size="lg" iconOnly aria-label="Create" onClick={() => toast("Create")}>
              <PlusIcon size={22} />
            </Button>
          }
        />
      </div>
      <Button variant="surface" size="sm" onClick={() => setCurrent(null)}>
        None
      </Button>
    </div>
  );
}

/** La ficha de un diseño: un menú «…» y la X en la cabecera; sin botones abajo. */
export function DialogHeaderDemo() {
  const [open, setOpen] = useState(false);
  const origin = useRef<HTMLButtonElement>(null);
  const items = useProjectActions(() => {
    setOpen(false);
    toast("Design deleted");
  });
  return (
    <div className="stage">
      <Button ref={origin} variant="surface" onClick={() => setOpen(true)}>
        Open design
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        origin={origin}
        title="Night Drive cover"
        description="Uploaded by Ada · 2 hours ago"
        showClose
        headerActions={
          <Menu items={items} placement="bottom-end">
            <Button variant="surface" size="sm" iconOnly aria-label="Design actions">
              <MoreIcon size={20} />
            </Button>
          </Menu>
        }
      >
        <div className="design-art" aria-hidden="true" />
      </Dialog>
    </div>
  );
}
