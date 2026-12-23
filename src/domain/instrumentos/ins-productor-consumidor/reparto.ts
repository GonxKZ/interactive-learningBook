/**
 * Dos hilos piden y liberan bloques iguales, y tres maneras de decidir a quién vuelve un bloque liberado.
 * Aquí están el estado y las reglas, sin una palabra de lo que se lee.
 */
export type Hilo = 1 | 2;

/** Quién se queda un bloque cuando se libera. */
export type Reparto = 'se-lo-queda' | 'a-su-dueno' | 'hoard';

export const BLOQUES_POR_TROZO = 4;
/** Los trozos que caben en el dibujo. */
export const TROZOS_COMO_MUCHO = 12;
/** La fracción sin usar que Hoard consiente, y los trozos libres que consiente aunque pase de ella. */
export const FRACCION_VACIA = 1 / 4;
export const TROZOS_DE_MARGEN = 1;

/** El trozo, contando desde 1, y el sitio dentro de él, contando desde 0. */
export interface Sitio {
  readonly trozo: number;
  readonly lugar: number;
}

export interface Trozo {
  /** De qué montón es ahora. Solo Hoard los cambia de montón. */
  readonly de: Hilo | 'global';
  /** El nombre del objeto que hay en cada bloque, o nada si está libre. */
  readonly bloques: readonly (string | null)[];
}

export interface Reparticion {
  readonly reparto: Reparto;
  /** El trozo 1 está en el lugar 0. */
  readonly trozos: readonly Trozo[];
  /** Los huecos que cada hilo tiene a mano. El último en entrar es el primero en salir. */
  readonly listas: Readonly<Record<Hilo, readonly Sitio[]>>;
  /** Lo que otros hilos han devuelto a cada uno y todavía no ha recogido. */
  readonly buzones: Readonly<Record<Hilo, readonly Sitio[]>>;
}

export const VACIA = (reparto: Reparto): Reparticion => ({
  reparto,
  trozos: [],
  listas: { 1: [], 2: [] },
  buzones: { 1: [], 2: [] },
});

export const enUso = ({ bloques }: Trozo): number => bloques.filter((objeto) => objeto !== null).length;

const LUGARES = Array.from({ length: BLOQUES_POR_TROZO }, (_, lugar) => lugar);

/** Los trozos de un montón, con su número. */
export const trozosDe = (
  { trozos }: Reparticion,
  de: Trozo['de'],
): readonly (Trozo & { readonly numero: number })[] =>
  trozos.flatMap((trozo, puesto) => (trozo.de === de ? [{ ...trozo, numero: puesto + 1 }] : []));

export interface Cuenta {
  /** Bloques en uso del montón, la *u* del artículo. */
  readonly enUso: number;
  /** Bloques que caben en sus trozos, la *a*. */
  readonly recibidos: number;
}

export const cuentaDe = (reparticion: Reparticion, de: Trozo['de']): Cuenta => {
  const suyos = trozosDe(reparticion, de);
  return {
    enUso: suyos.reduce((total, trozo) => total + enUso(trozo), 0),
    recibidos: suyos.length * BLOQUES_POR_TROZO,
  };
};

/** Hoard suelta un trozo cuando se cumplen las dos cosas a la vez. */
export const demasiadoVacio = ({ enUso: usados, recibidos }: Cuenta): boolean =>
  usados < recibidos - TROZOS_DE_MARGEN * BLOQUES_POR_TROZO && usados < (1 - FRACCION_VACIA) * recibidos;

const conTrozo = (
  reparticion: Reparticion,
  numero: number,
  cambio: (trozo: Trozo) => Trozo,
): Reparticion => ({
  ...reparticion,
  trozos: reparticion.trozos.map((trozo, puesto) => (puesto + 1 === numero ? cambio(trozo) : trozo)),
});

const conObjeto = (reparticion: Reparticion, sitio: Sitio, objeto: string | null): Reparticion =>
  conTrozo(reparticion, sitio.trozo, (trozo) => ({
    ...trozo,
    bloques: trozo.bloques.map((actual, lugar) => (lugar === sitio.lugar ? objeto : actual)),
  }));

/** Dónde está un objeto. */
export function buscar({ trozos }: Reparticion, objeto: string): Sitio | null {
  for (const [puesto, { bloques }] of trozos.entries()) {
    const lugar = bloques.indexOf(objeto);
    if (lugar !== -1) return { trozo: puesto + 1, lugar };
  }
  return null;
}

