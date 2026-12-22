/**
 * Dónde deja cada trozo de memoria el `malloc` de glibc 2.43.
 *
 * Al empezar los pone seguidos, uno detrás de otro. Cuando se liberan y se vuelven a pedir, la posición
 * depende del orden en que se liberaron, y al cabo de un rato los vecinos en la estructura ya no son
 * vecinos en la memoria. Este módulo repite las decisiones de `malloc.c` con un solo hilo y trozos que no
 * llegan a pedirse aparte con `mmap`:
 *
 * - De cada tamaño, los 16 últimos liberados quedan en la caché del hilo («tcache») y salen por orden
 *   inverso.
 * - Los demás se juntan con los trozos libres que tengan al lado y van a unas listas ordenadas por
 *   tamaño. Al pedir, se corta el trozo más pequeño que sirva, por su principio.
 * - Si nada sirve, se corta de la cima, la parte del montón que aún no ha usado nadie.
 *
 * Las posiciones son bytes desde el principio del montón y señalan lo que recibe el programa, que está
 * 16 bytes después de donde empieza el trozo. `pruebas/lab08/asignador` lo compara con el `malloc` de
 * verdad.
 */
import { enteroEntre } from './numeros.ts';

type Lista = readonly number[];
type PorPosicion = Readonly<Record<string, number>>;

export interface Monton {
  /** Dónde empieza lo que nadie ha usado nunca. */
  readonly cima: number;
  /**
   * Lo que mide cada trozo pedido y sin liberar, por su posición. Van por páginas para no copiarlos todos
   * cada vez que cambia uno: véase `trozosEnUso`.
   */
  readonly enUso: Readonly<Record<string, PorPosicion>>;
  /** La caché del hilo, por tamaño. El último que entró es el primero que sale. */
  readonly recientes: Readonly<Record<string, Lista>>;
  /** Lo que mide cada trozo libre que no está en la caché del hilo. */
  readonly libres: PorPosicion;
  /** Las listas de trozos libres, por su número en `malloc.c`. El primero que sale es el último. */
  readonly listas: Readonly<Record<string, Lista>>;
  /** Trozos que esperan a que alguien los mire para ir a su lista. El más antiguo es el último. */
  readonly porOrdenar: Lista;
  /** El resto del último trozo que se cortó: si es el único por ordenar, se sigue cortando de él. */
  readonly resto: number | null;
}

/** Trozos de cada tamaño que guarda la caché del hilo (`TCACHE_FILL_COUNT`, 16 desde glibc 2.42). */
export const CABEN_EN_RECIENTES = 16;
/** El trozo más grande que entra en la caché del hilo: 1.032 bytes para el programa. */
const MAXIMO_RECIENTE = 1040;
/** Desde este tamaño, un trozo libre va a las listas grandes (`MIN_LARGE_SIZE`). */
const TROZO_GRANDE = 1024;
/** Lo que mide el trozo más pequeño (`MINSIZE`). */
const TROZO_MINIMO = 32;
/** Lo que hay entre el principio de un trozo y lo que recibe el programa. */
const CABECERA = 16;

export const MONTON_NUEVO: Monton = {
  cima: CABECERA,
  enUso: {},
  recientes: {},
  libres: {},
  listas: {},
  porOrdenar: [],
  resto: null,
};

/** Dónde empieza el montón de las mesas. */
export const BASE = 0x1_0000;
const LINEA = 64;
/** `malloc` solo promete direcciones múltiplo de 16. */
const ALINEACION = 16;

/**
 * A cuántos bytes del principio de una línea de caché cae lo primero que da `malloc`: 0, 16, 32 o 48. Un
 * programa no lo elige, y de eso depende qué queda a caballo entre dos líneas.
 */
export const normalizarPrincipio = (principio: number): number =>
  Math.floor(enteroEntre(principio, 0, LINEA - 1) / ALINEACION) * ALINEACION;

export const direccionEnElMonton = (principio: number, posicion: number): number =>
  BASE + principio + posicion - CABECERA;
export const posicionEnElMonton = (principio: number, direccion: number): number =>
  direccion - BASE - principio + CABECERA;

/** Lo que ocupa de verdad un trozo de `bytes`: con 8 de cabecera y redondeado a 16. */
export const trozoDe = (bytes: number): number => Math.max(TROZO_MINIMO, Math.ceil((bytes + 8) / 16) * 16);

/** Los tramos de `largebin_index_64`: hasta qué cociente llega cada uno y qué número le toca. */
const TRAMOS = [
  { bits: 6, tope: 48, base: 48 },
  { bits: 9, tope: 20, base: 91 },
  { bits: 12, tope: 10, base: 110 },
  { bits: 15, tope: 4, base: 119 },
  { bits: 18, tope: 2, base: 124 },
] as const;

