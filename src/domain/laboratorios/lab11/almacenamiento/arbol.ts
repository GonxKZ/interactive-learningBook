/**
 * Un B+-tree en páginas, con su caché, su registro de escritura anticipada y su recuperación.
 *
 * Los valores están solo en las hojas. La raíz es siempre la página 1: cuando se llena, su contenido baja a
 * dos páginas nuevas y ella pasa a señalarlas, así que nadie tiene que apuntar en otro sitio cuál es la raíz.
 *
 * Cada página lleva el número del último apunte que la cambió. Al rehacer el registro después de un corte,
 * ese número dice si el cambio ya había llegado al disco.
 */
import { buscarCelda, conCelda, sinClave } from './comun.ts';
import type { Celda, Escritura, Medidas, Regla } from './comun.ts';

export const RAIZ = 1;

export type Pagina =
  | {
      readonly tipo: 'hoja';
      readonly id: number;
      readonly lsn: number;
      readonly celdas: readonly Celda[];
    }
  | {
      readonly tipo: 'rama';
      readonly id: number;
      readonly lsn: number;
      /** Entre dos hijos, la clave más pequeña que puede haber en el de la derecha. */
      readonly claves: readonly number[];
      readonly hijos: readonly number[];
    };

/** Un apunte del registro. */
export type Apunte =
  | { readonly tipo: 'cambio'; readonly lsn: number; readonly pagina: number; readonly escritura: Escritura }
  | {
      /** Páginas enteras: una división, o el primer cambio de una página desde el último punto de control. */
      readonly tipo: 'paginas';
      readonly lsn: number;
      readonly paginas: readonly Pagina[];
      readonly escritura: Escritura;
    };

export interface Marco {
  readonly pagina: Pagina;
  /** Si tiene cambios que el disco no tiene. */
  readonly sucia: boolean;
}

/** Cuántas celdas caben en una hoja y cuántos hijos en una rama. */
export interface Capacidades {
  readonly porHoja: number;
  readonly porRama: number;
}

/** Lo que cada página gasta en sí misma, y lo que ocupa señalar a otra. */
const CABECERA_DE_PAGINA = 16;
const PUNTERO = 8;

export const capacidadesDe = ({ pagina, celda, clave }: Medidas): Capacidades => ({
  porHoja: Math.max(2, Math.floor((pagina - CABECERA_DE_PAGINA) / celda)),
  porRama: Math.max(3, Math.floor((pagina - CABECERA_DE_PAGINA + clave) / (clave + PUNTERO))),
});

export interface Arbol {
  readonly clase: 'arbol';
  /** En el disco. Una página a medio escribir no se puede leer: es `null`. */
  readonly disco: Readonly<Record<number, Pagina | null>>;
  readonly registro: readonly Apunte[];
  /** El número del último apunte cuando se hizo el último punto de control. */
  readonly control: number;
  /** En memoria: la caché, de la usada hace más tiempo a la más reciente, y los apuntes sin escribir. */
  readonly cache: readonly Marco[];
  readonly porEscribir: readonly Apunte[];
  readonly ultimoLsn: number;
  readonly ultimaPagina: number;
}

const HOJA_VACIA: Pagina = { tipo: 'hoja', id: RAIZ, lsn: 0, celdas: [] };

export const arbolVacio = (): Arbol => ({
  clase: 'arbol',
  disco: { [RAIZ]: HOJA_VACIA },
  registro: [],
  control: 0,
  cache: [],
  porEscribir: [],
  ultimoLsn: 0,
  ultimaPagina: RAIZ,
});

export const enCache = ({ cache }: Arbol, id: number): Pagina | undefined =>
  cache.find(({ pagina }) => pagina.id === id)?.pagina;

/** La página como está ahora, esté donde esté. */
export const paginaDe = (arbol: Arbol, id: number): Pagina | null =>
  enCache(arbol, id) ?? arbol.disco[id] ?? null;

/** Por qué hijo sigue la búsqueda de una clave. */
export function hijoPara({ claves, hijos }: Extract<Pagina, { tipo: 'rama' }>, clave: number): number {
  let lugar = 0;
  while (lugar < claves.length && (claves[lugar] ?? 0) <= clave) lugar += 1;
  return hijos[lugar] ?? RAIZ;
}

