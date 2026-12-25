/** Lo que se lee en el dibujo y no está escrito tal cual en el estado. */
import {
  BYTES_DEL_PROGRAMA,
  codigoDe,
  DEL_TEXTO,
} from '#dominio/instrumentos/ins-anatomia-de-una-llamada/maquina.ts';
import type {
  Configuracion,
  Estado,
  Registro,
  Tarea,
} from '#dominio/instrumentos/ins-anatomia-de-una-llamada/maquina.ts';
import { examinar } from '#dominio/instrumentos/ins-anatomia-de-una-llamada/piezas.ts';
import { enHexadecimal, enTexto } from '#dominio/instrumentos/ins-anatomia-de-una-llamada/textos.ts';

// — Lo que mira el núcleo ————————————————————————————————————————————————————————————

/** Cómo ha salido una comprobación. `null` si no se ha llegado a ella. */
export type Marca = 'bien' | 'mal' | null;

/** Las tres, en el orden en que las hace el núcleo. Se para en la primera que sale mal. */
export interface Comprobaciones {
  readonly numero: Marca;
  readonly descriptor: Marca;
  readonly direccion: Marca;
}

const NADA: Comprobaciones = { numero: null, descriptor: null, direccion: null };

export function comprobacionesDe({
  configuracion: { peticion, desconfia },
  tarea,
  respuesta,
  terminado,
}: Estado): Comprobaciones {
  switch (tarea) {
    case 'cambiar-de-pila':
    case 'guardar':
    case 'buscar-la-funcion':
      return NADA;
    case 'buscar-el-archivo':
    case 'apuntar-el-numero':
    case 'acabar':
      return { ...NADA, numero: 'bien' };
    case 'copiar':
      return { ...NADA, numero: 'bien', descriptor: 'bien' };
    case 'escribir':
      return { numero: 'bien', descriptor: 'bien', direccion: desconfia ? 'bien' : null };
    case 'restaurar':
    case 'volver':
    case null:
      break;
  }
  // Ya ha contestado: el error dice en cuál se paró.
  if (respuesta === null && !terminado) return NADA;
  if (respuesta === -38) return { ...NADA, numero: 'mal' };
  if (peticion !== 'write') return { ...NADA, numero: 'bien' };
  if (respuesta === -9) return { numero: 'bien', descriptor: 'mal', direccion: null };
  if (respuesta === -14) return { numero: 'bien', descriptor: 'bien', direccion: 'mal' };
  return { numero: 'bien', descriptor: 'bien', direccion: desconfia ? 'bien' : null };
}

/** La marca que lleva un registro. En `rax`, solo mientras siga ahí el número de la petición. */
export function marcaDe(estado: Estado, registro: Registro): Marca {
  const { numero, descriptor, direccion: laDireccion } = comprobacionesDe(estado);
  switch (registro) {
    case 'rax':
      return estado.respuesta !== null && estado.guardados === null ? null : numero;
    case 'rdi':
      return descriptor;
    case 'rsi':
      return laDireccion;
    case 'rdx':
    case 'rcx':
    case 'r11':
    case 'rsp':
      return null;
  }
}

// — Las patas del chip ————————————————————————————————————————————————————————————————

/** Hacia dónde va la pata de un registro y qué toca. Si su número no lleva a ninguna parte, se queda en el aire. */
export interface Pata {
  readonly hacia: 'arriba' | 'abajo';
  readonly toca: string | null;
}

const DEL_PROGRAMA: ReadonlySet<string> = new Set(['programa', 'memoria']);
/** A qué lado buscaría el núcleo lo que dice cada registro si no lo encuentra. */
const DONDE_FALTA: Readonly<Partial<Record<Registro, Pata['hacia']>>> = {
  rax: 'abajo',
  rdi: 'abajo',
  rsi: 'arriba',
};

export function pataDe(estado: Estado, registro: Registro): Pata | null {
  if (estado.registros[registro] === 0) return null;
  const toca = examinar(estado, `registro-${registro}`)?.relaciones[0]?.hacia;
  if (toca !== undefined) return { hacia: DEL_PROGRAMA.has(toca) ? 'arriba' : 'abajo', toca };
  // Con la respuesta dentro, `rax` ya no es el número de ninguna petición.
  if (registro === 'rax' && estado.respuesta !== null) return null;
  const hacia = DONDE_FALTA[registro];
  return hacia === undefined ? null : { hacia, toca: null };
}

// — El programa ———————————————————————————————————————————————————————————————————

/** Las dieciséis cifras de una dirección del núcleo no caben al lado de la memoria. Enteras están en `rsi`. */
const LARGA = /0x(\p{Hex_Digit}{4})\p{Hex_Digit}{8}(\p{Hex_Digit}{4})/gu;

