// Páginas del sitio de pruebas: una por componente, con sus demos y lo que conviene probar.
import type { ReactNode } from "react";
import { MorphBox, SearchField, SearchIcon, Swap, TextField } from "../src/index.js";
import { useState } from "react";
import {
  BottomNavDemo,
  DialogHeaderDemo,
  AvatarDemo,
  BadgeDemo,
  ReviewDialogDemo,
  TextAreaDemo,
  ToggleFormDemo,
  ToggleGroupDemo,
  VotesDemo,
  ButtonDemo,
  FullWidthDemo,
  LinkButtonDemo,
  ChartDemo,
  CheckboxDemo,
  ChoiceFormDemo,
  DrawerDetailsDemo,
  DrawerNavDemo,
  PopoverDemo,
  ReorderDemo,
  ProgressStatesDemo,
  RadioDemo,
  SkeletonShapesDemo,
  SkeletonSwapDemo,
  UploadDemo,
  AccordionFaqDemo,
  AccordionSettingsDemo,
  AutoHeightDemo,
  CollapsibleDemo,
  ContextMenuDemo,
  PresenceDemo,
  PresenceGroupDemo,
  TabsDemo,
  DeleteDialogDemo,
  MenuDemo,
  MenuEdgesDemo,
  RenameDialogDemo,
  SheetDemo,
  SelectFormDemo,
  SelectPillDemo,
  TooltipDemo,
  TooltipSidesDemo,
  PaletteDemo,
  PlayerDemo,
  SegmentedDemo,
  RelabelDemo,
  SearchDemo,
  SignUpDemo,
  SliderDemo,
  SwitchDemo,
  ToastDemo,
  ToastErrorDemo,
  ToastTextDemo,
} from "./demos.js";

export interface Section {
  title: string;
  /** Qué probar, en una frase. */
  hint?: string;
  wide?: boolean;
  render: (ctx: PageContext) => ReactNode;
}
export interface PageContext {
  openPalette: (open: boolean) => void;
}
export interface Page {
  id: string;
  name: string;
  group: string;
  summary: string;
  /** Lo que se importa para usarlo. */
  imports?: string;
  isNew?: boolean;
  /** Demo de la portada. */
  overview?: (ctx: PageContext) => ReactNode;
  sections: Section[];
}

function MorphDemo() {
  const steps = ["Hello", "A longer label", "✓"];
  const [i, setI] = useState(0);
  return (
    <div className="stage col">
      <MorphBox as="button" type="button" contentKey={i} padding={i === 2 ? "0" : "0 22px"} height={48} width={i === 2 ? 48 : undefined} pressScale={0.965} onClick={() => setI((i + 1) % steps.length)}>
        {steps[i]}
      </MorphBox>
      <span className="hint">
        Swap solo: <Swap id={i}>{["uno", "dos", "tres"][i]}</Swap>
      </span>
    </div>
  );
}

function FieldStates() {
  return (
    <div className="stage col form">
      <TextField label="Name" defaultValue="Ada Lovelace" />
      <TextField label="Search" icon={<SearchIcon size={20} />} placeholder="Projects, people…" />
      <TextField label="Username" defaultValue="ada" valid description="This name is available" />
      <TextField label="Email" defaultValue="ada@" error="Enter a valid email address" />
      <TextField label="Company" disabled defaultValue="Analytical Engines Ltd." />
    </div>
  );
}

