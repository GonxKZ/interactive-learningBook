/**
 * Lo que cuesta saber dónde está cada pieza, de tres maneras a la vez: calcularlo todo al pintar, rehacer en el acto lo
 * que se mueve con lo que lleva, y marcarlo con una bandera para calcularlo cuando alguien pregunte.
 *
 * Los sitios que se guardan son los de la bandera. De las otras dos basta con la cuenta, porque nunca guardan nada
 * viejo: una no guarda nada y la otra lo rehace enseguida.
 */
import { piezasDe, por, suya } from './puerto.ts';
import type { Arbol, Lugar, Pieza } from './puerto.ts';

export type Orden =
  { readonly tipo: 'mover' | 'pedir'; readonly pieza: string } | { readonly tipo: 'pintar' };
export type Accion = Orden | { readonly tipo: 'seguir' };

export type Ocultas = 'ninguna' | 'grua-2' | 'mitad';

export interface Configuracion {
  readonly arbol: Arbol;
  /** Las que no se pintan, porque no se ven desde donde mira el jugador. */
  readonly ocultas: Ocultas;
  /** Lo que ocurre si nadie toca nada. */
  readonly guion: readonly Orden[];
}

export interface Nodo extends Pieza {
  /** Veces que se ha movido desde el principio. */
  readonly movida: number;
  readonly visible: boolean;
  readonly sucia: boolean;
  /** Dónde está, según la última cuenta que se hizo. Con la bandera puesta ya no vale. */
  readonly guardado: Lugar;
  /** Dónde se la ve en la pantalla. */
  readonly pintada: Lugar;
  /** Veces que se ha calculado en este fotograma rehaciendo al mover, y con la bandera. */
  readonly alMover: number;
  readonly conBandera: number;
}

/** Productos de matrices de cada manera. */
export interface Cuentas {
  readonly alPintar: number;
  readonly alMover: number;
  readonly conBandera: number;
}

export interface Estado {
  readonly nodos: readonly Nodo[];
  readonly pendientes: readonly Orden[];
  readonly fotograma: number;
  /** Si el fotograma ya está pintado. Lo siguiente que ocurra es de otro. */
  readonly pintado: boolean;
  readonly cuentas: Cuentas;
  readonly total: Cuentas;
}

/** En `cambian` van las piezas a las que les ha pasado algo en este paso. */
export type Suceso =
  | {
      readonly tipo: 'mueve';
      readonly pieza: Pieza;
      /** Las que han recibido la bandera y las que hay que rehacer en el acto. */
      readonly marcadas: readonly string[];
      readonly rehechas: readonly string[];
      readonly productos: number;
      readonly cambian: readonly string[];
    }
  | {
      readonly tipo: 'pide';
      readonly pieza: Pieza;
      readonly calculadas: readonly string[];
      readonly productos: number;
      /** Los que harían falta sin guardar nada. */
      readonly sinGuardar: number;
      readonly cambian: readonly string[];
    }
  | {
      readonly tipo: 'pinta';
      readonly fotograma: number;
      readonly cambian: readonly string[];
      readonly cuentas: Cuentas;
      /** Las que se quedan con la bandera puesta porque no se ven. */
      readonly siguenSucias: number;
    }
  | { readonly tipo: 'no-existe'; readonly pieza: string }
  | { readonly tipo: 'nada-que-hacer' };

