/**
 * Qué hay en cada sitio del dibujo: qué programa está abierto, a qué altura va cada cosa y cómo queda escrita la cuenta
 * de la MMU. Las alturas van en KiB, y la hoja de estilo las reparte por la página.
 */
import type { Acceso, Estado, Suceso } from '#dominio/instrumentos/ins-base-y-limite/estado.ts';
import { idDeTabla, idDeZona, idEnLaTabla } from '#dominio/instrumentos/ins-base-y-limite/identificadores.ts';
import {
  ESPACIO,
  KIB,
  LINEAS,
  MEMORIA,
  PAGINA,
  SISTEMA,
  TRAMOS,
  cabe,
  colocar,
  huecos,
  tramosDe,
  traducir,
  trozosDe,
} from '#dominio/instrumentos/ins-base-y-limite/reparto.ts';
import type {
  Esquema,
  NombreDeTramo,
  Operacion,
  Programa,
  Traduccion,
  Zona,
} from '#dominio/instrumentos/ins-base-y-limite/reparto.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';

/** Lo que ve el programa se dibuja más grande que la RAM: así cabe un dedo en cada una de sus tres partes. */
export const AUMENTO = 1.5;

/** Un trozo de una tira de memoria, en KiB. */
export interface Franja {
  readonly desde: number;
  readonly mide: number;
}

export const franjaDe = ({ base, tamano }: Pick<Zona, 'base' | 'tamano'>): Franja => ({
  desde: base / KIB,
  mide: tamano / KIB,
});

export const estaDentro = ({ zonas }: Estado, programa: string): boolean =>
  zonas.some((zona) => zona.programa === programa);

// — Los programas ——————————————————————————————————————————————————————————————

export type Sitio = 'dentro' | 'entrando' | 'no-cabe' | 'sin-cargar';

export function dondeEsta(estado: Estado, programa: Programa): Sitio {
  const { esquema, rechazados, tarea, zonas } = estado;
  if (tarea?.tipo === 'cargar' && tarea.programa === programa.id) return 'entrando';
  if (estaDentro(estado, programa.id)) return 'dentro';
  const sigueSinCaber = rechazados.includes(programa.id) && !cabe(zonas, trozosDe(esquema, programa));
  return sigueSinCaber ? 'no-cabe' : 'sin-cargar';
}

export const PARTES_DE_LA_TABLA: Readonly<Record<Esquema, readonly (string | number)[]>> = {
  entero: ['base', 'limite'],
  segmentos: TRAMOS,
  paginas: Array.from({ length: LINEAS }, (_, linea) => linea),
};

const susPiezas = ({ esquema, zonas }: Estado, { id }: Programa): readonly string[] => [
  id,
  idDeTabla(id),
  ...PARTES_DE_LA_TABLA[esquema].map((parte) => idEnLaTabla(id, parte)),
  ...TRAMOS.map((nombre) => `${id}/ve-${nombre}`),
  ...zonas.flatMap((zona) => (zona.programa === id ? [idDeZona(zona)] : [])),
];

const deQuien = (algo: object): string | null =>
  'programa' in algo && typeof algo.programa === 'string' ? algo.programa : null;

/** El programa que se enseña por dentro: el que tiene abierto el lector, el del último paso o el del siguiente. */
export function elAbierto(
  estado: Estado,
  sucesos: readonly Suceso[],
  estaElegida: (id: string) => boolean,
): Programa | undefined {
  const { acceso, guion, programas, zonas } = estado;
  const elegido = programas.find((programa) => susPiezas(estado, programa).some(estaElegida));
  if (elegido !== undefined) return elegido;
  const id =
    sucesos.map(deQuien).findLast((quien) => quien !== null) ??
    acceso?.programa ??
    deQuien(guion[0] ?? {}) ??
    zonas.at(-1)?.programa;
  return programas.find((programa) => programa.id === id) ?? programas[0];
}