export const PAGES: Page[] = [
  {
    id: "button",
    name: "Button",
    group: "Acciones",
    summary: "Normal → cargando (se encoge a círculo) → hecho (el check se dibuja). useButtonStatus lo gestiona solo.",
    imports: "Button, LinkButton, useButtonStatus",
    overview: () => <ButtonDemo />,
    sections: [
      { title: "Estados", hint: "Pulsa «Get started» o «Save»: cargan, terminan y vuelven.", render: () => <ButtonDemo /> },
      { title: "Rótulo", hint: "Si cambia lo que dice, el texto se funde y el ancho lo sigue; una cifra cambia en su sitio.", render: () => <RelabelDemo /> },
      { title: "Enlaces", hint: "LinkButton lleva a otra página: la misma forma, pero es un enlace (se abre en otra pestaña, se sigue con Enter).", render: () => <LinkButtonDemo /> },
      { title: "A todo el ancho", hint: "fullWidth: los dos de arriba se reparten la fila. Pulsa «Save»: encoge a círculo sin mover nada y vuelve a ocupar el ancho. Prueba a estrechar la ventana.", render: () => <FullWidthDemo /> },
    ],
  },
  {
    id: "menu",
    name: "Menu",
    group: "Acciones",
    isNew: true,
    summary: "El botón «…» se transforma en el menú y vuelve a ser botón al cerrar. También con clic derecho o pulsación larga, creciendo desde el punto. Se coloca solo para no salirse de la ventana.",
    imports: "Menu, ContextMenu",
    overview: () => <MenuDemo />,
    sections: [
      { title: "Botón", hint: "Ábrelo con clic o con Enter y muévete con flechas o escribiendo la inicial. «Delete» abre la confirmación desde el mismo botón.", render: () => <MenuDemo /> },
      { title: "Contextual", hint: "En el móvil, mantén el dedo medio segundo.", render: () => <ContextMenuDemo /> },
      { title: "Colocación", hint: "Cada uno prefiere un lado; si no cabe, se da la vuelta. Prueba a hacer la ventana pequeña.", render: () => <MenuEdgesDemo /> },
    ],
  },
  {
    id: "select",
    name: "Select",
    group: "Controles",
    isNew: true,
    summary: "El campo se transforma en la lista de opciones y el valor nuevo entra con desenfoque. En el móvil abre el selector nativo del sistema.",
    imports: "Select",
    overview: () => <SelectFormDemo />,
    sections: [
      { title: "Formulario", hint: "Ábrelo con clic, con flechas o escribiendo la inicial de un país. Enter elige, Esc cierra sin cambiar.", render: () => <SelectFormDemo /> },
      { title: "Compacto", hint: "Para barras de herramientas: la píldora cambia de ancho con la opción.", render: () => <SelectPillDemo /> },
    ],
  },
  {
    id: "switch",
    name: "Switch",
    group: "Controles",
    summary: "Interruptor cuya bolita se estira al cambiar: cada borde va en su propio muelle.",
    imports: "Switch",
    overview: () => <SwitchDemo />,
    sections: [{ title: "Tamaños", hint: "Mantenlo pulsado: la bolita se alarga hacia donde va a ir.", render: () => <SwitchDemo /> }],
  },
  {
    id: "checkbox",
    name: "Checkbox y radio",
    group: "Controles",
    isNew: true,
    summary: "Casilla y botones de opción: al marcar, el tono negro crece desde el centro y el check se dibuja; el estado mixto es una raya en la que se transforma el check. La etiqueta también marca.",
    imports: "Checkbox, RadioGroup",
    overview: () => <CheckboxDemo />,
    sections: [
      { title: "Casillas", hint: "Marca y desmarca las de dentro: «Back up everything» pasa a mixto. Espacio marca; Enter no.", render: () => <CheckboxDemo /> },
      { title: "Opciones", hint: "Entra con Tab y muévete con las flechas: eligen al moverse y se saltan la desactivada.", render: () => <RadioDemo /> },
      { title: "Formulario", hint: "Pulsa «Subscribe» sin elegir nada: salen los errores y el foco va al primero. Lo elegido viaja en el formulario.", render: () => <ChoiceFormDemo /> },
    ],
  },
  {
    id: "segmented",
    name: "Segmented control",
    group: "Controles",
    summary: "Pestañas con indicador líquido; las etiquetas cambian de color justo por donde pasa.",
    imports: "SegmentedControl",
    overview: () => <SegmentedDemo />,
    sections: [{ title: "Ejemplo", hint: "Salta de «Day» a «Month»: el indicador se estira por el camino. También con flechas.", render: () => <SegmentedDemo /> }],
  },
  {
    id: "slider",
    name: "Slider",
    group: "Controles",
    summary: "Manipulación directa; al pasarte del límite se estira y al soltar vuelve con su velocidad.",
    imports: "Slider, VolumeIcon",
    overview: () => <SliderDemo />,
    sections: [{ title: "Volumen", render: () => <SliderDemo /> }],
  },
  {
    id: "text-field",
    name: "Text field",
    group: "Controles",
    isNew: true,
    summary: "La etiqueta sube al escribir, el anillo marca foco y error, el mensaje entra con desenfoque y «correcto» dibuja un check.",
    imports: "TextField",
    overview: () => <SignUpDemo />,
    sections: [
      { title: "Formulario", hint: "Escribe un correo a medias y sal del campo, o envía vacío: el error aparece y el foco va al primer campo mal.", render: () => <SignUpDemo /> },
      { title: "Estados", hint: "Relleno, con icono, correcto, con error y desactivado.", render: () => <FieldStates /> },
      {
        title: "Compacto",
        hint: "Para una barra de herramientas: la etiqueta no se ve, solo nombra el campo.",
        render: () => (
          <div className="stage col form">
            <TextField size="sm" type="search" label="Search projects" placeholder="Search" icon={<SearchIcon size={18} />} />
          </div>
        ),
      },
    ],
  },
  {
    id: "search-field",
    name: "Search field",
    group: "Controles",
    isNew: true,
    summary: "El buscador: un campo compacto con su lupa y un aspa para vaciarlo. Donde falta sitio es solo la lupa, y al tocarla el campo crece desde ella hasta llenar la fila mientras lo de al lado se aparta.",
    imports: "SearchField",
    overview: () => <SearchDemo />,
    sections: [
      { title: "Desde la lupa", hint: "Toca la lupa: el campo sale de ella y las pestañas se van. El aspa o Esc lo cierran.", render: () => <SearchDemo /> },
      { title: "Según el ancho", hint: "collapse=\"md\": por debajo de 768 px es una lupa; desde ahí, un campo más de la fila.", render: () => <SearchDemo collapse="md" /> },
      {
        title: "Siempre abierto",
        hint: "Sin collapse. El aspa sale al escribir.",
        render: () => (
          <div className="stage col form">
            <SearchField label="Search help" />
          </div>
        ),
      },
    ],
  },
  {
    id: "bottom-nav",
    name: "Bottom nav",
    group: "Navegación",
    isNew: true,
    summary: "La navegación inferior del móvil: una píldora con las secciones, y el indicador viaja a la actual estirándose como el de las pestañas. Admite contadores, ninguna actual y una acción aparte en círculo.",
    imports: "BottomNav",
    overview: () => <BottomNavDemo />,
    sections: [
      { title: "Indicador", hint: "Pulsa las opciones: el indicador viaja y el color cambia justo por donde pasa. «None» la deja sin actual (una pantalla que no es pestaña).", render: () => <BottomNavDemo /> },
      { title: "Burbuja", hint: "variant=\"bubble\": la actual, del tono de la píldora y levantada con sombra, con el icono en acento. Su tono se ajusta con --mochi-bottomnav-bubble.", render: () => <BottomNavDemo variant="bubble" /> },
    ],
  },
  {
    id: "text-area",
    name: "Text area",
    group: "Controles",
    isNew: true,
    summary: "El campo de texto de varias líneas: la misma etiqueta que sube, anillo y mensaje que TextField. Crece con el texto, con un muelle, hasta un máximo de líneas; a partir de ahí se desplaza por dentro.",
    imports: "TextArea",
    overview: () => <TextAreaDemo />,
    sections: [
      { title: "Estados", hint: "Escribe varias líneas en «Note»: la caja crece con cada una. «Long note» llega a su máximo (4 líneas) y se desplaza.", render: () => <TextAreaDemo /> },
      { title: "En una ventana", hint: "Lo que pide revisar un diseño: motivos, nota y dos botones a todo el ancho. Envía sin nada para ver el error.", render: () => <ReviewDialogDemo /> },
    ],
  },
  {
    id: "toggle-group",
    name: "Toggle group",
    group: "Controles",
    isNew: true,
    summary: "Botones que se marcan y desmarcan, con selección múltiple: al marcarlo, el tono marcado (negro en claro, blanco en oscuro) crece desde el centro y el check se dibuja delante del texto.",
    imports: "ToggleGroup",
    overview: () => <ToggleGroupDemo />,
    sections: [
      { title: "Motivos y filtros", hint: "Marca y desmarca: ninguno, uno o varios. Cada botón es un Tab; Espacio o Intro lo marca.", render: () => <ToggleGroupDemo /> },
      { title: "Formulario", hint: "«Send» enseña lo que viajaría; «Reset» los devuelve a como empezaron.", render: () => <ToggleFormDemo /> },
    ],
  },
  {
    id: "dialog",
    name: "Dialog y sheet",
    group: "Superposiciones",
    isNew: true,
    summary: "En pantallas anchas, una ventana que crece desde el botón que la abre y vuelve a él al cerrar. En móvil, una hoja que sube desde abajo y se cierra arrastrándola.",
    imports: "Dialog",
    overview: () => <DeleteDialogDemo />,
    sections: [
      { title: "Confirmación", hint: "Ábrela y ciérrala con Esc, con Cancel o pulsando fuera: vuelve al botón. Delete carga y cierra.", render: () => <DeleteDialogDemo /> },
      { title: "Formulario", hint: "El foco empieza en el campo; Tab no se sale de la ventana. Bórralo todo para ver el error.", render: () => <RenameDialogDemo /> },
      { title: "Hoja", hint: "Arrástrala hacia abajo por la parte de arriba: si la sueltas pronto vuelve, si la lanzas se cierra.", render: () => <SheetDemo /> },
      { title: "Cabecera con botones", hint: "headerActions y showClose: un menú «…» y la X a la derecha del título. El foco empieza en el contenido o en los botones de abajo; aquí no hay nada que enfocar, así que en la propia ventana, no en la X.", render: () => <DialogHeaderDemo /> },
    ],
  },
  {
    id: "popover",
    name: "Popover",
    group: "Superposiciones",
    isNew: true,
    summary: "Panel flotante con contenido libre: el botón se transforma en el panel y vuelve a él al cerrar. No tapa la página; en el móvil sale como una hoja desde abajo.",
    imports: "Popover",
    overview: () => <PopoverDemo />,
    sections: [
      { title: "Filtros y ficha", hint: "Ábrelo y sal con Tab: se cierra y el foco sigue por la página. Esc o un toque fuera también lo cierran.", render: () => <PopoverDemo /> },
    ],
  },
  {
    id: "drawer",
    name: "Drawer",
    group: "Superposiciones",
    isNew: true,
    summary: "Panel lateral de toda la altura que entra desde un borde. Se cierra arrastrándolo hacia su borde, con Esc, con la X o tocando fuera.",
    imports: "Drawer",
    overview: () => <DrawerDetailsDemo />,
    sections: [
      { title: "Navegación", hint: "Desde la izquierda. Arrástralo hacia la izquierda: si lo sueltas pronto vuelve, si lo lanzas se cierra.", render: () => <DrawerNavDemo /> },
      { title: "Detalles", hint: "Desde la derecha, con las acciones fijas abajo aunque el contenido se desplace.", render: () => <DrawerDetailsDemo /> },
    ],
  },
  {
    id: "tooltip",
    name: "Tooltip",
    group: "Superposiciones",
    isNew: true,
    summary: "Una etiqueta pequeña que sale del elemento al pasar el ratón por encima o al enfocarlo con el teclado. En pantallas táctiles no aparece.",
    imports: "Tooltip",
    overview: () => <TooltipDemo />,
    sections: [
      { title: "Barra de iconos", hint: "Pasa el ratón por el primero: espera medio segundo. Pasa al siguiente: sale al momento. También con Tab.", render: () => <TooltipDemo /> },
      { title: "Lados", hint: "Cada uno prefiere un lado; si no cabe, se da la vuelta.", render: () => <TooltipSidesDemo /> },
    ],
  },
  {
    id: "palette",
    name: "Command palette",
    group: "Superposiciones",
    summary: "Paleta ⌘K: filtra al escribir, el resaltado se desliza, Enter ejecuta, Esc cierra.",
    imports: "CommandPalette, CommandPaletteTrigger, useCommandK, Kbd",
    overview: ctx => <PaletteDemo setOpen={ctx.openPalette} />,
    sections: [{ title: "Disparadores", hint: "Escribe «sa» y pulsa Enter.", render: ctx => <PaletteDemo setOpen={ctx.openPalette} /> }],
  },
  {
    id: "toast",
    name: "Toast",
    group: "Superposiciones",
    summary: "Aviso en píldora; si llega otro, la píldora se transforma en el nuevo. Con un texto largo se parte en líneas, y los errores van en rojo.",
    imports: "Toaster, toast",
    overview: () => <ToastDemo />,
    sections: [
      { title: "Avisos", hint: "Pulsa los dos seguidos: el primero se transforma en el segundo.", render: () => <ToastDemo /> },
      { title: "Textos largos", hint: "Estrecha la ventana: el texto se parte en líneas. Pulsa uno largo y luego el corto.", render: () => <ToastTextDemo /> },
      { title: "Errores", hint: "Duran más. Pulsa varias veces el segundo: no se repite, se actualiza. Un aviso normal justo después de un error espera a que se haya podido leer.", render: () => <ToastErrorDemo /> },
    ],
  },
  {
    id: "player",
    name: "Media player",
    group: "Contenido",
    summary: "Island compacta que se abre en reproductor: play/pausa que se transforma y barra arrastrable.",
    imports: "MediaPlayer",
    overview: () => <PlayerDemo />,
    sections: [{ title: "Island", hint: "Pulsa la island para abrirla; arrastra la barra.", wide: true, render: () => <PlayerDemo /> }],
  },
  {
    id: "chart",
    name: "Chart card",
    group: "Contenido",
    summary: "La línea se dibuja sola; tooltip con puntero o flechas; la cifra cuenta hasta su valor.",
    imports: "ChartCard, LineChart",
    overview: () => <ChartDemo />,
    sections: [{ title: "Ingresos", hint: "Cambia de periodo y pasa el puntero por la línea.", wide: true, render: () => <ChartDemo /> }],
  },
  {
    id: "accordion",
    name: "Accordion y collapsible",
    group: "Contenido",
    isNew: true,
    summary: "Secciones que se abren: la altura crece con un muelle, la flecha gira y el contenido entra con desenfoque. Abrir una puede cerrar la otra en el mismo movimiento.",
    imports: "Accordion, AccordionItem, Collapsible",
    overview: () => <AccordionFaqDemo />,
    sections: [
      { title: "Una abierta", hint: "Abre otra pregunta: la anterior se cierra a la vez y la tarjeta cambia de tamaño en un solo movimiento. Flechas para ir entre cabeceras.", render: () => <AccordionFaqDemo /> },
      { title: "Varias abiertas", hint: "Escribe algo en «Team», ciérrala y vuelve a abrirla: lo escrito sigue ahí. «Billing» está desactivada.", render: () => <AccordionSettingsDemo /> },
      { title: "Suelto y plano", hint: "Dentro de un formulario, sin tarjeta. Prueba a buscar «Webhook» con Cmd+F: la sección se abre sola.", render: () => <CollapsibleDemo /> },
    ],
  },
  {
    id: "avatar",
    name: "Avatar",
    group: "Contenido",
    isNew: true,
    summary: "La foto de una persona en un círculo, en tres tamaños. Sin foto, o si no carga, sus iniciales; la foto que tarda entra con un fundido.",
    imports: "Avatar",
    overview: () => <AvatarDemo />,
    sections: [
      { title: "Tamaños y reserva", hint: "Arriba con foto; abajo sin foto y con una que falla. «Load photo» la trae con retraso: entra con un fundido.", render: () => <AvatarDemo /> },
      { title: "Quién ha votado", hint: "Con el nombre escrito al lado, el avatar es decorativo (alt=\"\"): el lector de pantalla no lo repite.", render: () => <VotesDemo /> },
    ],
  },
  {
    id: "tabs",
    name: "Tabs",
    group: "Contenido",
    isNew: true,
    summary: "Pestañas con su contenido: el panel sale hacia un lado y el nuevo entra desde el otro, en el sentido del indicador, y la altura se adapta.",
    imports: "Tabs",
    overview: () => <TabsDemo />,
    sections: [{ title: "Proyecto", hint: "Pasa de «Overview» a «Settings» y vuelve: el contenido se desliza en el sentido del indicador. También con flechas.", render: () => <TabsDemo /> }],
  },
  {
    id: "progress",
    name: "Progress",
    group: "Estado",
    isNew: true,
    summary: "Barra y anillo de progreso: el valor avanza con un muelle. Sin valor, un tramo recorre la barra estirándose como el indicador de las pestañas. Al terminar, el anillo se llena y se transforma en un check.",
    imports: "Progress, ProgressRing",
    overview: () => <UploadDemo />,
    sections: [
      { title: "Subida", hint: "Pulsa «Upload»: primero prepara (sin valor), luego avanza y el anillo acaba en check.", render: () => <UploadDemo /> },
      { title: "Estados", hint: "Indeterminado, con valor propio y terminado, en los dos tamaños.", render: () => <ProgressStatesDemo /> },
    ],
  },
  {
    id: "badge",
    name: "Badge",
    group: "Estado",
    isNew: true,
    summary: "Etiqueta de estado pequeña, que no se pulsa, con los tonos de Button. Si cambia de estado, cambia de ancho y el tono nuevo crece desde el centro.",
    imports: "Badge",
    overview: () => <BadgeDemo />,
    sections: [{ title: "Tonos y cambio", hint: "«Next state» pasa por pendiente, cambios y aprobado.", render: () => <BadgeDemo /> }],
  },
  {
    id: "skeleton",
    name: "Skeleton",
    group: "Estado",
    isNew: true,
    summary: "Huecos con la forma de lo que va a llegar y un brillo suave que los recorre. SkeletonSwap los funde en el contenido real con desenfoque y la altura se adapta.",
    imports: "Skeleton, SkeletonSwap",
    overview: () => <SkeletonSwapDemo />,
    sections: [
      { title: "Formas", hint: "Línea, círculo y bloque. Con «reducir movimiento» el brillo se detiene.", render: () => <SkeletonShapesDemo /> },
      { title: "Cambio a contenido", hint: "Pulsa «Reload»: el contenido vuelve a esqueleto y, al llegar, se funde y la tarjeta cambia de alto.", render: () => <SkeletonSwapDemo /> },
    ],
  },
  {
    id: "reorder",
    name: "Reorder list",
    group: "Contenido",
    isNew: true,
    summary: "Lista que se reordena arrastrando por el asa: la fila sigue al dedo, las demás se apartan y al soltar se asienta en su hueco. También con teclado.",
    imports: "ReorderList",
    overview: () => <ReorderDemo />,
    sections: [
      { title: "Lista", hint: "Arrastra por los seis puntos, o enfoca uno y usa Espacio y las flechas. «Sort A–Z» reordena desde fuera: también se anima.", render: () => <ReorderDemo /> },
    ],
  },
  {
    id: "motion",
    name: "Movimiento",
    group: "Base",
    isNew: true,
    summary: "Piezas para tus propias pantallas: Presence hace aparecer y desaparecer cualquier cosa, PresenceGroup lo hace con listas y AutoHeight ajusta una altura a su contenido.",
    imports: "Presence, PresenceGroup, AutoHeight",
    sections: [
      { title: "Presence", hint: "El aviso abre su hueco y los párrafos de alrededor se deslizan; al quitarlo, se va y el hueco se cierra.", render: () => <PresenceDemo /> },
      { title: "PresenceGroup", hint: "Añade y quita tareas: las filas no saltan, se abren y se cierran.", render: () => <PresenceGroupDemo /> },
      { title: "AutoHeight", hint: "La tarjeta crece y encoge con su texto.", render: () => <AutoHeightDemo /> },
    ],
  },
  {
    id: "morph",
    name: "MorphBox y Swap",
    group: "Base",
    summary: "Las piezas con las que están hechos los demás: una forma que ajusta tamaño y esquinas, y el cambio de contenido con desenfoque.",
    imports: "MorphBox, Swap",
    sections: [{ title: "Forma", hint: "Pulsa para pasar por tres contenidos distintos.", render: () => <MorphDemo /> }],
  },
];

export const GROUPS = ["Acciones", "Navegación", "Controles", "Superposiciones", "Contenido", "Estado", "Base"];
