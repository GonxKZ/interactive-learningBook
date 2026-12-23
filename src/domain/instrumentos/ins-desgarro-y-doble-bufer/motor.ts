/** Un monitor que lee una línea en cada turno y un programa que no para de cambiar lo que lee. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  ALTO,
  ANCHO,
  FIGURA,
  MANERAS,
  TURNOS_POR_IMAGEN,
  columnaDe,
  encargoDe,
  esDeLaFigura,
  usaPaginas,
} from './pantalla.ts';
import type { Manera } from './pantalla.ts';
import { examinar, raices, todas } from './piezas.ts';

export interface Configuracion {
  readonly manera: Manera;
  /** Las líneas enteras que el programa puede escribir en la tarjeta en un turno. */
  readonly rapidez: number;
  /** Los turnos que pasa con las cuentas del juego antes de empezar a dibujar cada imagen. */
  readonly cuentas: number;
}

/** Lo que ha leído el monitor en una línea: la columna de la figura, o `null` si aún no ha pasado por ella. */
export type Leida = number | null;

/** Lo que está haciendo el programa. */
export type Tarea = 'cuentas' | 'escribe' | 'espera';

export interface Imagen {
  readonly lineas: readonly Leida[];
  /** Cuántas líneas de la figura no están en la misma columna que la primera. */
  readonly corridas: number;
}

export interface Estado extends Configuracion {
  readonly turno: number;
  readonly tarea: Tarea;
  /** Los turnos que le quedan de cuentas. */
  readonly quedan: number;
  /** La imagen que está preparando, contando desde 1. La 0 estaba puesta al empezar. */
  readonly prepara: number;
  /** La línea por la que va escribiendo, y los bytes que ya ha gastado en ella. */
  readonly linea: number;
  readonly sobra: number;
  /** En cada línea de cada página, la columna de la figura. */
  readonly paginas: readonly [readonly number[], readonly number[]];
  /** La página que lee el monitor. */
  readonly seVe: 0 | 1;
  /** Se ha pedido el cambio y el monitor no ha acabado la imagen. */
  readonly pedida: boolean;
  /** Lo que lleva leído de la imagen de ahora. */
  readonly leyendo: readonly Leida[];
  /** La última imagen completa. */
  readonly ultima: Imagen | null;
  readonly imagenes: number;
  readonly partidas: number;
  /** Las imágenes que el programa ha dejado puestas. */
  readonly acabadas: number;
  readonly bytes: number;
  readonly parado: number;
}

export type Accion = { readonly tipo: 'turno' } | { readonly tipo: 'imagen' };

interface ConPiezas {
  readonly piezas: readonly IdPieza[];
}

/** Lo que ha hecho el programa en un turno. */
export type Labor =
  | { readonly que: 'cuentas'; readonly quedan: number }
  | { readonly que: 'escribe'; readonly primera: number; readonly ultima: number; readonly bytes: number }
  | { readonly que: 'espera' };

export type Suceso =
  | ({
      readonly tipo: 'turno';
      readonly labor: Labor;
      readonly manera: Manera;
      /** Ha dejado la imagen puesta, y cómo. */
      readonly acaba: 'puesta' | 'cambia' | 'pide' | null;
      /** La línea que ha leído el monitor, o `null` si está volviendo arriba. */
      readonly lee: number | null;
      /** Al volver arriba, si coge la página que le habían pedido. */
      readonly cogePagina: boolean;
      readonly cierra: { readonly corridas: number } | null;
    } & ConPiezas)
  | ({ readonly tipo: 'imagen'; readonly corridas: number; readonly turnos: number } & ConPiezas);

const entre = (valor: number, minimo: number, maximo: number): number =>
  Number.isFinite(valor) ? Math.min(maximo, Math.max(minimo, Math.trunc(valor))) : minimo;

const SIN_LEER: readonly Leida[] = Array.from({ length: ALTO }, () => null);

/** Por qué línea va la lectura, o `null` mientras el monitor vuelve arriba. */
export function haz({ turno }: Pick<Estado, 'turno'>): number | null {
  const linea = turno % TURNOS_POR_IMAGEN;
  return linea < ALTO ? linea : null;
}

function iniciar({ manera, rapidez, cuentas }: Configuracion): Estado {
  const puesta = Array.from({ length: ALTO }, () => columnaDe(0));
  const antes = entre(cuentas, 0, 20);
  return {
    manera,
    rapidez: entre(rapidez, 1, 12),
    cuentas: antes,
    turno: 0,
    tarea: antes === 0 ? 'escribe' : 'cuentas',
    quedan: antes,
    prepara: 1,
    linea: encargoDe(manera, 1).primera,
    sobra: 0,
    paginas: [puesta, puesta],
    seVe: 0,
    pedida: false,
    leyendo: SIN_LEER,
    ultima: null,
    imagenes: 0,
    partidas: 0,
    acabadas: 0,
    bytes: 0,
    parado: 0,
  };
}

