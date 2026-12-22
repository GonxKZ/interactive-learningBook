/**
 * Cómo se forma el mapa de memoria, paso a paso, desde que `execve` abandona la memoria vieja hasta que
 * `main` abre su primer archivo. Aquí no hay ninguna dirección escrita: todas salen de las cabeceras de
 * los archivos, del hueco que haya libre y de lo que se sorteó al lanzar el proceso.
 */
import { BIBLIOTECA, ENLAZADOR, LANZAMIENTOS, PROGRAMAS } from './archivos.ts';
import type { Carga, Ejecutable, Forma, Lanzamiento } from './archivos.ts';
import {
  PAGINA,
  buscarHueco,
  cambiarPermisos,
  finEnPaginas,
  hexadecimal,
  paginaDe,
  proyectar,
  quitar,
} from './memoria.ts';
import type { Archivo, Permisos, Region } from './memoria.ts';

/** Cuánto pide cada llamada que no depende de una cabecera. Son los números que apuntó `strace`. */
const BYTES_DE_TRABAJO = 8192;
const BYTES_DE_CACHE = 101_643;
const BYTES_DEL_HILO = 12_288;
/** Lo que `malloc` añade al montón la primera vez: 132 KiB. */
const BYTES_DEL_MONTON = 0x21000;
/** En un ejecutable estático, la memoria del hilo principal va al principio del montón. */
const BYTES_DEL_HILO_ESTATICO = 0xd80;

const DOS_MIB = 2 ** 21;

type Cargable = Exclude<Archivo, 'cache'>;

type Operacion =
  /** `execve` proyecta un segmento del programa. */
  | { readonly tipo: 'segmento'; readonly carga: number }
  /** `execve` proyecta entero el archivo que nombra `INTERP`. */
  | { readonly tipo: 'interprete' | 'prestado' | 'pila' }
  /** `mmap` sin decir dónde. */
  | {
      readonly tipo: 'pedir';
      readonly id: string;
      readonly bytes: number;
      readonly permisos: Permisos;
      readonly archivo: Archivo | null;
    }
  | { readonly tipo: 'reservar' | 'encima-ceros' | 'soltar-cache' }
  /** `mmap` con `MAP_FIXED` sobre lo reservado. */
  | { readonly tipo: 'encima'; readonly carga: number }
  /** `mprotect` del tramo `GNU_RELRO`. */
  | { readonly tipo: 'cerrar'; readonly archivo: Cargable }
  /** `brk`: el montón llega ahora hasta tantos bytes de su principio. */
  | { readonly tipo: 'montar'; readonly bytes: number };

export type Quien = 'execve' | 'enlazador' | 'programa';

export type IdPaso =
  | `segmento-${0 | 1 | 2 | 3}`
  | 'interprete'
  | 'prestado'
  | 'pila'
  | 'trabajo'
  | 'cache'
  | 'reservar'
  | `encima-${1 | 2 | 3}`
  | 'encima-ceros'
  | 'hilo'
  | `cerrar-${Cargable}`
  | 'soltar-cache'
  | 'monton';

export type Paso = Operacion & { readonly id: IdPaso; readonly quien: Quien };

export interface Situacion {
  readonly forma: Forma;
  readonly lanzamiento: number;
  readonly regiones: readonly Region[];
}

export interface Dado {
  readonly regiones: readonly Region[];
  /** Las regiones que ha creado, cambiado o quitado, de abajo arriba. */
  readonly tocadas: readonly string[];
  /** La llamada al sistema, como la escribe `strace` pero sin `0x`. `null` mientras trabaja `execve`. */
  readonly llamada: string | null;
}

const VSYSCALL: Region = {
  id: 'vsyscall',
  desde: 0xffffffffff600000,
  hasta: 0xffffffffff601000,
  permisos: '--x',
  archivo: null,
  desplazamiento: 0,
};

/** Un espacio de direcciones recién estrenado. */
export const enBlanco: readonly Region[] = [VSYSCALL];

const paso = (id: IdPaso, quien: Quien, operacion: Operacion): Paso => ({ ...operacion, id, quien });

const DE_EXECVE: readonly Paso[] = ([0, 1, 2, 3] as const).map((carga) =>
  paso(`segmento-${carga}`, 'execve', { tipo: 'segmento', carga }),
);
const INTERPRETE = paso('interprete', 'execve', { tipo: 'interprete' });
const PRESTADO = paso('prestado', 'execve', { tipo: 'prestado' });
const PILA = paso('pila', 'execve', { tipo: 'pila' });