export interface Paso {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

const NADA: Cuentas = { alPintar: 0, alMover: 0, conBandera: 0 };
const sumar = (a: Cuentas, b: Partial<Cuentas>): Cuentas => ({
  alPintar: a.alPintar + (b.alPintar ?? 0),
  alMover: a.alMover + (b.alMover ?? 0),
  conBandera: a.conBandera + (b.conBandera ?? 0),
});

function seVe(piezas: readonly Pieza[], lugar: number, ocultas: Ocultas): boolean {
  if (ocultas === 'ninguna') return true;
  const { clase, cual } = piezas[lugar] ?? { clase: 'suelo', cual: 1 };
  if (ocultas === 'mitad') return lugar < piezas.length / 2;
  return !(cual === 2 && ['torre', 'brazo', 'carro', 'cable', 'gancho', 'caja'].includes(clase));
}

/** El primer fotograma ya se ha pintado: todas están calculadas y en su sitio. */
export function iniciar({ arbol, ocultas, guion }: Configuracion): Estado {
  const piezas = piezasDe(arbol);
  const lugares: Lugar[] = [];
  for (const pieza of piezas) {
    const desdeEl = suya(pieza, 0);
    const quien = pieza.de === null ? undefined : lugares[pieza.de];
    lugares.push(quien === undefined ? desdeEl : por(quien, desdeEl));
  }
  return {
    nodos: piezas.map((pieza, lugar) => {
      const sitio = lugares[lugar] ?? suya(pieza, 0);
      return {
        ...pieza,
        movida: 0,
        visible: seVe(piezas, lugar, ocultas),
        sucia: false,
        guardado: sitio,
        pintada: sitio,
        alMover: 0,
        conBandera: 0,
      };
    }),
    pendientes: guion,
    fotograma: 1,
    pintado: false,
    cuentas: NADA,
    total: NADA,
  };
}

/** Una pieza y todas las que lleva. Las que llevan van antes en la lista, así que basta una pasada. */
export function rama(nodos: readonly Nodo[], cual: number): ReadonlySet<number> {
  const suyas = new Set([cual]);
  for (const [lugar, { de }] of nodos.entries()) if (de !== null && suyas.has(de)) suyas.add(lugar);
  return suyas;
}

/** Una pieza y las que la llevan, hasta el suelo. */
function cadena(nodos: readonly Nodo[], cual: number): readonly number[] {
  const { de } = nodos[cual] ?? { de: null };
  return de === null ? [cual] : [...cadena(nodos, de), cual];
}

/** El suelo no lo lleva nadie: saber dónde está no cuesta ningún producto. */
const productosDe = (nodos: readonly Nodo[], cuales: Iterable<number>): number =>
  [...cuales].filter((lugar) => (nodos[lugar]?.de ?? null) !== null).length;

const hastaEl = (nodos: readonly Nodo[], cuales: readonly number[]): ReadonlySet<number> =>
  new Set(cuales.flatMap((lugar) => cadena(nodos, lugar)));

interface Calculo {
  readonly nodos: readonly Nodo[];
  readonly calculadas: readonly number[];
}

/** Lo que hace `mundo()`: si alguna tiene la bandera puesta, primero se calcula la que la lleva. */
function calcular(nodos: readonly Nodo[], cuales: readonly number[]): Calculo {
  const calculadas = [...hastaEl(nodos, cuales)]
    .filter((lugar) => nodos[lugar]?.sucia === true)
    .toSorted((a, b) => a - b);
  const nuevos = [...nodos];
  for (const lugar of calculadas) {
    const nodo = nuevos[lugar];
    if (nodo === undefined) continue;
    const quien = nodo.de === null ? undefined : nuevos[nodo.de];
    const desdeEl = suya(nodo, nodo.movida);
    nuevos[lugar] = {
      ...nodo,
      sucia: false,
      conBandera: nodo.conBandera + 1,
      guardado: quien === undefined ? desdeEl : por(quien.guardado, desdeEl),
    };
  }
  return { nodos: nuevos, calculadas };
}

/** Con el fotograma pintado, lo que venga es del siguiente, y las cuentas vuelven a cero. */
const enSuFotograma = (estado: Estado): Estado =>
  estado.pintado
    ? {
        ...estado,
        pintado: false,
        fotograma: estado.fotograma + 1,
        cuentas: NADA,
        nodos: estado.nodos.map((nodo) =>
          nodo.alMover + nodo.conBandera === 0 ? nodo : { ...nodo, alMover: 0, conBandera: 0 },
        ),
      }
    : estado;

const contar = (estado: Estado, mas: Partial<Cuentas>): Estado => ({
  ...estado,
  cuentas: sumar(estado.cuentas, mas),
  total: sumar(estado.total, mas),
});

const suNombre = (nodos: readonly Nodo[], cuales: Iterable<number>): readonly string[] =>
  [...cuales].map((lugar) => nodos[lugar]?.id ?? '');

/** Las piezas de las que ya no se diría lo mismo: la bandera, o las veces que se han calculado. */
const lasQueCambian = (antes: readonly Nodo[], despues: readonly Nodo[]): readonly string[] =>
  despues.flatMap(({ id, sucia, alMover, conBandera }, lugar) => {
    const de = antes[lugar];
    const igual = de?.sucia === sucia && de.alMover === alMover && de.conBandera === conBandera;
    return igual ? [] : [id];
  });

const soloLaPieza = ({ id, clase, articulo, nombre, de, cual }: Nodo): Pieza => ({
  id,
  clase,
  articulo,
  nombre,
  de,
  cual,
});

function mover(antes: Estado, cual: number, pieza: Pieza): Paso {
  const estado = enSuFotograma(antes);
  const suyas = rama(estado.nodos, cual);
  const marcadas = [...suyas].filter((lugar) => estado.nodos[lugar]?.sucia === false);
  const productos = productosDe(estado.nodos, suyas);
  const nodos = estado.nodos.map((nodo, lugar) =>
    suyas.has(lugar)
      ? {
          ...nodo,
          movida: lugar === cual ? nodo.movida + 1 : nodo.movida,
          sucia: true,
          alMover: nodo.alMover + 1,
        }
      : nodo,
  );
  return {
    estado: contar({ ...estado, nodos }, { alMover: productos }),
    sucesos: [
      {
        tipo: 'mueve',
        pieza,
        marcadas: suNombre(nodos, marcadas),
        rehechas: suNombre(nodos, suyas),
        productos,
        cambian: lasQueCambian(antes.nodos, nodos),
      },
    ],
  };
}

function pedir(antes: Estado, cual: number, pieza: Pieza): Paso {
  const estado = enSuFotograma(antes);
  const { nodos, calculadas } = calcular(estado.nodos, [cual]);
  const productos = productosDe(nodos, calculadas);
  const sinGuardar = productosDe(nodos, cadena(nodos, cual));
  return {
    estado: contar({ ...estado, nodos }, { alPintar: sinGuardar, conBandera: productos }),
    sucesos: [
      {
        tipo: 'pide',
        pieza,
        calculadas: suNombre(nodos, calculadas),
        productos,
        sinGuardar,
        cambian: lasQueCambian(antes.nodos, nodos),
      },
    ],
  };
}

function pintar(antes: Estado): Paso {
  const estado = enSuFotograma(antes);
  const visibles = estado.nodos.flatMap(({ visible }, lugar) => (visible ? [lugar] : []));
  const { nodos, calculadas } = calcular(estado.nodos, visibles);
  const despues = contar(
    {
      ...estado,
      pintado: true,
      nodos: nodos.map((nodo) => (nodo.visible ? { ...nodo, pintada: nodo.guardado } : nodo)),
    },
    {
      // Una rama en la que no se ve ninguna se puede cortar entera.
      alPintar: productosDe(nodos, hastaEl(nodos, visibles)),
      conBandera: productosDe(nodos, calculadas),
    },
  );
  return {
    estado: despues,
    sucesos: [
      {
        tipo: 'pinta',
        fotograma: despues.fotograma,
        cambian: lasQueCambian(antes.nodos, nodos),
        cuentas: despues.cuentas,
        siguenSucias: nodos.filter(({ sucia }) => sucia).length,
      },
    ],
  };
}

/** Acepta cualquier acción en cualquier estado. */
export function reducir(estado: Estado, accion: Accion): Paso {
  if (accion.tipo === 'seguir') {
    const [orden, ...pendientes] = estado.pendientes;
    return orden === undefined
      ? { estado, sucesos: [{ tipo: 'nada-que-hacer' }] }
      : reducir({ ...estado, pendientes }, orden);
  }
  if (accion.tipo === 'pintar') return pintar(estado);
  const cual = estado.nodos.findIndex(({ id }) => id === accion.pieza);
  const nodo = estado.nodos[cual];
  if (nodo === undefined) return { estado, sucesos: [{ tipo: 'no-existe', pieza: accion.pieza }] };
  return accion.tipo === 'mover'
    ? mover(estado, cual, soloLaPieza(nodo))
    : pedir(estado, cual, soloLaPieza(nodo));
}

export const siguiente = ({ pendientes }: Estado): Accion | null =>
  pendientes.length === 0 ? null : { tipo: 'seguir' };

/** Dónde está de verdad cada una, calculado desde el suelo sin mirar lo guardado. */
export function deVerdad(nodos: readonly Nodo[]): readonly Lugar[] {
  const lugares: Lugar[] = [];
  for (const nodo of nodos) {
    const quien = nodo.de === null ? undefined : lugares[nodo.de];
    const desdeEl = suya(nodo, nodo.movida);
    lugares.push(quien === undefined ? desdeEl : por(quien, desdeEl));
  }
  return lugares;
}