/** La página en la que se dibuja. Con una sola, la que se ve. */
export const enLaQueEscribe = ({ manera, seVe }: Pick<Estado, 'manera' | 'seVe'>): 0 | 1 =>
  usaPaginas(manera) ? (seVe === 0 ? 1 : 0) : 0;

/** Se pone con la imagen siguiente. */
function otraImagen(estado: Estado): Estado {
  const prepara = estado.prepara + 1;
  return {
    ...estado,
    prepara,
    tarea: estado.cuentas === 0 ? 'escribe' : 'cuentas',
    quedan: estado.cuentas,
    linea: encargoDe(estado.manera, prepara).primera,
    sobra: 0,
  };
}

function acabar(estado: Estado): { readonly estado: Estado; readonly acaba: 'puesta' | 'cambia' | 'pide' } {
  if (estado.manera === 'paginas') {
    return { estado: { ...estado, tarea: 'espera', pedida: true }, acaba: 'pide' };
  }
  const hecha = { ...estado, acabadas: estado.acabadas + 1 };
  if (estado.manera === 'paginas-sin-esperar') {
    return { estado: otraImagen({ ...hecha, seVe: enLaQueEscribe(estado) }), acaba: 'cambia' };
  }
  return { estado: otraImagen(hecha), acaba: 'puesta' };
}

interface DelPrograma {
  readonly estado: Estado;
  readonly labor: Labor;
  readonly acaba: 'puesta' | 'cambia' | 'pide' | null;
}

function escribir(estado: Estado): DelPrograma {
  const encargo = encargoDe(estado.manera, estado.prepara);
  const puede = estado.sobra + estado.rapidez * ANCHO;
  const caben = Math.floor(puede / encargo.bytes);
  const primera = estado.linea;
  const ultima = Math.min(encargo.ultima, primera + caben - 1);
  const cuantas = ultima - primera + 1;
  const pagina = enLaQueEscribe(estado);
  const columna = columnaDe(estado.prepara);
  const escrita = estado.paginas[pagina].map((antes, linea) =>
    linea >= primera && linea <= ultima ? columna : antes,
  );
  const bytes = cuantas * encargo.bytes;
  const escrito: Estado = {
    ...estado,
    paginas: pagina === 0 ? [escrita, estado.paginas[1]] : [estado.paginas[0], escrita],
    linea: ultima + 1,
    sobra: puede - bytes,
    bytes: estado.bytes + bytes,
  };
  const labor: Labor = { que: 'escribe', primera, ultima, bytes };
  return ultima === encargo.ultima ? { ...acabar(escrito), labor } : { estado: escrito, labor, acaba: null };
}

function trabajar(estado: Estado): DelPrograma {
  switch (estado.tarea) {
    case 'cuentas': {
      const quedan = estado.quedan - 1;
      return {
        estado: { ...estado, quedan, tarea: quedan === 0 ? 'escribe' : 'cuentas' },
        labor: { que: 'cuentas', quedan },
        acaba: null,
      };
    }
    case 'espera':
      return { estado: { ...estado, parado: estado.parado + 1 }, labor: { que: 'espera' }, acaba: null };
    case 'escribe':
      return escribir(estado);
  }
}

/** Las líneas de la figura que han salido en otra columna que la primera. */
export function corridasEn(lineas: readonly Leida[]): number {
  const buena = lineas[FIGURA.primera];
  return lineas.filter((columna, linea) => esDeLaFigura(linea) && columna !== buena).length;
}

interface DelMonitor {
  readonly estado: Estado;
  readonly lee: number | null;
  readonly cogePagina: boolean;
  readonly cierra: { readonly corridas: number } | null;
}

/** Lee la línea que toca. Al acabar la última, la imagen queda hecha y se coge la página que se haya pedido. */
function leer(estado: Estado): DelMonitor {
  const lee = haz(estado);
  const turno = estado.turno + 1;
  if (lee === null) return { estado: { ...estado, turno }, lee, cogePagina: false, cierra: null };
  const pagina = estado.paginas[estado.seVe];
  const empezada = lee === 0 ? SIN_LEER : estado.leyendo;
  const leyendo = empezada.map((antes, linea) => (linea === lee ? (pagina[linea] ?? null) : antes));
  if (lee < ALTO - 1) {
    return { estado: { ...estado, turno, leyendo }, lee, cogePagina: false, cierra: null };
  }
  const corridas = corridasEn(leyendo);
  const cerrada: Estado = {
    ...estado,
    turno,
    leyendo,
    ultima: { lineas: leyendo, corridas },
    imagenes: estado.imagenes + 1,
    partidas: estado.partidas + (corridas > 0 ? 1 : 0),
  };
  const cogida = estado.pedida
    ? otraImagen({
        ...cerrada,
        seVe: enLaQueEscribe(estado),
        pedida: false,
        acabadas: estado.acabadas + 1,
      })
    : cerrada;
  return { estado: cogida, lee, cogePagina: estado.pedida, cierra: { corridas } };
}