/** Lo que va a pedir un programa que aún no está en la RAM, al lado de cada parte de lo que ve. */
export function loQuePide(esquema: Esquema, programa: Programa): ReadonlyMap<NombreDeTramo, string> {
  const [trozos, tramos] = [trozosDe(esquema, programa), tramosDe(programa)];
  return new Map(
    tramos.map(({ nombre, tamano }, lugar) => {
      const trozo = trozos[lugar];
      const paginas = trozo !== undefined && !('tamano' in trozo) ? trozo.length : null;
      if (paginas === null) return [nombre, `${numeroEscrito(tamano / KIB)} KiB`];
      return [nombre, `${paginas} ${paginas === 1 ? 'página' : 'páginas'}`];
    }),
  );
}

// — La RAM —————————————————————————————————————————————————————————————————————

export interface Racha extends Franja {
  readonly programa: string;
  readonly usa: number;
}

/** Lo que tiene un mismo programa seguido. Lleva su nombre una sola vez. */
export function rachas(zonas: readonly Zona[]): readonly Racha[] {
  const juntas: Racha[] = [];
  for (const zona of zonas.toSorted((una, otra) => una.base - otra.base)) {
    const { desde, mide } = franjaDe(zona);
    const [ultima, usa] = [juntas.at(-1), zona.usados / KIB];
    if (ultima?.programa === zona.programa && ultima.desde + ultima.mide === desde) {
      juntas[juntas.length - 1] = { ...ultima, mide: ultima.mide + mide, usa: ultima.usa + usa };
    } else {
      juntas.push({ programa: zona.programa, desde, mide, usa });
    }
  }
  return juntas;
}

/** Las dos líneas de un nombre, en el teléfono, con dos historias. */
const ALTO_DE_UN_NOMBRE = 15;

/**
 * Dónde va el nombre de una racha. Con el espacio entero, en el hueco que queda entre el montón y la pila si es bastante
 * grande, para no tapar ninguno.
 */
export function sitioDelNombre({ esquema, programas }: Estado, racha: Racha): Franja {
  const dueno = programas.find(({ id }) => id === racha.programa);
  if (esquema !== 'entero' || dueno === undefined) return racha;
  const [, monton, pila] = tramosDe(dueno).map(({ desde, tamano }) => franjaDe({ base: desde, tamano }));
  if (monton === undefined || pila === undefined) return racha;
  const desde = monton.desde + monton.mide;
  const mide = pila.desde - desde;
  return mide < ALTO_DE_UN_NOMBRE ? racha : { desde: racha.desde + desde, mide };
}

/** Lo que mide un número escrito al lado de la RAM. Más juntos se pisarían. */
const ENTRE_NUMEROS = 9;

/**
 * Dónde empieza y acaba cada cosa. De dos números demasiado juntos se queda el de abajo, y ninguno se pone donde va a
 * escribirse la dirección a la que ha llegado un acceso.
 */
export function marcasDeLaRegla(zonas: readonly Zona[], fisica: number | null): readonly number[] {
  const [sistema, fin] = [SISTEMA / KIB, MEMORIA / KIB];
  const bordes = rachas(zonas).flatMap(({ desde, mide }) => [desde, desde + mide]);
  const marcas = [0, sistema];
  for (const borde of bordes.toSorted((uno, otro) => uno - otro)) {
    const anterior = marcas.at(-1) ?? 0;
    if (borde - anterior >= ENTRE_NUMEROS && fin - borde >= ENTRE_NUMEROS) marcas.push(borde);
  }
  return [...marcas, fin].filter(
    (marca) => fisica === null || Math.abs(marca - fisica / KIB) >= ENTRE_NUMEROS,
  );
}

export interface SinSitio {
  readonly mide: number;
  /** Dónde empieza cada hueco en el que se ha probado. */
  readonly probado: readonly number[];
}

/** El trozo de un programa rechazado que no ha encontrado un hueco en el que quepa entero. */
export function elQueNoCabe(estado: Estado, programa: Programa): SinSitio | null {
  if (dondeEsta(estado, programa) !== 'no-cabe') return null;
  let puestas = estado.zonas;
  for (const trozo of trozosDe(estado.esquema, programa)) {
    const colocadas = colocar(puestas, trozo);
    if (colocadas === null) {
      if (!('tamano' in trozo)) return null;
      const probado = huecos(puestas).map(({ base }) => base / KIB);
      return { mide: trozo.tamano / KIB, probado };
    }
    puestas = colocadas;
  }
  return null;
}

