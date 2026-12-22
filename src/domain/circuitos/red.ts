/**
 * Circuitos hechos de interruptores, con cajas dentro de cajas.
 *
 * Todo el volumen de los circuitos usa un solo elemento: un interruptor que une o separa dos puntos según
 * lo que haya en un tercero. Un contacto de relé, un nMOS y un pMOS son los tres eso mismo y solo cambian
 * en cuándo cierran y en qué dejan pasar. Un `Tablero` es un puñado de piezas unidas con cables, y una
 * `Caja` es un tablero con nombre que se puede poner como pieza en otro. Al `aplanar` un tablero se abren
 * todas sus cajas y queda la `Red` de interruptores de verdad, en la que cada uno conserva la ruta por la
 * que se llega a él («suma/m1/nand-3/p1»). Así un sumador se puede abrir hasta el transistor que conduce.
 */

export const VDD = 'vdd';
export const GND = 'gnd';

/** `trabajo` y `reposo` son los dos contactos de un relé: el que cierra al moverse y el que abre. */
export const CLASES_DE_INTERRUPTOR = ['nmos', 'pmos', 'trabajo', 'reposo'] as const;
export type ClaseDeInterruptor = (typeof CLASES_DE_INTERRUPTOR)[number];

/** Lo que cuelga de un circuito y tira de él con poca fuerza: una bombilla, la bobina de un relé. */
export const RESISTENCIA = 'resistencia';

export type IdCaja = string;
/** Un punto al que se puede soldar un cable: «vdd», «a» (una entrada), «n1/mando», «nand-2/s». */
export type Terminal = string;
/** Un conductor: todos los terminales unidos entre sí. Se llama como el más conocido de ellos. */
export type Nodo = string;

/** Casilla del tablero en la que está algo: columna y fila. */
export type Casilla = readonly [columna: number, fila: number];

export interface PiezaPuesta {
  readonly id: string;
  /** Una clase de interruptor, `resistencia` o el identificador de una caja. */
  readonly clase: string;
  readonly en: Casilla;
}

export type Cable = readonly [Terminal, Terminal];

export interface Tablero {
  readonly entradas: readonly string[];
  readonly salidas: readonly string[];
  readonly piezas: readonly PiezaPuesta[];
  readonly cables: readonly Cable[];
}

export interface Caja {
  readonly id: IdCaja;
  readonly nombre: string;
  readonly tablero: Tablero;
}

/** Las cajas que se pueden usar, por su identificador. */
export type Cajon = Readonly<Record<IdCaja, Caja>>;

export interface Interruptor {
  /** Ruta desde el tablero: «m1/nand-3/p1». */
  readonly id: string;
  readonly clase: ClaseDeInterruptor;
  /** El nodo que decide si conduce. */
  readonly mando: Nodo;
  readonly arriba: Nodo;
  readonly abajo: Nodo;
}

export interface Resistencia {
  readonly id: string;
  readonly arriba: Nodo;
  readonly abajo: Nodo;
}

/** Una caja puesta en algún nivel, con el nodo al que da cada uno de sus puertos. */
export interface CajaPuesta {
  readonly ruta: string;
  readonly caja: IdCaja;
  /** Si se ha dejado sin abrir, sus interruptores no están en la red. */
  readonly cerrada: boolean;
  readonly puertos: Readonly<Record<string, Nodo>>;
}

export interface Red {
  readonly interruptores: readonly Interruptor[];
  readonly resistencias: readonly Resistencia[];
  readonly cajas: readonly CajaPuesta[];
  readonly nodos: readonly Nodo[];
  readonly entradas: readonly string[];
  readonly salidas: readonly string[];
  /** A qué nodo pertenece cada terminal, con su ruta completa. */
  readonly nodoDe: Readonly<Record<Terminal, Nodo>>;
}

const TERMINALES_DE_INTERRUPTOR = ['mando', 'arriba', 'abajo'] as const;
const TERMINALES_DE_RESISTENCIA = ['arriba', 'abajo'] as const;

export function esInterruptor(clase: string): clase is ClaseDeInterruptor {
  return CLASES_DE_INTERRUPTOR.some((conocida) => conocida === clase);
}

