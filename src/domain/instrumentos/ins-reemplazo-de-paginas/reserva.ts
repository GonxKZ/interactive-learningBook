/**
 * Los marcos de la base de datos y cinco maneras de elegir cuál se vacía, las de `marcos.py`. Todas se reducen a ordenar
 * las páginas por cuál se iría antes. Con eso se dibujan igual, y se ve en qué se diferencian.
 */
import { existeLaPagina, PAGINAS } from './peticiones.ts';
import type { Peticion } from './peticiones.ts';

export const POLITICAS = ['lru', 'clock', 'lru2', 'lru2-recuerda', 'dos-listas'] as const;
export type Politica = (typeof POLITICAS)[number];

export interface Configuracion {
  readonly politica: Politica;
  readonly marcos: number;
  /** Marcos que el informe tiene para él solo. Con 0 usa los de todos. */
  readonly suyos: number;
  readonly texto: string;
  readonly peticiones: readonly Peticion[];
}

export interface Pagina {
  readonly pagina: number;
  readonly de: Peticion['de'];
  /** Las veces que se ha pedido desde que está en la memoria. */
  readonly veces: number;
  /** En qué petición fueron el último uso y el anterior, contando desde 1. */
  readonly ultimo: number;
  readonly penultimo: number | null;
  /** CLOCK: en qué sitio del círculo está, y si la manecilla la tiene que perdonar. */
  readonly marco: number;
  readonly marcada: boolean;
  /** Dos listas: si ya no está de paso. */
  readonly fija: boolean;
}

export interface Estado {
  readonly politica: Politica;
  readonly marcos: number;
  readonly suyos: number;
  readonly pendientes: readonly Peticion[];
  readonly dentro: readonly Pagina[];
  readonly manecilla: number;
  /** Cuándo se usaron las que ya no están, si la política se acuerda. */
  readonly recuerdo: Readonly<Record<string, number>>;
  /** Lo que hay en los marcos del informe, la más vieja delante. */
  readonly delInforme: readonly number[];
  /** De cada petición atendida, quién la hizo y si hubo que ir al disco. */
  readonly atendidas: readonly {
    readonly pagina: number;
    readonly de: Peticion['de'];
    readonly leida: boolean;
  }[];
}

export type Accion = { readonly tipo: 'seguir' } | { readonly tipo: 'pide'; readonly pagina: number };

export type Suceso = QueOcurre & {
  /** Las páginas a las que esto les cambia algo: el sitio en la cola, la marca, la lista o que ya no estén. */
  readonly seMueven: readonly number[];
  /** Las del disco que entran en la memoria, salen de ella o se dejan de recordar. */
  readonly delDisco: readonly number[];
};
type QueOcurre =
  | {
      readonly tipo: 'estaba';
      readonly pagina: number;
      readonly politica: Politica;
      readonly pasaAFija: boolean;
    }
  | { readonly tipo: 'entra'; readonly pagina: number; readonly libres: number; readonly recordada: boolean }
  | {
      readonly tipo: 'echa';
      readonly pagina: number;
      readonly sale: Pagina;
      readonly politica: Politica;
      /** Las marcas que ha quitado la manecilla antes de dar con ella. */
      readonly marcas: number;
      readonly recordada: boolean;
    }
  | { readonly tipo: 'aparte'; readonly pagina: number; readonly suyos: number; readonly leida: boolean }
  | { readonly tipo: 'no-existe'; readonly pagina: number }
  | { readonly tipo: 'nada-que-pedir' };

interface Paso<Ocurre = QueOcurre> {
  readonly estado: Estado;
  readonly sucesos: readonly Ocurre[];
}

export const iniciar = ({ politica, marcos, suyos, peticiones }: Configuracion): Estado => ({
  politica,
  marcos,
  suyos,
  pendientes: peticiones,
  dentro: [],
  manecilla: 0,
  recuerdo: {},
  delInforme: [],
  atendidas: [],
});

/* — Quién se iría antes ———————————————————————————————————————————————————————————— */

const seAcuerda = ({ politica }: Estado): boolean => politica === 'lru2-recuerda';
/** Si mira el penúltimo uso. */
export const esLru2 = (politica: Politica): boolean => politica === 'lru2' || politica === 'lru2-recuerda';
/** Las que caben en la lista de las que se quedan. */
export const cabenFijas = (marcos: number): number => Math.floor((marcos * 5) / 8);

/** Lo que tarda la manecilla en llegar a un marco, si ninguno tuviera marca. */
const desdeLaManecilla = ({ manecilla, marcos }: Estado, { marco }: Pagina): number =>
  (marco - manecilla + marcos) % marcos;

