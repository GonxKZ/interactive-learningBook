/**
 * Tres maneras de repartir la misma RAM entre varios programas, y la cuenta que hace el procesador en
 * cada una para llegar de una dirección virtual a una física.
 *
 * La máquina es pequeña a propósito: 256 KiB de RAM, con el sistema operativo en los primeros 64, y
 * programas que ven un espacio de 48 KiB. Las reglas son las de las máquinas de verdad. Un x86 de 32 bits
 * sabe hacer las tres, y con uno se compara este módulo en `pruebas/base-y-limite/`.
 */

export const KIB = 1024;
export const MEMORIA = 256 * KIB;
/** El sistema operativo ocupa el principio de la RAM y no se mueve. */
export const SISTEMA = 64 * KIB;
/** Lo que mide el espacio de direcciones de cada programa. */
export const ESPACIO = 48 * KIB;
/** Cada tramo empieza en un múltiplo de esta cantidad, así que los dos bits altos dicen cuál es. */
export const TRAMO = 16 * KIB;
export const PAGINA = 4 * KIB;
/** Las que tiene la tabla de cada programa: una por página de su espacio. */
export const LINEAS = ESPACIO / PAGINA;
/** Las direcciones de los programas tienen 16 bits. */
export const DIRECCIONES = 64 * KIB;
export const esDireccion = (direccion: number): boolean =>
  Number.isInteger(direccion) && direccion >= 0 && direccion < DIRECCIONES;

export type Esquema = 'entero' | 'segmentos' | 'paginas';
export type Operacion = 'leer' | 'escribir' | 'ejecutar';
export type NombreDeTramo = 'codigo' | 'monton' | 'pila';

export const TRAMOS: readonly NombreDeTramo[] = ['codigo', 'monton', 'pila'];

/** Lo que de verdad usa un programa, en KiB: entre 1 y 16 de cada cosa. */
export interface Programa {
  readonly id: string;
  readonly codigo: number;
  readonly monton: number;
  readonly pila: number;
}

/** Una parte del espacio de direcciones, en direcciones virtuales. */
export interface Tramo {
  readonly nombre: NombreDeTramo;
  readonly desde: number;
  readonly tamano: number;
}

/** Un pedazo de RAM ocupado por un programa. */
export interface Zona {
  readonly programa: string;
  readonly tramo: 'espacio' | NombreDeTramo;
  /** Número de la página virtual que guarda; `null` si el reparto no va por páginas. */
  readonly pagina: number | null;
  readonly base: number;
  readonly tamano: number;
  /** Cuántos de sus bytes usa el programa. El resto está reservado y no le sirve a nadie. */
  readonly usados: number;
}

export interface Hueco {
  readonly base: number;
  readonly tamano: number;
}

/** Lo que se coloca de una vez: el espacio entero, un segmento o todas las páginas de un tramo. */
export type Trozo = Omit<Zona, 'base'> | readonly Omit<Zona, 'base'>[];

export function tramosDe({ codigo, monton, pila }: Programa): readonly Tramo[] {
  return [
    { nombre: 'codigo', desde: 0, tamano: codigo * KIB },
    { nombre: 'monton', desde: TRAMO, tamano: monton * KIB },
    { nombre: 'pila', desde: ESPACIO - pila * KIB, tamano: pila * KIB },
  ];
}

function paginasDe(programa: string, { nombre, desde, tamano }: Tramo): readonly Omit<Zona, 'base'>[] {
  const primera = Math.floor(desde / PAGINA);
  const ultima = Math.floor((desde + tamano - 1) / PAGINA);
  return Array.from({ length: ultima - primera + 1 }, (_, i) => {
    const pagina = primera + i;
    const principio = Math.max(desde, pagina * PAGINA);
    const final = Math.min(desde + tamano, (pagina + 1) * PAGINA);
    return { programa, tramo: nombre, pagina, tamano: PAGINA, usados: final - principio };
  });
}

export function trozosDe(esquema: Esquema, programa: Programa): readonly Trozo[] {
  const { id } = programa;
  const tramos = tramosDe(programa);
  switch (esquema) {
    case 'entero': {
      const usados = tramos.reduce((suma, { tamano }) => suma + tamano, 0);
      return [{ programa: id, tramo: 'espacio', pagina: null, tamano: ESPACIO, usados }];
    }
    case 'segmentos':
      return tramos.map(({ nombre, tamano }) => ({
        programa: id,
        tramo: nombre,
        pagina: null,
        tamano,
        usados: tamano,
      }));
    case 'paginas':
      return tramos.map((tramo) => paginasDe(id, tramo));
  }
}

/** Lo que queda libre, de abajo arriba y con lo contiguo junto. */
export function huecos(zonas: readonly Zona[]): readonly Hueco[] {
  const libres: Hueco[] = [];
  let desde = SISTEMA;
  for (const { base, tamano } of zonas.toSorted((una, otra) => una.base - otra.base)) {
    if (base > desde) libres.push({ base: desde, tamano: base - desde });
    desde = base + tamano;
  }
  if (desde < MEMORIA) libres.push({ base: desde, tamano: MEMORIA - desde });
  return libres;
}

function colocarUna(zonas: readonly Zona[], zona: Omit<Zona, 'base'>): readonly Zona[] | null {
  const hueco = huecos(zonas).find(({ tamano }) => tamano >= zona.tamano);
  return hueco === undefined ? null : [...zonas, { ...zona, base: hueco.base }];
}