/** Los terminales de una pieza, sin el nombre de la pieza delante. Vacío si su clase no existe. */
export function terminalesDe(clase: string, cajon: Cajon): readonly string[] {
  if (esInterruptor(clase)) return TERMINALES_DE_INTERRUPTOR;
  if (clase === RESISTENCIA) return TERMINALES_DE_RESISTENCIA;
  const tablero = cajon[clase]?.tablero;
  return tablero === undefined ? [] : [...tablero.entradas, ...tablero.salidas];
}

/** Qué terminales están unidos entre sí. Cada grupo se representa con uno de los suyos. */
class Uniones {
  readonly #padre = new Map<Terminal, Terminal>();

  anadir(terminal: Terminal): void {
    if (!this.#padre.has(terminal)) this.#padre.set(terminal, terminal);
  }

  raiz(terminal: Terminal): Terminal {
    const camino: Terminal[] = [];
    let actual = terminal;
    for (let padre = this.#padre.get(actual); padre !== undefined && padre !== actual;) {
      camino.push(actual);
      actual = padre;
      padre = this.#padre.get(actual);
    }
    // El camino recorrido se acorta: en un circuito grande, tierra une miles de terminales.
    for (const visitado of camino) this.#padre.set(visitado, actual);
    return actual;
  }

  unir(uno: Terminal, otro: Terminal): void {
    const [raizUno, raizOtro] = [this.raiz(uno), this.raiz(otro)];
    if (raizUno !== raizOtro) this.#padre.set(raizOtro, raizUno);
  }

  terminales(): readonly Terminal[] {
    return [...this.#padre.keys()];
  }
}

interface Recorrido {
  readonly uniones: Uniones;
  readonly interruptores: { readonly ruta: string; readonly clase: ClaseDeInterruptor }[];
  readonly resistencias: string[];
  readonly cajas: { readonly ruta: string; readonly caja: Caja; readonly cerrada: boolean }[];
}

function recorrer(
  tablero: Tablero,
  cajon: Cajon,
  cerradas: ReadonlySet<IdCaja>,
  prefijo: string,
  recorrido: Recorrido,
): void {
  const { uniones, interruptores, resistencias, cajas } = recorrido;
  const completo = (terminal: Terminal): Terminal =>
    terminal === VDD || terminal === GND ? terminal : prefijo + terminal;
  for (const nombre of [...tablero.entradas, ...tablero.salidas]) uniones.anadir(prefijo + nombre);
  for (const { id, clase } of tablero.piezas) {
    const ruta = prefijo + id;
    for (const terminal of terminalesDe(clase, cajon)) uniones.anadir(`${ruta}/${terminal}`);
    if (esInterruptor(clase)) {
      interruptores.push({ ruta, clase });
      continue;
    }
    if (clase === RESISTENCIA) {
      resistencias.push(ruta);
      continue;
    }
    const caja = cajon[clase];
    if (caja === undefined)
      throw new RangeError(`La pieza «${ruta}» es de una clase que no existe: «${clase}»`);
    const cerrada = cerradas.has(clase);
    cajas.push({ ruta, caja, cerrada });
    if (!cerrada) recorrer(caja.tablero, cajon, cerradas, `${ruta}/`, recorrido);
  }
  for (const [uno, otro] of tablero.cables) uniones.unir(completo(uno), completo(otro));
}

const profundidad = (terminal: Terminal): number => terminal.split('/').length;

/** De varios nombres de un mismo nodo, el que menos se adentra; a igualdad, el que se nombró primero. */
function elegirNombres(uniones: Uniones): ReadonlyMap<Terminal, Nodo> {
  const elegidos = new Map<Terminal, Nodo>();
  for (const terminal of uniones.terminales()) {
    const raiz = uniones.raiz(terminal);
    const elegido = elegidos.get(raiz);
    if (elegido === undefined || profundidad(terminal) < profundidad(elegido)) elegidos.set(raiz, terminal);
  }
  return elegidos;
}

/**
 * Abre todas las cajas de un tablero y devuelve la red de interruptores que queda. Las cajas de
 * `cerradas` no se abren: sirven para simular un circuito grande puerta a puerta.
 */
export function aplanar(tablero: Tablero, cajon: Cajon, cerradas: ReadonlySet<IdCaja> = new Set()): Red {
  const recorrido: Recorrido = { uniones: new Uniones(), interruptores: [], resistencias: [], cajas: [] };
  const { uniones } = recorrido;
  // Lo primero que se nombra gana los empates: la alimentación, tierra y luego las entradas.
  uniones.anadir(VDD);
  uniones.anadir(GND);
  recorrer(tablero, cajon, cerradas, '', recorrido);

  const nombres = elegirNombres(uniones);
  const nodo = (terminal: Terminal): Nodo => nombres.get(uniones.raiz(terminal)) ?? terminal;
  return {
    interruptores: recorrido.interruptores.map(({ ruta, clase }) => ({
      id: ruta,
      clase,
      mando: nodo(`${ruta}/mando`),
      arriba: nodo(`${ruta}/arriba`),
      abajo: nodo(`${ruta}/abajo`),
    })),
    resistencias: recorrido.resistencias.map((ruta) => ({
      id: ruta,
      arriba: nodo(`${ruta}/arriba`),
      abajo: nodo(`${ruta}/abajo`),
    })),
    cajas: recorrido.cajas.map(({ ruta, caja, cerrada }) => ({
      ruta,
      caja: caja.id,
      cerrada,
      puertos: Object.fromEntries(
        [...caja.tablero.entradas, ...caja.tablero.salidas].map((puerto) => [
          puerto,
          nodo(`${ruta}/${puerto}`),
        ]),
      ),
    })),
    nodos: [...nombres.values()],
    entradas: tablero.entradas,
    salidas: tablero.salidas,
    nodoDe: Object.fromEntries(uniones.terminales().map((terminal) => [terminal, nodo(terminal)])),
  };
}

/** Cajas que se contienen a sí mismas, directamente o a través de otras. */
function cajaCircular(tablero: Tablero, cajon: Cajon, abiertas: readonly IdCaja[]): IdCaja | null {
  for (const { clase } of tablero.piezas) {
    const caja = cajon[clase];
    if (caja === undefined) continue;
    if (abiertas.includes(clase)) return clase;
    const dentro = cajaCircular(caja.tablero, cajon, [...abiertas, clase]);
    if (dentro !== null) return dentro;
  }
  return null;
}

function primeroRepetido(nombres: readonly string[]): string | null {
  return nombres.find((nombre, posicion) => nombres.indexOf(nombre) !== posicion) ?? null;
}

/** Por qué no se puede construir este tablero. Vacío si se puede, aunque luego no haga nada útil. */
export function defectosDeTablero(tablero: Tablero, cajon: Cajon): readonly string[] {
  const repetido = primeroRepetido([
    VDD,
    GND,
    ...tablero.entradas,
    ...tablero.salidas,
    ...tablero.piezas.map(({ id }) => id),
  ]);
  if (repetido !== null) return [`Hay dos cosas que se llaman «${repetido}»`];

  const rara = tablero.piezas.find(
    ({ clase }) => !esInterruptor(clase) && clase !== RESISTENCIA && cajon[clase] === undefined,
  );
  if (rara !== undefined) return [`La pieza «${rara.id}» es de una clase que no existe: «${rara.clase}»`];

  const circular = cajaCircular(tablero, cajon, []);
  if (circular !== null) return [`La caja «${circular}» se contiene a sí misma`];

  const conocidos = new Set([
    VDD,
    GND,
    ...tablero.entradas,
    ...tablero.salidas,
    ...tablero.piezas.flatMap(({ id, clase }) =>
      terminalesDe(clase, cajon).map((terminal) => `${id}/${terminal}`),
    ),
  ]);
  const suelto = tablero.cables.flat().find((terminal) => !conocidos.has(terminal));
  if (suelto !== undefined) return [`Un cable llega a «${suelto}», que no existe`];

  const { nodoDe } = aplanar(tablero, cajon);
  if (nodoDe[VDD] === nodoDe[GND]) return ['Los cables unen la alimentación con tierra'];
  return tablero.entradas.flatMap((entrada, posicion) => {
    if (nodoDe[entrada] === nodoDe[VDD]) return [`La entrada «${entrada}» está unida a la alimentación`];
    if (nodoDe[entrada] === nodoDe[GND]) return [`La entrada «${entrada}» está unida a tierra`];
    const anterior = tablero.entradas.slice(0, posicion).find((otra) => nodoDe[otra] === nodoDe[entrada]);
    return anterior === undefined ? [] : [`Las entradas «${anterior}» y «${entrada}» están unidas`];
  });
}