/** Por dónde se sigue hacia la hoja de la derecha: las ramas que se comparten y la primera clave que le toca. */
export function haciaLaDerecha(
  arbol: Arbol,
  camino: readonly number[],
  clave: number,
): { readonly camino: readonly number[]; readonly desde: number } | null {
  for (let piso = camino.length - 2; piso >= 0; piso -= 1) {
    const pagina = paginaDe(arbol, camino[piso] ?? RAIZ);
    const desde = pagina?.tipo === 'rama' ? pagina.claves.find((una) => una > clave) : undefined;
    if (desde !== undefined) return { camino: camino.slice(0, piso + 1), desde };
  }
  return null;
}

export const bytesDe = (apunte: Apunte, { pagina, celda, clave, cabeceraDeApunte }: Medidas): number =>
  cabeceraDeApunte +
  (apunte.tipo === 'paginas' ? apunte.paginas.length * pagina : apunte.escritura.borra ? clave : celda);

export const bytesDeApuntes = (apuntes: readonly Apunte[], medidas: Medidas): number =>
  apuntes.reduce((suma, apunte) => suma + bytesDe(apunte, medidas), 0);

/** Los apuntes que hay en memoria pasan al disco. */
export function forzarRegistro(arbol: Arbol): {
  readonly arbol: Arbol;
  readonly escritos: readonly Apunte[];
} {
  if (arbol.porEscribir.length === 0) return { arbol, escritos: [] };
  return {
    arbol: { ...arbol, registro: [...arbol.registro, ...arbol.porEscribir], porEscribir: [] },
    escritos: arbol.porEscribir,
  };
}

export interface PaginaEscrita {
  readonly pagina: number;
  /** Los apuntes que han tenido que ir por delante. */
  readonly apuntes: readonly Apunte[];
  /** Si se ha ido la luz a mitad. */
  readonly aMedias: boolean;
}

/** Escribe una página de la caché en el disco. Su apunte tiene que estar antes en el registro. */
export function escribirPagina(
  arbol: Arbol,
  id: number,
  quitadas: readonly Regla[],
  aMedias = false,
): { readonly arbol: Arbol; readonly escrita: PaginaEscrita } {
  const marco = arbol.cache.find(({ pagina }) => pagina.id === id);
  if (marco === undefined) return { arbol, escrita: { pagina: id, apuntes: [], aMedias } };
  const hayQueApuntar =
    arbol.porEscribir.some(({ lsn }) => lsn <= marco.pagina.lsn) &&
    !quitadas.includes('apuntar-antes-de-escribir-la-pagina');
  const { arbol: con, escritos } = hayQueApuntar ? forzarRegistro(arbol) : { arbol, escritos: [] };
  return {
    arbol: {
      ...con,
      disco: { ...con.disco, [id]: aMedias ? null : marco.pagina },
      cache: con.cache.map((uno) => (uno.pagina.id === id ? { ...uno, sucia: false } : uno)),
    },
    escrita: { pagina: id, apuntes: escritos, aMedias },
  };
}

export interface Visita {
  readonly arbol: Arbol;
  readonly pagina: Pagina;
  /** Si estaba en la caché. */
  readonly acierto: boolean;
  /** Las que han salido de la caché para hacerle sitio, y cuáles se han tenido que escribir. */
  readonly salen: readonly { readonly pagina: number; readonly escrita: PaginaEscrita | null }[];
}

