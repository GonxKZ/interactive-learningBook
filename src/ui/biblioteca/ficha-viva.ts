/**
 * Escribe al lado del mapa lo que se sabe de una obra o de una pregunta. Todo lo que se puede pulsar lleva
 * `data-obra` o `data-pregunta`, y el mapa atiende esos clics.
 */
import type {
  Asunto,
  CapituloNombrado,
  FichaDeObra,
  FichaDePregunta,
  FichaDeSeleccion,
  ObraNombrada,
  PasoDeFicha,
  UsoEnCapitulo,
} from '#aplicacion/biblioteca/mapa/ficha.ts';
import { cifra, cuantasObras } from '#aplicacion/biblioteca/nombres.ts';
import { direccionDe } from '#aplicacion/direcciones.ts';
import type { Intervalo } from '#dominio/hipergrafo/hipergrafo.ts';
import { conMarcado, nodo } from './nodos.ts';

export interface EntornoDeFicha {
  readonly base: string;
  /** Un paso vacío, con las mismas piezas que los que dibuja la construcción. */
  readonly molde: HTMLTemplateElement;
}

/** Con más, la lista empieza plegada. */
const RELACIONADAS_A_LA_VISTA = 5;
/** Una obra puede usarse en decenas de capítulos: los que pasen de aquí van plegados. */
const CAPITULOS_A_LA_VISTA = 3;

function boton(
  clase: string,
  dato: 'obra' | 'pregunta',
  valor: string,
  ...dentro: readonly (Node | string)[]
) {
  const elemento = nodo('button', clase, ...dentro);
  elemento.type = 'button';
  elemento.dataset[dato] = valor;
  return elemento;
}

function enlace(clase: string, href: string, texto: string): HTMLAnchorElement {
  const elemento = nodo('a', clase, texto);
  elemento.href = href;
  return elemento;
}

const botonDeObra = ({ id, anio, titulo }: ObraNombrada): HTMLButtonElement =>
  boton(
    'mapa__otra',
    'obra',
    id,
    nodo('span', 'mapa__otra-anio', String(anio)),
    nodo('span', 'mapa__otra-titulo', titulo),
  );

function plegar(resumen: string, dentro: Node): HTMLDetailsElement {
  return nodo('details', 'mapa__plegado', nodo('summary', '', resumen), dentro);
}

/** Rellena el molde de un paso, igual que `PasoDelMapa.astro`. */
function escribirPaso({ molde, base }: EntornoDeFicha, paso: Omit<PasoDeFicha, 'marca'>, fila: number): Node {
  const copia = document.importNode(molde.content, true);
  const elemento = copia.querySelector<HTMLElement>('.paso');
  elemento?.style.setProperty('--fila', String(fila));
  const poner = (clase: string, texto: string): void => {
    const sitio = copia.querySelector<HTMLElement>(`.${clase}`);
    if (sitio === null) return;
    sitio.textContent = texto;
    sitio.hidden = texto === '';
  };
  const { obra, anio, porQue, ramas } = paso;
  poner('paso__anio', String(anio));
  poner('paso__titulo', obra.titulo);
  copia.querySelector('.paso__titulo')?.setAttribute('href', direccionDe(`recurso:${obra.id}`, base));
  poner('paso__autores', obra.autores);
  poner('paso__publicada', obra.anio === anio ? '' : `Publicada en ${String(obra.anio)}`);
  poner('paso__porque', porQue ?? '');
  const otras = copia.querySelector<HTMLElement>('.paso__ramas');
  if (otras !== null && ramas.length > 0) {
    for (const sentido of ['antes', 'despues'] as const) {
      const suyas = ramas.filter((rama) => rama.sentido === sentido);
      if (suyas.length === 0) continue;
      otras.append(
        nodo('p', 'paso__ramas-titulo', sentido === 'antes' ? 'También viene de' : 'También llevó a'),
        ...suyas.map((rama) => botonDeObra(rama.obra)),
      );
    }
    otras.hidden = false;
  }
  return copia;
}