/** Por qué se ordenan: primero las del grupo que antes se va, y dentro de cada uno, por esta cuenta. */
function clave(estado: Estado, pagina: Pagina): readonly [number, number] {
  switch (estado.politica) {
    case 'lru':
      return [0, pagina.ultimo];
    case 'clock':
      return [pagina.marcada ? 1 : 0, desdeLaManecilla(estado, pagina)];
    case 'lru2':
    case 'lru2-recuerda':
      return pagina.penultimo === null ? [0, pagina.ultimo] : [1, pagina.penultimo];
    case 'dos-listas':
      return [pagina.fija ? 1 : 0, pagina.ultimo];
  }
}

/** Las que hay en la memoria, la que se iría primero delante. */
export const laCola = (estado: Estado): readonly Pagina[] =>
  estado.dentro.toSorted((una, otra) => {
    const [grupo, cuenta] = clave(estado, una);
    const [suGrupo, suCuenta] = clave(estado, otra);
    return grupo - suGrupo || cuenta - suCuenta;
  });

/** Si está en el grupo de las que se quedan: con dos usos, fija o marcada, según la política. */
export const aguanta = (estado: Estado, pagina: Pagina): boolean => clave(estado, pagina)[0] === 1;

/* — Usar, echar y leer ————————————————————————————————————————————————————————————— */

/** Se vuelve a pedir una que está. */
function volverAUsar(estado: Estado, esta: Pagina, ahora: number): readonly Pagina[] {
  const usada: Pagina = {
    ...esta,
    veces: esta.veces + 1,
    ultimo: ahora,
    penultimo: esta.ultimo,
    marcada: true,
    fija: true,
  };
  const dentro = estado.dentro.map((una) => (una === esta ? usada : una));
  const fijas = dentro.filter(({ fija }) => fija).toSorted((una, otra) => una.ultimo - otra.ultimo);
  if (estado.politica !== 'dos-listas' || fijas.length <= cabenFijas(estado.marcos)) return dentro;
  // No caben más fijas: la más vieja vuelve a estar de paso, y ahí es la más nueva.
  const [vuelve] = fijas;
  return dentro.map((una) => (una === vuelve ? { ...una, fija: false, ultimo: ahora } : una));
}

/** La manecilla quita las marcas que se encuentra hasta llegar a la que se va. */
function girar(
  estado: Estado,
  sale: Pagina,
): { readonly dentro: readonly Pagina[]; readonly marcas: number } {
  if (estado.politica !== 'clock') return { dentro: estado.dentro, marcas: 0 };
  // Si la que se va tenía marca es que ha dado la vuelta entera, y no le queda marca a ninguna.
  const lejos = sale.marcada ? estado.marcos : desdeLaManecilla(estado, sale);
  const pasa = (pagina: Pagina): boolean => pagina.marcada && desdeLaManecilla(estado, pagina) < lejos;
  return {
    dentro: estado.dentro.map((pagina) => (pasa(pagina) ? { ...pagina, marcada: false } : pagina)),
    marcas: estado.dentro.filter(pasa).length,
  };
}

function leer(estado: Estado, { pagina, de }: Peticion, ahora: number): Paso {
  const recordada = seAcuerda(estado) ? (estado.recuerdo[pagina] ?? null) : null;
  const nueva: Pagina = {
    pagina,
    de,
    veces: 1,
    ultimo: ahora,
    penultimo: recordada,
    marco: estado.dentro.length,
    marcada: true,
    fija: false,
  };
  const { [pagina]: _olvidado, ...recuerdo } = estado.recuerdo;
  const libres = estado.marcos - estado.dentro.length;
  if (libres > 0)
    return {
      estado: { ...estado, recuerdo, dentro: [...estado.dentro, nueva] },
      sucesos: [{ tipo: 'entra', pagina, libres: libres - 1, recordada: recordada !== null }],
    };
  const [sale] = laCola(estado);
  if (sale === undefined) return { estado, sucesos: [{ tipo: 'nada-que-pedir' }] };
  const { dentro, marcas } = girar(estado, sale);
  return {
    estado: {
      ...estado,
      dentro: [...dentro.filter((una) => una.pagina !== sale.pagina), { ...nueva, marco: sale.marco }],
      manecilla: estado.politica === 'clock' ? (sale.marco + 1) % estado.marcos : estado.manecilla,
      recuerdo: seAcuerda(estado) ? { ...recuerdo, [sale.pagina]: sale.ultimo } : {},
    },
    sucesos: [
      { tipo: 'echa', pagina, sale, politica: estado.politica, marcas, recordada: recordada !== null },
    ],
  };
}