// — De lo que ve el programa a la RAM ————————————————————————————————————————————

export interface Cinta {
  /** Los números de la tabla que la ponen donde está. */
  readonly parte: string;
  readonly zona: string;
  readonly ve: Franja;
  readonly esta: Franja;
}

export function cintas({ zonas }: Estado, programa: Programa): readonly Cinta[] {
  const { id } = programa;
  return zonas.flatMap((zona): readonly Cinta[] => {
    if (zona.programa !== id) return [];
    const comun = { zona: idDeZona(zona), esta: franjaDe(zona) };
    if (zona.pagina !== null) {
      const ve = franjaDe({ base: zona.pagina * PAGINA, tamano: PAGINA });
      return [{ ...comun, parte: idEnLaTabla(id, zona.pagina), ve }];
    }
    const tramo = tramosDe(programa).find(({ nombre }) => nombre === zona.tramo);
    if (tramo === undefined) {
      return [{ ...comun, parte: idEnLaTabla(id, 'base'), ve: franjaDe({ base: 0, tamano: ESPACIO }) }];
    }
    const ve = franjaDe({ base: tramo.desde, tamano: tramo.tamano });
    return [{ ...comun, parte: idEnLaTabla(id, zona.tramo), ve }];
  });
}

/** Un poco más allá del final: lo justo para que se vea que una dirección ya no es del programa. */
const FUERA = 2;

export interface Hilo {
  /** A qué altura de lo que ve el programa está la dirección pedida. */
  readonly pide: number;
  /** A qué altura de la RAM ha llegado. `null` si aún no ha llegado o no va a llegar. */
  readonly llega: number | null;
  readonly cortado: boolean;
}

export function hiloDe({ direccion, fase, fisica }: Acceso): Hilo {
  const [pide, final] = [direccion / KIB, ESPACIO / KIB];
  return {
    pide: pide < final ? pide : Math.max(pide, final + FUERA),
    llega: fisica === null ? null : fisica / KIB,
    cortado: fase === 'excepcion',
  };
}

/** Lo que hay en la RAM donde está una dirección física: un trozo de alguien o, si no se miran los límites, un hueco. */
export function enQueCae(zonas: readonly Zona[], fisica: number): string | null {
  const dentro = ({ base, tamano }: Pick<Zona, 'base' | 'tamano'>): boolean =>
    fisica >= base && fisica < base + tamano;
  const zona = zonas.find(dentro);
  if (zona !== undefined) return idDeZona(zona);
  const hueco = huecos(zonas).find(dentro);
  return hueco === undefined ? null : `hueco-${hueco.base / KIB}`;
}

// — La cuenta ——————————————————————————————————————————————————————————————————

export const HACE: Readonly<Record<Operacion, string>> = {
  leer: 'lee',
  escribir: 'escribe',
  ejecutar: 'ejecuta',
};

export const COMO_SE_LLAMA: Readonly<Record<NombreDeTramo, string>> = {
  codigo: 'código',
  monton: 'montón',
  pila: 'pila',
};

export interface Renglon {
  readonly clave: 'trozo' | 'limite' | 'base' | 'fisica';
  readonly rotulo: string;
  readonly signo: '' | '+' | '−' | '<' | '≤';
  /** `null` mientras no se sepa. */
  readonly numero: string | null;
  /** Cómo ha salido la pregunta, si el renglón es una. */
  readonly sale: 'si' | 'no' | null;
}

const PASOS: readonly Acceso['fase'][] = ['elegir', 'comprobar', 'sumar', 'hecho', 'excepcion'];
const haPasado = (acceso: Acceso | null, fase: Acceso['fase']): boolean =>
  acceso !== null && PASOS.indexOf(acceso.fase) > PASOS.indexOf(fase);

type Fila = Partial<Omit<Renglon, 'clave'>>;
const renglon = (clave: Renglon['clave'], rotulo: string, resto: Fila = {}): Renglon => ({
  clave,
  rotulo,
  signo: '',
  numero: null,
  sale: null,
  ...resto,
});