const nombreDelCapitulo = ({ id, numero, titulo, escrito }: CapituloNombrado, base: string): Node => {
  const nombre = `${numero} ${titulo}`;
  return escrito
    ? enlace('mapa__capitulo-nombre', direccionDe(`capitulo:${id}`, base), nombre)
    : nodo('span', 'mapa__capitulo-nombre', nombre);
};

function usos(capitulos: readonly UsoEnCapitulo[], base: string): readonly Node[] {
  if (capitulos.length === 0) return [];
  const lista = (unos: readonly UsoEnCapitulo[]): HTMLUListElement =>
    nodo(
      'ul',
      'mapa__capitulos',
      ...unos.map((uso) =>
        nodo(
          'li',
          '',
          nombreDelCapitulo(uso, base),
          boton('mapa__pregunta', 'pregunta', uso.id, nodo('span', '', ...conMarcado(uso.pregunta))),
        ),
      ),
    );
  const resto = capitulos.slice(CAPITULOS_A_LA_VISTA);
  return [
    nodo(
      'h4',
      'mapa__rotulo',
      capitulos.length === 1 ? 'El capítulo que la usa' : 'Los capítulos que la usan',
    ),
    lista(capitulos.slice(0, CAPITULOS_A_LA_VISTA)),
    ...(resto.length === 0
      ? []
      : [plegar(resto.length === 1 ? 'Y otro más' : `Y otros ${cifra(resto.length)}`, lista(resto))]),
  ];
}

function grupo(titulo: string, obras: readonly ObraNombrada[], plegado = false): readonly Node[] {
  if (obras.length === 0) return [];
  const lista = nodo('ul', 'mapa__otras', ...obras.map((obra) => nodo('li', '', botonDeObra(obra))));
  return plegado
    ? [plegar(`${titulo} (${cifra(obras.length)})`, lista)]
    : [nodo('h4', 'mapa__rotulo', titulo), lista];
}

/** Lo que va antes y después en el mismo asunto, dicho de forma que no parezca una respuesta. */
function deUnAsunto({ nombre, antes, despues }: Asunto): readonly Node[] {
  const vecina = (cuando: string, obra: ObraNombrada | null): readonly Node[] =>
    obra === null ? [] : [nodo('li', '', nodo('span', 'mapa__cuando', cuando), botonDeObra(obra))];
  return [
    nodo('h4', 'mapa__rotulo', nombre),
    nodo('ul', 'mapa__otras', ...vecina('Antes', antes), ...vecina('Después', despues)),
    nodo('p', 'mapa__aparte', 'Van seguidas en el tiempo. No quiere decir que una respondiera a la otra.'),
  ];
}

export interface CabezaDeObra {
  readonly lugar: number;
  readonly de: number;
  /** Cómo se llama el botón que deja de mirar la obra. */
  readonly cerrar: string;
}

function mandosDeObra(anio: number, { lugar, de, cerrar }: CabezaDeObra): HTMLElement {
  const mando = (rumbo: string, signo: string, nombre: string, puede: boolean): HTMLButtonElement => {
    const elemento = nodo('button', 'mapa__paso-a', signo);
    elemento.type = 'button';
    elemento.dataset['rumbo'] = rumbo;
    elemento.ariaLabel = nombre;
    elemento.disabled = !puede;
    return elemento;
  };
  const quitar = nodo('button', 'mapa__cerrar', cerrar);
  quitar.type = 'button';
  quitar.dataset['cerrar'] = '';
  return nodo(
    'div',
    'mapa__ficha-mandos',
    mando('izquierda', '‹', `La anterior de ${String(anio)}`, lugar > 1),
    nodo(
      'span',
      '',
      de === 1 ? `La única de ${String(anio)}` : `${cifra(lugar)} de las ${cifra(de)} de ${String(anio)}`,
    ),
    mando('derecha', '›', `La siguiente de ${String(anio)}`, lugar < de),
    quitar,
  );
}

function titular(...contenido: readonly (Node | string)[]): HTMLHeadingElement {
  const titulo = nodo('h3', 'mapa__ficha-titulo', ...contenido);
  titulo.tabIndex = -1;
  return titulo;
}

const listaDePasos = (pasos: readonly Node[]): HTMLOListElement => {
  const lista = nodo('ol', 'mapa__pasos', ...pasos);
  lista.reversed = true;
  lista.dataset['pasos'] = '';
  return lista;
};