/** El informe da vueltas en los suyos. Si la página ya está en los de todos, la lee ahí sin que cuente como uso. */
function leerAparte(estado: Estado, pagina: number): Paso {
  const { delInforme, suyos, dentro } = estado;
  const leida = !delInforme.includes(pagina) && !dentro.some((una) => una.pagina === pagina);
  return {
    estado: leida ? { ...estado, delInforme: [...delInforme, pagina].slice(-suyos) } : estado,
    sucesos: [{ tipo: 'aparte', pagina, suyos, leida }],
  };
}

function atender(estado: Estado, peticion: Peticion): Paso {
  const { pagina, de } = peticion;
  const ahora = estado.atendidas.length + 1;
  const esta = estado.dentro.find((una) => una.pagina === pagina);
  const paso = ((): Paso => {
    if (de === 'informe' && estado.suyos > 0) return leerAparte(estado, pagina);
    if (esta === undefined) return leer(estado, peticion, ahora);
    const pasaAFija = estado.politica === 'dos-listas' && !esta.fija;
    return {
      estado: { ...estado, dentro: volverAUsar(estado, esta, ahora) },
      sucesos: [{ tipo: 'estaba', pagina, politica: estado.politica, pasaAFija }],
    };
  })();
  const leida = paso.sucesos.some(
    (suceso) =>
      suceso.tipo === 'entra' || suceso.tipo === 'echa' || (suceso.tipo === 'aparte' && suceso.leida),
  );
  return {
    estado: { ...paso.estado, atendidas: [...estado.atendidas, { pagina, de, leida }] },
    sucesos: paso.sucesos,
  };
}

function hacer(estado: Estado, accion: Accion): Paso {
  if (accion.tipo === 'pide')
    return existeLaPagina(accion.pagina)
      ? atender(estado, { pagina: accion.pagina, de: 'listas' })
      : { estado, sucesos: [{ tipo: 'no-existe', pagina: accion.pagina }] };
  const [peticion, ...pendientes] = estado.pendientes;
  return peticion === undefined
    ? { estado, sucesos: [{ tipo: 'nada-que-pedir' }] }
    : atender({ ...estado, pendientes }, peticion);
}

/** Las que cambian de sitio en la cola, de marca o de lista, y las que ya no están. */
function lasQueSeMueven(antes: Estado, ahora: Estado): readonly number[] {
  const como = (estado: Estado): ReadonlyMap<number, string> =>
    new Map(
      laCola(estado).map((una, sitio) => [
        una.pagina,
        [sitio, una.veces, una.ultimo, una.penultimo, aguanta(estado, una)].join(),
      ]),
    );
  const [era, es] = [como(antes), como(ahora)];
  return [...new Set([...era.keys(), ...es.keys()])].filter((pagina) => era.get(pagina) !== es.get(pagina));
}

/** Dónde está una página, además de en el disco: en la memoria, solo en el recuerdo o en ningún otro sitio. */
export function dondeEsta(estado: Estado, pagina: number): 'memoria' | 'recuerdo' | 'disco' {
  if (estado.delInforme.includes(pagina) || estado.dentro.some((una) => una.pagina === pagina))
    return 'memoria';
  return estado.recuerdo[pagina] === undefined ? 'disco' : 'recuerdo';
}

/** Acepta cualquier acción en cualquier estado. */
export function reducir(antes: Estado, accion: Accion): Paso<Suceso> {
  const { estado, sucesos } = hacer(antes, accion);
  const seMueven = lasQueSeMueven(antes, estado);
  const delDisco = Array.from({ length: PAGINAS }, (_, i) => i + 1).filter(
    (pagina) => dondeEsta(antes, pagina) !== dondeEsta(estado, pagina),
  );
  return { estado, sucesos: sucesos.map((suceso) => ({ ...suceso, seMueven, delDisco })) };
}

export const siguiente = ({ pendientes }: Estado): Accion | null =>
  pendientes.length === 0 ? null : { tipo: 'seguir' };

/** Las veces que se ha leído una página del disco. */
export const lecturasDeLa = ({ atendidas }: Pick<Estado, 'atendidas'>, pagina: number): number =>
  atendidas.filter((una) => una.leida && una.pagina === pagina).length;

/** Las páginas que ha leído cada uno del disco, y las que ha pedido. */
export function lecturasDe({ atendidas }: Pick<Estado, 'atendidas'>, de: Peticion['de']) {
  const suyas = atendidas.filter((una) => una.de === de);
  return { leidas: suyas.filter(({ leida }) => leida).length, pedidas: suyas.length };
}