/** Trae una página a la caché. Si no cabe, sale la que lleva más tiempo sin usarse, menos las `sujetas`. */
export function visitar(
  arbol: Arbol,
  id: number,
  sujetas: readonly number[],
  marcos: number,
  quitadas: readonly Regla[],
): Visita {
  const esta = arbol.cache.find(({ pagina }) => pagina.id === id);
  if (esta !== undefined) {
    const cache = [...arbol.cache.filter((marco) => marco !== esta), esta];
    return { arbol: { ...arbol, cache }, pagina: esta.pagina, acierto: true, salen: [] };
  }
  let con = arbol;
  const salen: Visita['salen'][number][] = [];
  while (con.cache.length >= marcos) {
    const victima = con.cache.find(({ pagina }) => !sujetas.includes(pagina.id));
    if (victima === undefined) break;
    const suya = victima.pagina.id;
    const guardada = victima.sucia ? escribirPagina(con, suya, quitadas) : null;
    con = guardada?.arbol ?? con;
    con = { ...con, cache: con.cache.filter(({ pagina }) => pagina.id !== suya) };
    salen.push({ pagina: suya, escrita: guardada?.escrita ?? null });
  }
  // Una página rota se lee como una hoja sin nada: lo que tenía se ha perdido.
  const pagina = con.disco[id] ?? { ...HOJA_VACIA, id };
  return {
    arbol: { ...con, cache: [...con.cache, { pagina, sucia: false }] },
    pagina,
    acierto: false,
    salen,
  };
}

function conEscritura(
  hoja: Extract<Pagina, { tipo: 'hoja' }>,
  escritura: Escritura,
): Extract<Pagina, { tipo: 'hoja' }> {
  const { clave, version, borra } = escritura;
  const celdas = borra ? sinClave(hoja.celdas, clave) : conCelda(hoja.celdas, { clave, version });
  return { ...hoja, celdas };
}

/** Lo que hay que cambiar cuando una hoja no da más de sí. */
interface Reparto {
  readonly cambiadas: readonly Pagina[];
  readonly ultimaPagina: number;
}

/** Parte una página por la mitad. Devuelve las dos y la clave que las separa. */
function partir(pagina: Pagina, idIzquierda: number, idDerecha: number): readonly [Pagina, number, Pagina] {
  if (pagina.tipo === 'hoja') {
    const mitad = Math.ceil(pagina.celdas.length / 2);
    const derecha = pagina.celdas.slice(mitad);
    return [
      { ...pagina, id: idIzquierda, celdas: pagina.celdas.slice(0, mitad) },
      derecha[0]?.clave ?? 0,
      { ...pagina, id: idDerecha, celdas: derecha },
    ];
  }
  const mitad = Math.ceil(pagina.hijos.length / 2);
  return [
    {
      ...pagina,
      id: idIzquierda,
      claves: pagina.claves.slice(0, mitad - 1),
      hijos: pagina.hijos.slice(0, mitad),
    },
    pagina.claves[mitad - 1] ?? 0,
    { ...pagina, id: idDerecha, claves: pagina.claves.slice(mitad), hijos: pagina.hijos.slice(mitad) },
  ];
}

const seSale = (pagina: Pagina, { porHoja, porRama }: Capacidades): boolean =>
  pagina.tipo === 'hoja' ? pagina.celdas.length > porHoja : pagina.hijos.length > porRama;

/** Divide de abajo arriba lo que haga falta. `camino` va de la raíz a la hoja, que ya tiene la celda de más. */
function repartir(camino: readonly Pagina[], ultimaPagina: number, capacidades: Capacidades): Reparto {
  const cambiadas: Pagina[] = [];
  const pendientes = [...camino];
  let ultima = ultimaPagina;
  let sube: { readonly deja: number; readonly clave: number; readonly nueva: number } | null = null;
  for (let pagina = pendientes.pop(); pagina !== undefined; pagina = pendientes.pop()) {
    let actual = pagina;
    if (sube !== null && actual.tipo === 'rama') {
      const lugar = actual.hijos.indexOf(sube.deja);
      actual = {
        ...actual,
        claves: actual.claves.toSpliced(lugar, 0, sube.clave),
        hijos: actual.hijos.toSpliced(lugar + 1, 0, sube.nueva),
      };
    }
    if (!seSale(actual, capacidades)) {
      cambiadas.push(actual);
      break;
    }
    if (actual.id === RAIZ) {
      const [izquierda, clave, derecha] = partir(actual, ultima + 1, ultima + 2);
      ultima += 2;
      cambiadas.push(izquierda, derecha, {
        tipo: 'rama',
        id: RAIZ,
        lsn: actual.lsn,
        claves: [clave],
        hijos: [izquierda.id, derecha.id],
      });
      break;
    }
    const [izquierda, clave, derecha] = partir(actual, actual.id, ultima + 1);
    ultima += 1;
    cambiadas.push(izquierda, derecha);
    sube = { deja: izquierda.id, clave, nueva: derecha.id };
  }
  return { cambiadas, ultimaPagina: ultima };
}