/** Pone un trozo en el primer hueco en el que cabe; `null` si no cabe en ninguno. */
export function colocar(zonas: readonly Zona[], trozo: Trozo): readonly Zona[] | null {
  if ('tamano' in trozo) return colocarUna(zonas, trozo);
  let colocadas: readonly Zona[] | null = zonas;
  for (const pagina of trozo) {
    if (colocadas === null) return null;
    colocadas = colocarUna(colocadas, pagina);
  }
  return colocadas;
}

/** Si entra un programa entero, colocando sus trozos uno detrás de otro. */
export function cabe(zonas: readonly Zona[], trozos: readonly Trozo[]): boolean {
  let colocadas: readonly Zona[] | null = zonas;
  for (const trozo of trozos) {
    if (colocadas === null) return false;
    colocadas = colocar(colocadas, trozo);
  }
  return colocadas !== null;
}

export interface Cuentas {
  /** Bytes que no tiene nadie. */
  readonly libre: number;
  readonly mayorHueco: number;
  readonly huecos: number;
  /** Bytes que tiene un programa y no usa. */
  readonly sinUsar: number;
}

export function cuentas(zonas: readonly Zona[]): Cuentas {
  const libres = huecos(zonas).map(({ tamano }) => tamano);
  return {
    libre: libres.reduce((suma, tamano) => suma + tamano, 0),
    mayorHueco: Math.max(0, ...libres),
    huecos: libres.length,
    sinUsar: zonas.reduce((suma, { tamano, usados }) => suma + tamano - usados, 0),
  };
}

export type Fallo = 'sin-cargar' | 'sin-trozo' | 'sin-pagina' | 'limite' | 'permiso' | 'fuera-de-la-ram';

export interface Traduccion {
  /** El segmento o la página que ha elegido la dirección. `null` si no elige ninguno. */
  readonly trozo: 'espacio' | NombreDeTramo | number | null;
  /** Cuánto se entra en el trozo. En la pila se cuenta desde el final hacia abajo. */
  readonly desplazamiento: number;
  readonly base: number | null;
  readonly limite: number | null;
  readonly fisica: number | null;
  readonly fallo: Fallo | null;
}

export interface Reglas {
  readonly esquema: Esquema;
  /** Solo cuenta con una base y un límite. Sin él, el procesador suma y no pregunta. */
  readonly conLimite: boolean;
}

function permite(tramo: NombreDeTramo, operacion: Operacion): boolean {
  if (operacion === 'leer') return true;
  return tramo === 'codigo' ? operacion === 'ejecutar' : operacion === 'escribir';
}

function traducirEntero(conLimite: boolean, zona: Zona, direccion: number): Traduccion {
  const { base, tamano: limite } = zona;
  const comun = { trozo: 'espacio', desplazamiento: direccion, base, limite } as const;
  if (conLimite && direccion >= limite) return { ...comun, fisica: null, fallo: 'limite' };
  const fisica = base + direccion;
  if (fisica >= MEMORIA) return { ...comun, fisica: null, fallo: 'fuera-de-la-ram' };
  return { ...comun, fisica, fallo: null };
}

function traducirSegmento(zonas: readonly Zona[], direccion: number, operacion: Operacion): Traduccion {
  const dentro = direccion % TRAMO;
  const nombre = TRAMOS[Math.floor(direccion / TRAMO)];
  const zona = zonas.find(({ tramo }) => tramo === nombre);
  if (nombre === undefined || zona === undefined) {
    return {
      trozo: null,
      desplazamiento: dentro,
      base: null,
      limite: null,
      fisica: null,
      fallo: 'sin-trozo',
    };
  }
  const { base, tamano: limite } = zona;
  const desplazamiento = nombre === 'pila' ? TRAMO - dentro : dentro;
  const comun = { trozo: nombre, desplazamiento, base, limite };
  const cabe = nombre === 'pila' ? desplazamiento <= limite : desplazamiento < limite;
  if (!cabe) return { ...comun, fisica: null, fallo: 'limite' };
  if (!permite(nombre, operacion)) return { ...comun, fisica: null, fallo: 'permiso' };
  const fisica = nombre === 'pila' ? base + limite - desplazamiento : base + desplazamiento;
  return { ...comun, fisica, fallo: null };
}

function traducirPagina(zonas: readonly Zona[], direccion: number, operacion: Operacion): Traduccion {
  const pagina = Math.floor(direccion / PAGINA);
  const desplazamiento = direccion % PAGINA;
  const zona = zonas.find((otra) => otra.pagina === pagina);
  const comun = { trozo: pagina, desplazamiento, base: zona?.base ?? null, limite: PAGINA };
  if (zona === undefined || zona.tramo === 'espacio') return { ...comun, fisica: null, fallo: 'sin-pagina' };
  if (!permite(zona.tramo, operacion)) return { ...comun, fisica: null, fallo: 'permiso' };
  return { ...comun, fisica: zona.base + desplazamiento, fallo: null };
}

/** La cuenta entera. El motor la enseña paso a paso; aquí sale de una vez. */
export function traducir(
  { esquema, conLimite }: Reglas,
  zonas: readonly Zona[],
  programa: string,
  direccion: number,
  operacion: Operacion,
): Traduccion {
  const suyas = zonas.filter((zona) => zona.programa === programa);
  const [primera] = suyas;
  if (primera === undefined) {
    return {
      trozo: null,
      desplazamiento: direccion,
      base: null,
      limite: null,
      fisica: null,
      fallo: 'sin-cargar',
    };
  }
  switch (esquema) {
    case 'entero':
      return traducirEntero(conLimite, primera, direccion);
    case 'segmentos':
      return traducirSegmento(suyas, direccion, operacion);
    case 'paginas':
      return traducirPagina(suyas, direccion, operacion);
  }
}