/** La lista que le toca a un trozo libre de este tamaño (`bin_index`). */
export function listaDe(trozo: number): number {
  if (trozo < TROZO_GRANDE) return trozo / 16;
  const tramo = TRAMOS.find(({ bits, tope }) => trozo >>> bits <= tope);
  return tramo === undefined ? 126 : tramo.base + (trozo >>> tramo.bits);
}

const sin = (registro: PorPosicion, posicion: number): PorPosicion => {
  const { [String(posicion)]: _, ...resto } = registro;
  return resto;
};

/** Lo que mide un trozo libre. */
const medida = ({ libres }: Monton, posicion: number): number => libres[posicion] ?? 0;

/** Quita un trozo libre de donde esté: de su lista o de los que esperan. */
function sacar(monton: Monton, posicion: number): Monton {
  const numero = listaDe(medida(monton, posicion));
  const lista = monton.listas[numero] ?? [];
  return {
    ...monton,
    libres: sin(monton.libres, posicion),
    listas: { ...monton.listas, [numero]: lista.filter((otro) => otro !== posicion) },
    porOrdenar: monton.porOrdenar.filter((otro) => otro !== posicion),
  };
}

/** Pone un trozo en la lista de su tamaño. Las pequeñas son colas; las grandes van de mayor a menor. */
function archivar(monton: Monton, posicion: number): Monton {
  const suya = medida(monton, posicion);
  const numero = listaDe(suya);
  const lista = monton.listas[numero] ?? [];
  const con = (nueva: Lista): Monton => ({ ...monton, listas: { ...monton.listas, [numero]: nueva } });
  if (suya < TROZO_GRANDE) return con([posicion, ...lista]);
  const primero = lista.findIndex((otro) => medida(monton, otro) <= suya);
  if (primero === -1) return con([...lista, posicion]);
  // Entre los de su mismo tamaño entra el segundo: así `malloc` no toca los enlaces entre tamaños.
  const hayIgual = medida(monton, lista[primero] ?? posicion) === suya;
  return con(lista.toSpliced(hayIgual ? primero + 1 : primero, 0, posicion));
}

export interface Entrega {
  readonly monton: Monton;
  readonly posicion: number;
}

const PAGINA = 1024;
const paginaDe = (posicion: number): number => Math.floor(posicion / PAGINA);

/** Los trozos pedidos y sin liberar: lo que mide cada uno, por su posición. */
export const trozosEnUso = ({ enUso }: Monton): PorPosicion =>
  Object.fromEntries(Object.values(enUso).flatMap((pagina) => Object.entries(pagina)));

function entregar(monton: Monton, posicion: number, trozo: number): Entrega {
  const pagina = paginaDe(posicion);
  const suya = { ...monton.enUso[pagina], [posicion]: trozo };
  return { monton: { ...monton, enUso: { ...monton.enUso, [pagina]: suya } }, posicion };
}

/** Entrega el principio de un trozo libre y deja el resto por ordenar, si da para otro. */
function cortar(monton: Monton, posicion: number, trozo: number, apuntarResto: boolean): Entrega {
  const entero = medida(monton, posicion);
  const sacado = sacar(monton, posicion);
  const sobra = entero - trozo;
  if (sobra < TROZO_MINIMO) return entregar(sacado, posicion, entero);
  const resto = posicion + trozo;
  return entregar(
    {
      ...sacado,
      libres: { ...sacado.libres, [resto]: sobra },
      porOrdenar: [resto, ...sacado.porOrdenar],
      resto: apuntarResto ? resto : sacado.resto,
    },
    posicion,
    trozo,
  );
}

const recientesDe = ({ recientes }: Monton, trozo: number): Lista => recientes[trozo] ?? [];

function sacarReciente(monton: Monton, trozo: number): Entrega | null {
  const suyos = recientesDe(monton, trozo);
  const ultimo = suyos.at(-1);
  if (ultimo === undefined) return null;
  return entregar(
    { ...monton, recientes: { ...monton.recientes, [trozo]: suyos.slice(0, -1) } },
    ultimo,
    trozo,
  );
}

const guardarReciente = (monton: Monton, posicion: number, trozo: number): Monton => ({
  ...monton,
  recientes: { ...monton.recientes, [trozo]: [...recientesDe(monton, trozo), posicion] },
});

const cabeReciente = (monton: Monton, trozo: number): boolean =>
  trozo <= MAXIMO_RECIENTE && recientesDe(monton, trozo).length < CABEN_EN_RECIENTES;

