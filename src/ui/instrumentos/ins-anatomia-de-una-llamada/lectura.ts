/** Lo que se lee en el dibujo y no está escrito tal cual en el estado. */
import {
  BYTES_DEL_PROGRAMA,
  codigoDe,
  DEL_NUCLEO,
  DEL_TEXTO,
  PILA_DEL_NUCLEO,
} from '#dominio/instrumentos/ins-anatomia-de-una-llamada/maquina.ts';
import type { Estado, Registro } from '#dominio/instrumentos/ins-anatomia-de-una-llamada/maquina.ts';
import {
  describirPaso,
  enHexadecimal,
  enTexto,
} from '#dominio/instrumentos/ins-anatomia-de-una-llamada/textos.ts';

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

// — Los bytes —————————————————————————————————————————————————————————————————————

/** Los que se dibujan de la página del programa. Llegan para ver qué hay detrás de lo escrito. */
export const BYTES_A_LA_VISTA = 56;

/** Cada byte, con una letra: el salto de línea se ve, y el cero es un cero. */
const enLetras = (bytes: string): string => bytes.replaceAll('\n', '⏎').replaceAll('\0', '0');

/** La memoria del programa, partida por donde dicen `rsi` y `rdx`: lo señalado y el resto. */
export function memoriaPartida({ registros: { rsi, rdx } }: Estado): {
  readonly senalados: string;
  readonly escritos: string;
  readonly ceros: string;
} {
  const cuantos = rsi === DEL_TEXTO ? Math.min(rdx, BYTES_A_LA_VISTA) : 0;
  const todos = enLetras(BYTES_DEL_PROGRAMA.padEnd(BYTES_A_LA_VISTA, '\0'));
  const hasta = Math.max(cuantos, BYTES_DEL_PROGRAMA.length);
  return {
    senalados: todos.slice(0, cuantos),
    escritos: todos.slice(cuantos, hasta),
    ceros: todos.slice(hasta),
  };
}

/** Unos bytes que han viajado: lo escrito se lee y los ceros del final se cuentan. */
export function legible(bytes: string): { readonly texto: string; readonly ceros: number } {
  const texto = bytes.replace(/\0+$/u, '');
  return { texto: enLetras(texto), ceros: bytes.length - texto.length };
}

// — Los registros —————————————————————————————————————————————————————————————————

const sinComillas = (texto: string): string => texto.replaceAll('`', '');
export const direccion = (numero: number): string => sinComillas(enHexadecimal(numero));

const SON_DIRECCIONES: ReadonlySet<Registro> = new Set(['rsi', 'rcx', 'r11', 'rsp']);

/** Lo que se escribe en la casilla de un registro. */
export function enLaCasilla({ registros }: Estado, registro: Registro): string {
  const valor = registros[registro];
  if (valor === PILA_DEL_NUCLEO) return 'la pila del núcleo';
  return valor !== 0 && SON_DIRECCIONES.has(registro) ? direccion(valor) : enTexto(valor);
}

/** De quién es la dirección que lleva `rsi`. */
export const esDelNucleo = ({ registros: { rsi } }: Estado): boolean => rsi >= DEL_NUCLEO;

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

/** Lo que tiene el núcleo entre manos: «busca el descriptor». Parado, si corre el programa. */
export function loQueHaceElNucleo(estado: Estado): string {
  if (estado.estrellado) return 'estrellado';
  return estado.tarea === null ? 'parado' : sinComillas(describirPaso(estado)).replace(/^El núcleo /u, '');
}