const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  todas(ahora).filter((id) => haCambiado(examinar(antes, id), examinar(ahora, id)));

function darUnTurno(antes: Estado): Transicion<Estado, Suceso> {
  const { estado: trabajado, labor, acaba } = trabajar(antes);
  const { estado, lee, cogePagina, cierra } = leer(trabajado);
  return {
    estado,
    sucesos: [
      {
        tipo: 'turno',
        labor,
        manera: antes.manera,
        acaba,
        lee,
        cogePagina,
        cierra,
        piezas: cambiadas(antes, estado),
      },
    ],
  };
}

function acabarLaImagen(antes: Estado): Transicion<Estado, Suceso> {
  let estado = antes;
  while (estado.imagenes === antes.imagenes) estado = darUnTurno(estado).estado;
  return {
    estado,
    sucesos: [
      {
        tipo: 'imagen',
        corridas: estado.ultima?.corridas ?? 0,
        turnos: estado.turno - antes.turno,
        piezas: cambiadas(antes, estado),
      },
    ],
  };
}

const lineas = (primera: number, ultima: number): string =>
  primera === ultima ? `la línea ${primera}` : `las líneas ${primera} a ${ultima}`;

const enCuantas = (cuantas: number): string => (cuantas === 1 ? 'una línea' : `${cuantas} líneas`);

function loDelPrograma({ labor, acaba, manera }: Suceso & { readonly tipo: 'turno' }): string {
  if (labor.que === 'cuentas') return 'El programa está con las cuentas del juego.';
  if (labor.que === 'espera') return 'El programa espera sin hacer nada.';
  const donde = usaPaginas(manera) ? ' de la página que no se ve' : '';
  const hecho = `El programa escribe ${lineas(labor.primera, labor.ultima)}${donde}, ${labor.bytes} bytes`;
  switch (acaba) {
    case null:
      return `${hecho}.`;
    case 'puesta':
      return `${hecho}, y acaba la imagen.`;
    case 'cambia':
      return `${hecho}, acaba y cambia de página en el acto.`;
    case 'pide':
      return `${hecho}, acaba y pide el cambio de página.`;
  }
}

function loDelMonitor({ lee, cogePagina, cierra }: Suceso & { readonly tipo: 'turno' }): string {
  if (lee === null) return 'El monitor está volviendo arriba.';
  if (cierra === null) return `El monitor lee la línea ${lee}.`;
  const acaba = `El monitor lee la línea ${lee} y acaba la imagen, ${
    cierra.corridas === 0 ? 'que ha salido entera' : `con ${enCuantas(cierra.corridas)} fuera de sitio`
  }.`;
  return cogePagina ? `${acaba} La siguiente saldrá de la otra página.` : acaba;
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-desgarro-y-doble-bufer',
  iniciar,
  reducir: (estado, accion) => (accion.tipo === 'turno' ? darUnTurno(estado) : acabarLaImagen(estado)),
  siguiente: () => ({ tipo: 'turno' }),
  describir: (accion, estado) => {
    if (accion.tipo === 'imagen') return 'Acaba la imagen de un golpe';
    const lee = haz(estado);
    return lee === null ? 'El monitor sigue volviendo arriba' : `Se lee la línea ${lee}`;
  },
  narrar: (suceso) =>
    suceso.tipo === 'turno'
      ? { texto: `${loDelPrograma(suceso)} ${loDelMonitor(suceso)}`, piezas: suceso.piezas }
      : {
          texto: `${suceso.turnos === 1 ? 'Pasa un turno' : `Pasan ${suceso.turnos} turnos`} y la imagen ${
            suceso.corridas === 0 ? 'sale entera' : `sale con ${enCuantas(suceso.corridas)} fuera de sitio`
          }.`,
          piezas: suceso.piezas,
        },
  reloj: {
    momento: ({ turno }) => turno,
    describir: (turno) => `turno ${turno}`,
  },
  piezas: raices,
  examinar,
  invariantes: [
    {
      nombre: 'ninguna imagen acabada sale partida',
      seCumple: ({ partidas }) => partidas === 0,
      exigible: ({ manera }) => manera === 'paginas',
    },
    {
      nombre: 'el programa solo se para si está esperando para cambiar de página',
      seCumple: ({ manera, parado, pedida }) => manera === 'paginas' || (parado === 0 && !pedida),
    },
    {
      nombre: 'con dos páginas nadie escribe en la que se está viendo',
      seCumple: ({ paginas, seVe }) => new Set(paginas[seVe]).size === 1,
      exigible: ({ manera }) => usaPaginas(manera),
    },
  ],
};