/** El hueco justo que lleva más tiempo en una lista pequeña. Los que son iguales pasan a la caché del hilo. */
function buscarJusto(monton: Monton, trozo: number): Entrega | null {
  const justos = trozo < TROZO_GRANDE ? (monton.listas[listaDe(trozo)] ?? []) : [];
  const masViejo = justos.at(-1);
  if (masViejo === undefined) return null;
  let actual = sacar(monton, masViejo);
  for (const otro of justos.slice(0, -1).toReversed()) {
    if (!cabeReciente(actual, trozo)) break;
    actual = guardarReciente(sacar(actual, otro), otro, trozo);
  }
  return entregar(actual, masViejo, trozo);
}

/** Manda cada trozo que esperaba a su lista, del más viejo al más nuevo, por si alguno sirve tal cual. */
function ordenar(monton: Monton, trozo: number): Entrega | Monton {
  let actual = monton;
  let guardado = false;
  for (let viejo = actual.porOrdenar.at(-1); viejo !== undefined; viejo = actual.porOrdenar.at(-1)) {
    const suya = medida(actual, viejo);
    const esElResto = actual.porOrdenar.length === 1 && viejo === actual.resto;
    if (trozo < TROZO_GRANDE && esElResto && suya > trozo + TROZO_MINIMO)
      return cortar(actual, viejo, trozo, true);
    if (suya === trozo) {
      if (!cabeReciente(actual, trozo)) return entregar(sacar(actual, viejo), viejo, trozo);
      actual = guardarReciente(sacar(actual, viejo), viejo, trozo);
      guardado = true;
    } else {
      actual = archivar({ ...actual, porOrdenar: actual.porOrdenar.slice(0, -1) }, viejo);
    }
  }
  return (guardado ? sacarReciente(actual, trozo) : null) ?? actual;
}

/** El trozo libre más pequeño que sirve, o `null` si no hay ninguno. */
function elMasPequenoQueSirva(monton: Monton, trozo: number): number | null {
  const suya = listaDe(trozo);
  if (trozo >= TROZO_GRANDE) {
    // En su propia lista puede haber más pequeños. Entre los iguales no se saca el primero.
    const sirven = (monton.listas[suya] ?? []).filter((otro) => medida(monton, otro) >= trozo);
    const menor = sirven.at(-1);
    if (menor !== undefined) {
      const iguales = sirven.filter((otro) => medida(monton, otro) === medida(monton, menor));
      return iguales[1] ?? menor;
    }
  }
  const mayores = Object.keys(monton.listas)
    .map(Number)
    .filter((numero) => numero > suya && (monton.listas[numero] ?? []).length > 0);
  return monton.listas[Math.min(...mayores)]?.at(-1) ?? null;
}

/** `malloc(bytes)`. */
export function pedir(monton: Monton, bytes: number): Entrega {
  const trozo = trozoDe(bytes);
  const enseguida = sacarReciente(monton, trozo) ?? buscarJusto(monton, trozo);
  if (enseguida !== null) return enseguida;
  const ordenado = ordenar(monton, trozo);
  if ('posicion' in ordenado) return ordenado;
  const elegido = elMasPequenoQueSirva(ordenado, trozo);
  if (elegido !== null) {
    const deSuLista = listaDe(medida(ordenado, elegido)) === listaDe(trozo);
    return cortar(ordenado, elegido, trozo, trozo < TROZO_GRANDE && !deSuLista);
  }
  return entregar({ ...ordenado, cima: ordenado.cima + trozo }, ordenado.cima, trozo);
}

/** `free` de lo que hay en una posición. Lo que no se ha pedido no se puede liberar: se queda igual. */
export function liberar(monton: Monton, posicion: number): Monton {
  const pagina = paginaDe(posicion);
  const suyos = monton.enUso[pagina] ?? {};
  const trozo = suyos[posicion];
  if (trozo === undefined) return monton;
  let actual: Monton = { ...monton, enUso: { ...monton.enUso, [pagina]: sin(suyos, posicion) } };
  if (cabeReciente(actual, trozo)) return guardarReciente(actual, posicion, trozo);
  let [desde, suya] = [posicion, trozo];
  const anterior = Object.entries(actual.libres).find(([otro, mide]) => Number(otro) + mide === posicion);
  if (anterior !== undefined) {
    desde = Number(anterior[0]);
    suya += anterior[1];
    actual = sacar(actual, desde);
  }
  const final = posicion + trozo;
  if (final === actual.cima) return { ...actual, cima: desde };
  if (actual.libres[final] !== undefined) {
    suya += medida(actual, final);
    actual = sacar(actual, final);
  }
  const conTrozo: Monton = { ...actual, libres: { ...actual.libres, [desde]: suya } };
  // Los pequeños van directos a su lista; los grandes esperan una oportunidad antes de archivarse.
  return suya < TROZO_GRANDE
    ? archivar(conTrozo, desde)
    : { ...conTrozo, porOrdenar: [desde, ...conTrozo.porOrdenar] };
}