/** De dónde puede sacar ahora mismo un bloque un hilo. */
export type Fuente =
  | { readonly tipo: 'hueco'; readonly sitio: Sitio }
  | { readonly tipo: 'buzon' | 'sistema' | 'agotada' }
  | { readonly tipo: 'global'; readonly trozo: number };

export function dondeHay(reparticion: Reparticion, hilo: Hilo): Fuente {
  const { reparto, listas, buzones, trozos } = reparticion;
  const nuevo: Fuente = { tipo: trozos.length < TROZOS_COMO_MUCHO ? 'sistema' : 'agotada' };
  if (reparto === 'hoard') {
    const conSitio = (de: Trozo['de']) =>
      trozosDe(reparticion, de)
        .filter((trozo) => enUso(trozo) < BLOQUES_POR_TROZO)
        .toSorted((uno, otro) => enUso(otro) - enUso(uno));
    const [suyo] = conSitio(hilo);
    if (suyo !== undefined) {
      return { tipo: 'hueco', sitio: { trozo: suyo.numero, lugar: suyo.bloques.indexOf(null) } };
    }
    const [comun] = conSitio('global');
    return comun === undefined ? nuevo : { tipo: 'global', trozo: comun.numero };
  }
  const sitio = listas[hilo].at(-1);
  if (sitio !== undefined) return { tipo: 'hueco', sitio };
  return buzones[hilo].length > 0 ? { tipo: 'buzon' } : nuevo;
}

/** El sistema da un trozo entero, y sus bloques quedan libres para el hilo que lo pidió. */
export function traerTrozo(reparticion: Reparticion, hilo: Hilo): Reparticion {
  const trozo = reparticion.trozos.length + 1;
  const nuevos = LUGARES.toReversed().map((lugar) => ({ trozo, lugar }));
  return {
    ...reparticion,
    trozos: [...reparticion.trozos, { de: hilo, bloques: LUGARES.map(() => null) }],
    listas:
      reparticion.reparto === 'hoard'
        ? reparticion.listas
        : { ...reparticion.listas, [hilo]: [...reparticion.listas[hilo], ...nuevos] },
  };
}

export const recogerBuzon = (reparticion: Reparticion, hilo: Hilo): Reparticion => ({
  ...reparticion,
  listas: { ...reparticion.listas, [hilo]: reparticion.buzones[hilo] },
  buzones: { ...reparticion.buzones, [hilo]: [] },
});

export const cambiarDeMonton = (reparticion: Reparticion, trozo: number, de: Trozo['de']): Reparticion =>
  conTrozo(reparticion, trozo, (actual) => ({ ...actual, de }));

/** Pone el objeto en un hueco que este hilo tiene a mano. */
export function ocupar(reparticion: Reparticion, hilo: Hilo, sitio: Sitio, objeto: string): Reparticion {
  const listas =
    reparticion.reparto === 'hoard'
      ? reparticion.listas
      : { ...reparticion.listas, [hilo]: reparticion.listas[hilo].slice(0, -1) };
  return conObjeto({ ...reparticion, listas }, sitio, objeto);
}

export type Destino = 'lista' | 'buzon' | 'trozo';

/** A dónde va el bloque que un hilo acaba de liberar. */
export function destinoDe({ reparto, trozos }: Reparticion, hilo: Hilo, sitio: Sitio): Destino {
  if (reparto === 'hoard') return 'trozo';
  if (reparto === 'se-lo-queda') return 'lista';
  return trozos[sitio.trozo - 1]?.de === hilo ? 'lista' : 'buzon';
}

export function soltar(reparticion: Reparticion, hilo: Hilo, sitio: Sitio): Reparticion {
  const libre = conObjeto(reparticion, sitio, null);
  const destino = destinoDe(reparticion, hilo, sitio);
  const amo = reparticion.trozos[sitio.trozo - 1]?.de;
  if (destino === 'trozo' || amo === undefined || amo === 'global') return libre;
  if (destino === 'lista') {
    return { ...libre, listas: { ...libre.listas, [hilo]: [...libre.listas[hilo], sitio] } };
  }
  return { ...libre, buzones: { ...libre.buzones, [amo]: [...libre.buzones[amo], sitio] } };
}

/** El trozo que Hoard manda al montón global, o nada si el montón no está demasiado vacío. */
export function elQueSobra(reparticion: Reparticion, hilo: Hilo): number | null {
  if (reparticion.reparto !== 'hoard' || !demasiadoVacio(cuentaDe(reparticion, hilo))) return null;
  const [vacio] = trozosDe(reparticion, hilo).toSorted((uno, otro) => enUso(uno) - enUso(otro));
  return vacio?.numero ?? null;
}