export interface Cambio {
  readonly arbol: Arbol;
  readonly apunte: Apunte;
  /** Las páginas cambiadas. Si hay más de una, la hoja se ha dividido. */
  readonly cambiadas: readonly number[];
  readonly nuevas: readonly number[];
}

/** Cambia la hoja en la caché y prepara su apunte. Todo ocurre en memoria. */
export function cambiar(
  arbol: Arbol,
  camino: readonly number[],
  escritura: Escritura,
  capacidades: Capacidades,
  quitadas: readonly Regla[],
): Cambio | null {
  const paginas = camino.flatMap((id) => paginaDe(arbol, id) ?? []);
  const hoja = paginas.at(-1);
  if (hoja?.tipo !== 'hoja') return null;
  const lsn = arbol.ultimoLsn + 1;
  const con = conEscritura(hoja, escritura);
  const { cambiadas, ultimaPagina } = seSale(con, capacidades)
    ? repartir([...paginas.slice(0, -1), con], arbol.ultimaPagina, capacidades)
    : { cambiadas: [con], ultimaPagina: arbol.ultimaPagina };
  const conLsn = cambiadas.map((pagina): Pagina => ({ ...pagina, lsn }));
  const primeraVez = hoja.lsn <= arbol.control && !quitadas.includes('guardar-la-pagina-entera');
  const apunte: Apunte =
    conLsn.length > 1 || primeraVez
      ? { tipo: 'paginas', lsn, paginas: conLsn, escritura }
      : { tipo: 'cambio', lsn, pagina: hoja.id, escritura };
  const ids = conLsn.map(({ id }) => id);
  return {
    arbol: {
      ...arbol,
      cache: [
        ...arbol.cache.filter(({ pagina }) => !ids.includes(pagina.id)),
        ...conLsn.map((pagina) => ({ pagina, sucia: true })),
      ],
      porEscribir: [...arbol.porEscribir, apunte],
      ultimoLsn: lsn,
      ultimaPagina,
    },
    apunte,
    cambiadas: ids,
    nuevas: ids.filter((id) => id > arbol.ultimaPagina),
  };
}

/** Los cambios de una página que están solo en memoria: ni ella ni sus apuntes han llegado al disco. */
export const sinApuntar = ({ porEscribir }: Arbol, id: number): readonly Apunte[] =>
  porEscribir.filter((apunte) =>
    apunte.tipo === 'cambio' ? apunte.pagina === id : apunte.paginas.some((pagina) => pagina.id === id),
  );

/** Las páginas del disco que llevan un cambio que el registro no conoce. Con el registro por delante, ninguna. */
export function adelantadas({ disco, registro, control }: Arbol): readonly Pagina[] {
  const ultimo = registro.at(-1)?.lsn ?? control;
  return Object.values(disco).flatMap((pagina) => (pagina !== null && pagina.lsn > ultimo ? [pagina] : []));
}

/** Las páginas de la caché con cambios que el disco no tiene. */
export const sucias = ({ cache }: Arbol): readonly number[] =>
  cache.filter(({ sucia }) => sucia).map(({ pagina }) => pagina.id);

/** Todo lo apuntado está ya en las páginas del disco: se puede tirar, también lo que no llegó al registro. */
export const cerrarControl = (arbol: Arbol): Arbol => ({
  ...arbol,
  registro: [],
  porEscribir: [],
  control: arbol.ultimoLsn,
});

/** Se va la luz: queda el disco. Los últimos números se vuelven a saber al leer el registro. */
export const apagarArbol = (arbol: Arbol): Arbol => ({
  ...arbol,
  cache: [],
  porEscribir: [],
  ultimoLsn: arbol.control,
  ultimaPagina: Math.max(...Object.keys(arbol.disco).map(Number)),
});