const cerrar = (archivo: Cargable, quien: Quien): Paso =>
  paso(`cerrar-${archivo}`, quien, { tipo: 'cerrar', archivo });

const PREPARAR_LA_BIBLIOTECA: readonly Paso[] = [
  paso('trabajo', 'enlazador', {
    tipo: 'pedir',
    id: 'trabajo',
    bytes: BYTES_DE_TRABAJO,
    permisos: 'rw-',
    archivo: null,
  }),
  paso('cache', 'enlazador', {
    tipo: 'pedir',
    id: 'cache',
    bytes: BYTES_DE_CACHE,
    permisos: 'r--',
    archivo: 'cache',
  }),
  paso('reservar', 'enlazador', { tipo: 'reservar' }),
  ...([1, 2, 3] as const).map((carga) => paso(`encima-${carga}`, 'enlazador', { tipo: 'encima', carga })),
  paso('encima-ceros', 'enlazador', { tipo: 'encima-ceros' }),
  paso('hilo', 'enlazador', {
    tipo: 'pedir',
    id: 'hilo',
    bytes: BYTES_DEL_HILO,
    permisos: 'rw-',
    archivo: null,
  }),
  cerrar('biblioteca', 'enlazador'),
];
const TERMINAR: readonly Paso[] = [
  cerrar('enlazador', 'enlazador'),
  paso('soltar-cache', 'enlazador', { tipo: 'soltar-cache' }),
  paso('monton', 'programa', { tipo: 'montar', bytes: BYTES_DEL_MONTON }),
];

const PASOS: Readonly<Record<Forma, readonly Paso[]>> = {
  dinamico: [
    ...DE_EXECVE,
    INTERPRETE,
    PRESTADO,
    PILA,
    ...PREPARAR_LA_BIBLIOTECA,
    cerrar('programa', 'enlazador'),
    ...TERMINAR,
  ],
  'sin-relro': [...DE_EXECVE, INTERPRETE, PRESTADO, PILA, ...PREPARAR_LA_BIBLIOTECA, ...TERMINAR],
  estatico: [
    ...DE_EXECVE,
    PRESTADO,
    PILA,
    paso('hilo', 'programa', { tipo: 'montar', bytes: BYTES_DEL_HILO_ESTATICO }),
    paso('monton', 'programa', { tipo: 'montar', bytes: BYTES_DEL_HILO_ESTATICO + BYTES_DEL_MONTON }),
    cerrar('programa', 'programa'),
  ],
};

export const pasosDe = (forma: Forma): readonly Paso[] => PASOS[forma];

/** Un número que no corresponde a ninguna ejecución guardada vale como el 0, el de las direcciones fijas. */
export function lanzamientoDe(forma: Forma, numero: number): Lanzamiento {
  const [fijo] = LANZAMIENTOS[forma];
  return LANZAMIENTOS[forma][numero] ?? fijo;
}

const PERMISOS: Readonly<Record<Carga['permisos'], Permisos>> = { R: 'r--', RE: 'r-x', RW: 'rw-' };

export function cabecerasDe(archivo: Cargable, forma: Forma): Ejecutable {
  if (archivo === 'programa') return PROGRAMAS[forma];
  return archivo === 'enlazador' ? ENLAZADOR : BIBLIOTECA;
}

/** Las regiones de un segmento: la que sale del archivo y, si no llega, la que completa con ceros. */
function regionesDe(archivo: Cargable, base: number, carga: Carga, lugar: number): readonly Region[] {
  const desde = paginaDe(base + carga.direccion);
  const finDelArchivo = finEnPaginas(base + carga.direccion + carga.enArchivo);
  const finDeTodo = finEnPaginas(base + carga.direccion + carga.enMemoria);
  const delArchivo: Region = {
    id: `${archivo}-${lugar}`,
    desde,
    hasta: finDelArchivo,
    permisos: PERMISOS[carga.permisos],
    archivo,
    desplazamiento: paginaDe(carga.desplazamiento),
  };
  if (finDeTodo === finDelArchivo) return [delArchivo];
  const ceros: Region = {
    ...delArchivo,
    id: `${archivo}-ceros`,
    desde: finDelArchivo,
    hasta: finDeTodo,
    archivo: null,
    desplazamiento: 0,
  };
  return [delArchivo, ceros];
}