/** Las instrucciones, como se escriben en el dibujo. */
export const escritas = (configuracion: Configuracion): readonly string[] =>
  codigoDe(configuracion).map(({ texto }) => texto.replace(LARGA, '0x$1…$2'));

// — Los bytes —————————————————————————————————————————————————————————————————————

/** El programa da una dirección que está al otro lado del muro. */
export const pideDelNucleo = ({ peticion, direccion: cual }: Configuracion): boolean =>
  (peticion === 'write' || peticion === 'inventada') && cual === 'nucleo';

/**
 * Los que se dibujan de la página del programa. Llegan para ver qué hay detrás de lo escrito. Si lo que se pide está en
 * otra parte, basta con menos.
 */
export const bytesALaVista = (configuracion: Configuracion): number =>
  pideDelNucleo(configuracion) ? 32 : 54;

/** Cada byte, con una letra: el salto de línea se ve, y el cero es un cero. */
const enLetras = (bytes: string): string => bytes.replaceAll('\n', '⏎').replaceAll('\0', '0');

/** La memoria del programa, partida por donde dicen `rsi` y `rdx`: lo señalado, que puede seguir más allá, y el resto. */
export function memoriaPartida({ configuracion, registros: { rsi, rdx } }: Estado): {
  readonly senalados: string;
  readonly escritos: string;
  readonly ceros: string;
  readonly sigue: boolean;
} {
  const aLaVista = bytesALaVista(configuracion);
  const cuantos = rsi === DEL_TEXTO ? Math.min(rdx, aLaVista) : 0;
  const todos = enLetras(BYTES_DEL_PROGRAMA.padEnd(aLaVista, '\0'));
  const hasta = Math.max(cuantos, BYTES_DEL_PROGRAMA.length);
  return {
    senalados: todos.slice(0, cuantos),
    escritos: todos.slice(cuantos, hasta),
    ceros: todos.slice(hasta),
    sigue: rsi === DEL_TEXTO && rdx > aLaVista,
  };
}

/** Unos bytes que han viajado: lo escrito se lee y los ceros del final se cuentan. */
export function legible(bytes: string): { readonly texto: string; readonly ceros: number } {
  const texto = bytes.replace(/\0+$/u, '');
  return { texto: enLetras(texto), ceros: bytes.length - texto.length };
}

// — Los registros —————————————————————————————————————————————————————————————————

export const direccion = (numero: number): string => enHexadecimal(numero).replaceAll('`', '');

const SON_DIRECCIONES: ReadonlySet<Registro> = new Set(['rsi', 'rcx', 'r11', 'rsp']);

/** Lo que se escribe en la casilla de un registro. */
export function enLaCasilla({ registros }: Estado, registro: Registro): string {
  const valor = registros[registro];
  return valor !== 0 && SON_DIRECCIONES.has(registro) ? direccion(valor) : enTexto(valor);
}

// — Cómo va cada uno ————————————————————————————————————————————————————————————————

export type ComoVa = 'corre' | 'mira' | 'espera' | 'recibe' | 'acaba' | 'nadie';

export function comoVaElPrograma({
  configuracion,
  linea,
  tarea,
  resultado,
  terminado,
  estrellado,
}: Estado): ComoVa {
  if (estrellado) return 'nadie';
  if (resultado !== null) return 'recibe';
  if (terminado) return 'acaba';
  if (tarea !== null) return 'espera';
  return linea < codigoDe(configuracion).length ? 'corre' : 'mira';
}

const HACE: Readonly<Record<Tarea, string>> = {
  'cambiar-de-pila': 'cambia de pila',
  guardar: 'guarda los registros',
  'buscar-la-funcion': 'busca la petición',
  'buscar-el-archivo': 'busca el descriptor',
  copiar: 'va a por los bytes',
  escribir: 'escribe la copia',
  'apuntar-el-numero': 'apunta la respuesta',
  acabar: 'termina el hilo',
  restaurar: 'repone los registros',
  volver: 'vuelve al programa',
};

/** Lo que tiene el núcleo entre manos: «busca el descriptor». Parado, si corre el programa. */
export function loQueHaceElNucleo({ estrellado, tarea }: Estado): string {
  if (estrellado) return 'estrellado';
  return tarea === null ? 'parado' : HACE[tarea];
}

/** Lo que tiene que quedar a la vista si no cabe todo: quien trabaja o, si se acaba de escribir algo, la pantalla. */
export function aDondeMirar(
  { nivel, pantalla, resultado }: Estado,
  acabaDeEscribir: boolean,
): 'programa' | 'nucleo' | 'pantalla' {
  // Al final también: lo que ha salido es la respuesta a lo que se preguntaba.
  if (acabaDeEscribir || (resultado !== null && pantalla !== '')) return 'pantalla';
  return nivel === 0 ? 'nucleo' : 'programa';
}