/** Lo que encontraría una consulta, sin tocar la caché. */
export function buscarEnArbol(arbol: Arbol, clave: number): Celda | undefined {
  let pagina = paginaDe(arbol, RAIZ);
  for (let altura = 0; pagina?.tipo === 'rama' && altura < 12; altura += 1) {
    pagina = paginaDe(arbol, hijoPara(pagina, clave));
  }
  return pagina?.tipo === 'hoja' ? buscarCelda(pagina.celdas, clave) : undefined;
}

/**
 * Las hojas del disco que tienen una clave. No basta con bajar desde la raíz: una hoja recién partida
 * puede estar ya en el disco cuando todavía ninguna página del disco lleva a ella.
 */
export const hojasCon = (
  { disco }: Arbol,
  clave: number,
): readonly { readonly id: number; readonly version: number }[] =>
  Object.values(disco).flatMap((pagina) => {
    const celda = pagina?.tipo === 'hoja' ? buscarCelda(pagina.celdas, clave) : undefined;
    return pagina === null || celda === undefined ? [] : [{ id: pagina.id, version: celda.version }];
  });

export type Rehecho = 'aplicado' | 'ya-estaba' | 'pagina-rota';

/** Repite un apunte sobre las páginas que lo necesiten. */
export function rehacer(arbol: Arbol, apunte: Apunte): { readonly arbol: Arbol; readonly como: Rehecho } {
  const visto: Arbol = {
    ...arbol,
    ultimoLsn: Math.max(arbol.ultimoLsn, apunte.lsn),
    ultimaPagina: Math.max(
      arbol.ultimaPagina,
      ...(apunte.tipo === 'paginas' ? apunte.paginas.map(({ id }) => id) : [apunte.pagina]),
    ),
  };
  const poner = (con: Arbol, paginas: readonly Pagina[]): Arbol => {
    const ids = paginas.map(({ id }) => id);
    return {
      ...con,
      cache: [
        ...con.cache.filter(({ pagina }) => !ids.includes(pagina.id)),
        ...paginas.map((pagina) => ({ pagina, sucia: true })),
      ],
    };
  };
  if (apunte.tipo === 'paginas') {
    const faltan = apunte.paginas.filter(({ id }) => (paginaDe(arbol, id)?.lsn ?? -1) < apunte.lsn);
    return faltan.length === 0
      ? { arbol: visto, como: 'ya-estaba' }
      : { arbol: poner(visto, faltan), como: 'aplicado' };
  }
  const pagina = paginaDe(arbol, apunte.pagina);
  if (pagina === null) return { arbol: visto, como: 'pagina-rota' };
  // La raíz deja de ser una hoja al partirse, y entonces lleva un número mayor que el de sus cambios de antes.
  if (pagina.tipo === 'rama' || pagina.lsn >= apunte.lsn) return { arbol: visto, como: 'ya-estaba' };
  const rehecha: Pagina = { ...conEscritura(pagina, apunte.escritura), lsn: apunte.lsn };
  return { arbol: poner(visto, [rehecha]), como: 'aplicado' };
}

/** Las hojas alcanzables desde la raíz, de izquierda a derecha, y a qué altura está cada una. */
export function hojasDe(
  arbol: Arbol,
): readonly { readonly hoja: Extract<Pagina, { tipo: 'hoja' }>; readonly altura: number }[] {
  const recorrer = (id: number, altura: number): ReturnType<typeof hojasDe> => {
    const pagina = paginaDe(arbol, id);
    // Un árbol estropeado podría tener un ciclo: ninguno de estos pasa de unos pocos niveles.
    if (pagina === null || altura > 12) return [];
    return pagina.tipo === 'hoja'
      ? [{ hoja: pagina, altura }]
      : pagina.hijos.flatMap((hijo) => recorrer(hijo, altura + 1));
  };
  return recorrer(RAIZ, 0);
}

/** Todo lo que encontraría una consulta de cada clave, de menor a mayor. */
export const contenidoDelArbol = (arbol: Arbol): readonly Celda[] =>
  hojasDe(arbol).flatMap(({ hoja }) => hoja.celdas);

export const paginasUsadas = ({ disco, cache }: Arbol): number =>
  new Set([...Object.keys(disco).map(Number), ...cache.map(({ pagina }) => pagina.id)]).size;