/** Cuánto ocupa un archivo en la memoria, de su primer segmento al final del último. */
const largoDe = ({ cargas }: Ejecutable): number =>
  Math.max(...cargas.map(({ direccion, enMemoria }) => direccion + enMemoria));

/** Un archivo ya empezado a cargar está donde está su primera región. */
const baseDe = (archivo: Cargable, { regiones, forma }: Situacion): number => {
  const primera = regiones.find(({ id }) => id === `${archivo}-0`)?.desde ?? 0;
  return primera - (cabecerasDe(archivo, forma).cargas[0]?.direccion ?? 0);
};

const AL_LADO: readonly (readonly [string, number, Permisos])[] = [
  ['vvar', 4, 'r--'],
  ['vvar-reloj', 2, 'r--'],
  ['vdso', 2, 'r-x'],
];

interface Cambio {
  readonly nuevas: readonly Region[];
  readonly llamada: string | null;
}

const PROT: Readonly<Record<Permisos, string>> = {
  'r--': 'PROT_READ',
  'r-x': 'PROT_READ|PROT_EXEC',
  'rw-': 'PROT_READ|PROT_WRITE',
  '--x': 'PROT_EXEC',
};

interface Peticion {
  readonly region: Region;
  readonly bytes: number;
  readonly fija: boolean;
}

function comoMmap({ region, bytes, fija }: Peticion): string {
  const { desde, permisos, archivo, desplazamiento } = region;
  const direccion = hexadecimal(desde);
  const banderas = [
    'MAP_PRIVATE',
    ...(fija ? ['MAP_FIXED'] : []),
    ...(archivo === null ? ['MAP_ANONYMOUS'] : archivo === 'cache' ? [] : ['MAP_DENYWRITE']),
  ].join('|');
  const deDonde = archivo === null ? '-1, 0' : `3, ${desplazamiento.toString(16)}`;
  return `mmap(${fija ? direccion : 'NULL'}, ${bytes}, ${PROT[permisos]}, ${banderas}, ${deDonde}) = ${direccion}`;
}

/** Con las cabeceras y los tamaños de este capítulo siempre queda sitio. */
function huecoPara(situacion: Situacion, bytes: number, multiplo = PAGINA): number {
  const { tope } = lanzamientoDe(situacion.forma, situacion.lanzamiento);
  return buscarHueco(situacion.regiones, tope, finEnPaginas(bytes), multiplo) ?? 0;
}

function proyectarSegmento(situacion: Situacion, lugar: number): readonly Region[] {
  const { cargas } = PROGRAMAS[situacion.forma];
  const { programa } = lanzamientoDe(situacion.forma, situacion.lanzamiento);
  const base = programa - (cargas[0]?.direccion ?? 0);
  return cargas.slice(lugar, lugar + 1).flatMap((carga) => regionesDe('programa', base, carga, lugar));
}

function interprete(situacion: Situacion): readonly Region[] {
  const base = huecoPara(situacion, largoDe(ENLAZADOR));
  return ENLAZADOR.cargas.flatMap((carga, lugar) => regionesDe('enlazador', base, carga, lugar));
}

function prestado(situacion: Situacion): readonly Region[] {
  const paginas = AL_LADO.reduce((suma, [, cuantas]) => suma + cuantas, 0);
  let desde = huecoPara(situacion, paginas * PAGINA);
  return AL_LADO.map(([id, cuantas, permisos]) => {
    const hasta = desde + cuantas * PAGINA;
    const region: Region = { id, desde, hasta, permisos, archivo: null, desplazamiento: 0 };
    desde = hasta;
    return region;
  });
}

function pila({ forma, lanzamiento }: Situacion): Region {
  const [desde, hasta] = lanzamientoDe(forma, lanzamiento).pila;
  return { id: 'pila', desde, hasta, permisos: 'rw-', archivo: null, desplazamiento: 0 };
}

function pedir(situacion: Situacion, pedido: Extract<Operacion, { tipo: 'pedir' }>): Cambio {
  const { id, bytes, permisos, archivo } = pedido;
  const desde = huecoPara(situacion, bytes);
  const region: Region = {
    id,
    desde,
    hasta: desde + finEnPaginas(bytes),
    permisos,
    archivo,
    desplazamiento: 0,
  };
  return { nuevas: [region], llamada: comoMmap({ region, bytes, fija: false }) };
}