function renglonDelTrozo({ esquema, acceso }: Estado): readonly Renglon[] {
  if (esquema === 'entero') return [];
  const vacio = renglon('trozo', esquema === 'paginas' ? 'página' : 'segmento');
  if (acceso === null || !haPasado(acceso, 'elegir')) return [vacio];
  const { trozo, desplazamiento, fallo } = acceso;
  const numero = numeroEscrito(desplazamiento);
  if (typeof trozo === 'number') return [renglon('trozo', `página ${trozo}`, { numero })];
  if (trozo === null || trozo === 'espacio') {
    return [renglon('trozo', 'ningún segmento', { sale: fallo === null ? null : 'no' })];
  }
  return [renglon('trozo', COMO_SE_LLAMA[trozo], { numero, signo: trozo === 'pila' ? '−' : '' })];
}

function renglonDelLimite(estado: Estado, { limite, trozo }: Traduccion): readonly Renglon[] {
  const { esquema, conLimite, acceso } = estado;
  if (esquema === 'paginas') return [];
  if (esquema === 'entero' && !conLimite) return [renglon('limite', 'sin límite')];
  const seSabe = acceso !== null && (esquema === 'entero' || haPasado(acceso, 'elegir'));
  if (!seSabe || limite === null) return [renglon('limite', 'límite')];
  const sale = acceso.fallo === 'limite' ? 'no' : haPasado(acceso, 'comprobar') ? 'si' : null;
  const signo = trozo === 'pila' ? '≤' : '<';
  return [renglon('limite', 'límite', { signo, numero: numeroEscrito(limite), sale })];
}

function renglonDeLaBase({ esquema, acceso }: Estado, { base, limite, trozo }: Traduccion): Renglon {
  const rotulo = esquema === 'paginas' ? 'marco' : 'base';
  if (acceso === null || !haPasado(acceso, 'comprobar')) return renglon('base', rotulo);
  if (acceso.fallo === 'permiso') return renglon('base', `no deja ${acceso.operacion}`, { sale: 'no' });
  if (acceso.fallo === 'sin-pagina') return renglon('base', `línea ${String(trozo)} vacía`, { sale: 'no' });
  // Si la suma se sale de la RAM es que se ha sumado.
  const sinSumar = acceso.fase === 'excepcion' && acceso.fallo !== 'fuera-de-la-ram';
  if (sinSumar || base === null) return renglon('base', rotulo);
  if (esquema === 'paginas') {
    return renglon('base', `marco ${base / PAGINA}`, { signo: '+', numero: numeroEscrito(base) });
  }
  if (trozo === 'pila') {
    return renglon('base', 'final', { signo: '+', numero: numeroEscrito(base + (limite ?? 0)) });
  }
  return renglon('base', rotulo, { signo: '+', numero: numeroEscrito(base) });
}

function renglonDelResultado(acceso: Acceso | null): Renglon {
  if (acceso?.fallo === 'fuera-de-la-ram') {
    const numero = numeroEscrito((acceso.base ?? 0) + acceso.desplazamiento);
    return renglon('fisica', 'nadie contesta', { numero, sale: 'no' });
  }
  if (acceso?.fase === 'excepcion') return renglon('fisica', '', { numero: 'excepción', sale: 'no' });
  if (acceso?.fase !== 'hecho' || acceso.fisica === null) return renglon('fisica', 'física');
  const { cae, fisica, programa } = acceso;
  const ajena = cae !== null && cae !== programa;
  return renglon('fisica', ajena ? `del ${cae}` : 'física', {
    numero: numeroEscrito(fisica),
    sale: ajena ? 'no' : null,
  });
}

/** Lo que lleva hecho la MMU, un renglón por cada cosa que hace. Los que faltan van en blanco. */
export function cuentaDe(estado: Estado): readonly Renglon[] {
  const { acceso, zonas } = estado;
  const nada: Traduccion = {
    ...{ trozo: null, desplazamiento: 0, base: null, limite: null, fisica: null, fallo: null },
  };
  const traducida =
    acceso === null ? nada : traducir(estado, zonas, acceso.programa, acceso.direccion, acceso.operacion);
  return [
    ...renglonDelTrozo(estado),
    ...renglonDelLimite(estado, traducida),
    renglonDeLaBase(estado, traducida),
    renglonDelResultado(acceso),
  ];
}