export function escribirFichaDeObra(
  entorno: EntornoDeFicha,
  { obra, deOtroAnio, pasos, asuntos, capitulos, antes, despues, relacionadas }: FichaDeObra,
  cabeza: CabezaDeObra,
): readonly Node[] {
  const { base } = entorno;
  const primero = pasos.at(-1);
  const ultimo = pasos[0];
  return [
    mandosDeObra(obra.anio, cabeza),
    titular(enlace('', direccionDe(`recurso:${obra.id}`, base), obra.titulo)),
    nodo(
      'p',
      'mapa__ficha-autores',
      [obra.autores, String(obra.anio)].filter((dato) => dato !== '').join(', '),
    ),
    ...deOtroAnio.map(({ anio, titulo }) =>
      nodo('p', 'mapa__otro-anio', `Aquí cuenta también lo de ${String(anio)}: ${titulo}.`),
    ),
    ...usos(capitulos, base),
    ...(primero === undefined || ultimo === undefined
      ? []
      : [
          nodo(
            'h4',
            'mapa__rotulo',
            `De ${String(primero.anio)} a ${String(ultimo.anio)}, de respuesta en respuesta`,
          ),
          listaDePasos(pasos.map((paso) => escribirPaso(entorno, paso, paso.marca.y))),
        ]),
    ...asuntos.flatMap(deUnAsunto),
    ...grupo('Conviene leer antes', antes),
    ...grupo('Prepara para leer', despues, despues.length > RELACIONADAS_A_LA_VISTA),
    ...grupo('Van con ella', relacionadas, pasos.length > 0 || relacionadas.length > RELACIONADAS_A_LA_VISTA),
  ];
}

export function escribirFichaDePregunta(
  entorno: EntornoDeFicha,
  { capitulo, fuentes, lecturas }: FichaDePregunta,
): readonly Node[] {
  const quitar = nodo('button', 'mapa__cerrar', 'Quitar la pregunta');
  quitar.type = 'button';
  quitar.dataset['cerrar'] = '';
  const mas =
    lecturas === 0
      ? []
      : [
          nodo(
            'p',
            'mapa__mas',
            lecturas === 1
              ? 'Otra más, para seguir leyendo, está en la lista de abajo.'
              : `Otras ${cifra(lecturas)}, para seguir leyendo, están en la lista de abajo.`,
          ),
        ];
  return [
    nodo('div', 'mapa__ficha-mandos', nombreDelCapitulo(capitulo, entorno.base), quitar),
    titular(...conMarcado(capitulo.pregunta)),
    nodo(
      'h4',
      'mapa__rotulo',
      fuentes.length === 1
        ? 'La obra en la que se apoya'
        : `Las ${cifra(fuentes.length)} obras en las que se apoya`,
    ),
    listaDePasos(
      fuentes.map(({ obra, hoja }) =>
        escribirPaso(entorno, { obra, anio: obra.anio, porQue: null, ramas: [] }, hoja.y),
      ),
    ),
    ...mas,
  ];
}

/** Lo que se cuenta de las obras que deja el filtro. Cuántas son lo sabe quien filtra. */
export function escribirFichaDeSeleccion(
  entorno: EntornoDeFicha,
  { pasos, otras }: FichaDeSeleccion,
  cuantas: number,
  anios: Intervalo | null,
): readonly Node[] {
  const cuando =
    anios === null
      ? ''
      : anios.desde === anios.hasta
        ? ` de ${String(anios.desde)}`
        : ` de ${String(anios.desde)} a ${String(anios.hasta)}`;
  const titulo = titular(`${cuantasObras(cuantas)}${cuando}`);
  if (pasos.length === 0) {
    return [titulo, nodo('p', 'mapa__mas', 'Todavía no está contado si alguna de ellas respondió a otra.')];
  }
  return [
    titulo,
    nodo('h4', 'mapa__rotulo', 'La cadena de respuestas más larga entre ellas'),
    listaDePasos(pasos.map((paso) => escribirPaso(entorno, paso, paso.marca.y))),
    ...grupo('Otras que respondieron a una anterior', otras, true),
  ];
}