/** La primera llamada pide sitio para la biblioteca entera; las demás van encima. */
function reservar(situacion: Situacion): Cambio {
  const bytes = largoDe(BIBLIOTECA);
  const desde = huecoPara(situacion, bytes, DOS_MIB);
  const region: Region = {
    id: 'biblioteca-0',
    desde,
    hasta: desde + finEnPaginas(bytes),
    permisos: 'r--',
    archivo: 'biblioteca',
    desplazamiento: 0,
  };
  return { nuevas: [region], llamada: comoMmap({ region, bytes, fija: false }) };
}

function encima(situacion: Situacion, lugar: number, losCeros: boolean): Cambio {
  const base = baseDe('biblioteca', situacion);
  const regiones = BIBLIOTECA.cargas
    .slice(lugar, lugar + 1)
    .flatMap((carga) => regionesDe('biblioteca', base, carga, lugar));
  const nuevas = regiones.filter(({ archivo }) => (archivo === null) === losCeros);
  const llamadas = nuevas.map((region) => {
    const bytes = losCeros ? base + largoDe(BIBLIOTECA) - region.desde : region.hasta - region.desde;
    return comoMmap({ region, bytes, fija: true });
  });
  return { nuevas, llamada: llamadas.join('\n') };
}

function cerrarTablas(situacion: Situacion, archivo: Cargable): Dado {
  const { relro } = cabecerasDe(archivo, situacion.forma);
  const base = baseDe(archivo, situacion);
  const desde = paginaDe(base + (relro?.direccion ?? 0));
  const hasta = paginaDe(base + (relro?.direccion ?? 0) + (relro?.tamano ?? 0));
  const regiones = cambiarPermisos(situacion.regiones, desde, hasta, 'r--');
  return {
    regiones,
    tocadas: regiones.filter((region) => !situacion.regiones.includes(region)).map(({ id }) => id),
    llamada: `mprotect(${hexadecimal(desde)}, ${hasta - desde}, PROT_READ) = 0`,
  };
}

function soltarCache({ regiones }: Situacion): Dado {
  const { desde, hasta } = regiones.find(({ id }) => id === 'cache') ?? { desde: 0, hasta: 0 };
  return {
    regiones: quitar(regiones, desde, hasta),
    tocadas: ['cache'],
    llamada: `munmap(${hexadecimal(desde)}, ${BYTES_DE_CACHE}) = 0`,
  };
}

function montar({ forma, lanzamiento }: Situacion, bytes: number): Cambio {
  const { monton: desde } = lanzamientoDe(forma, lanzamiento);
  const region: Region = {
    id: 'monton',
    desde,
    hasta: finEnPaginas(desde + bytes),
    permisos: 'rw-',
    archivo: null,
    desplazamiento: 0,
  };
  const final = hexadecimal(desde + bytes);
  return { nuevas: [region], llamada: `brk(${final}) = ${final}` };
}

function cambio(situacion: Situacion, operacion: Exclude<Operacion, { tipo: 'cerrar' }>): Cambio | null {
  switch (operacion.tipo) {
    case 'segmento':
      return { nuevas: proyectarSegmento(situacion, operacion.carga), llamada: null };
    case 'interprete':
      return { nuevas: interprete(situacion), llamada: null };
    case 'prestado':
      return { nuevas: prestado(situacion), llamada: null };
    case 'pila':
      return { nuevas: [pila(situacion)], llamada: null };
    case 'pedir':
      return pedir(situacion, operacion);
    case 'reservar':
      return reservar(situacion);
    case 'encima':
      return encima(situacion, operacion.carga, false);
    case 'encima-ceros':
      return encima(situacion, BIBLIOTECA.cargas.length - 1, true);
    case 'montar':
      return montar(situacion, operacion.bytes);
    case 'soltar-cache':
      return null;
  }
}

export function darPaso(situacion: Situacion, dado: Paso): Dado {
  if (dado.tipo === 'cerrar') return cerrarTablas(situacion, dado.archivo);
  const hecho = cambio(situacion, dado);
  if (hecho === null) return soltarCache(situacion);
  return {
    regiones: hecho.nuevas.reduce(proyectar, situacion.regiones),
    tocadas: hecho.nuevas.map(({ id }) => id),
    llamada: hecho.llamada,
  };
}

export const trasLosPasos = (forma: Forma, lanzamiento: number, cuantos: number): readonly Region[] =>
  pasosDe(forma)
    .slice(0, cuantos)
    .reduce((regiones, dado) => darPaso({ forma, lanzamiento, regiones }, dado).regiones, enBlanco);
