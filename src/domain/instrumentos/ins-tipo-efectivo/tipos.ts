/**
 * Con qué tipos deja la norma de C acceder a un objeto: la lista de C23 §6.5.1, párrafo 7.
 *
 * No es una tabla de lo que hacen los compiladores. Que GCC y Clang la sigan al pie de la letra se
 * comprueba aparte, con lo que devolvieron de verdad (ver `ins-el-compilador-supone/reglas.prueba.ts`).
 */

export const TIPOS = [
  'int',
  'unsigned',
  'long',
  'long-long',
  'short',
  'char',
  'signed-char',
  'unsigned-char',
  'float',
  'double',
  'puntero',
  'caja',
  'ajena',
  'real-libre',
] as const;
export type Tipo = (typeof TIPOS)[number];

/** Cómo se escribe cada tipo en C. `caja` es `struct { int dentro; }` y `ajena`, `struct { float fuera; }`. */
export const EN_C: Readonly<Record<Tipo, string>> = {
  int: 'int',
  unsigned: 'unsigned',
  long: 'long',
  'long-long': 'long long',
  short: 'short',
  char: 'char',
  'signed-char': 'signed char',
  'unsigned-char': 'unsigned char',
  float: 'float',
  double: 'double',
  puntero: 'int *',
  caja: 'struct caja',
  ajena: 'struct ajena',
  'real-libre': 'real_libre',
};

/** Por qué se permite un acceso, con las palabras de la lista, o que nada de la lista lo permite. */
export type Motivo =
  | 'mismo-tipo'
  | 'solo-cambia-el-signo'
  | 'lo-contiene'
  | 'es-su-miembro'
  | 'caracter'
  | 'extension'
  | 'ninguno';

export interface Permiso {
  readonly permitido: boolean;
  readonly motivo: Motivo;
}

const SIN_MIRAR_EL_SIGNO: Readonly<Partial<Record<Tipo, Tipo>>> = { unsigned: 'int' };
const PRIMER_MIEMBRO: Readonly<Partial<Record<Tipo, Tipo>>> = { caja: 'int', ajena: 'float' };
const CARACTERES: ReadonlySet<Tipo> = new Set(['char', 'signed-char', 'unsigned-char']);

const sinSigno = (tipo: Tipo): Tipo => SIN_MIRAR_EL_SIGNO[tipo] ?? tipo;

const permitir = (motivo: Exclude<Motivo, 'ninguno'>): Permiso => ({ permitido: true, motivo });

/**
 * ¿Se puede llegar con una expresión de tipo `acceso` a un objeto cuyo tipo efectivo es `efectivo`?
 *
 * `real-libre` es un `float` con `may_alias`. El atributo es una extensión de GCC que afecta a quien
 * accede: el objeto declarado con él es un `float` como otro cualquiera.
 */
export function permisoEnC(efectivo: Tipo, acceso: Tipo): Permiso {
  if (efectivo === acceso) return permitir('mismo-tipo');
  if (efectivo === 'real-libre') return permisoEnC('float', acceso);
  if (CARACTERES.has(acceso)) return permitir('caracter');
  if (acceso === 'real-libre') return permitir('extension');
  if (sinSigno(efectivo) === sinSigno(acceso)) return permitir('solo-cambia-el-signo');

  const dentro = PRIMER_MIEMBRO[acceso];
  if (dentro !== undefined && sinSigno(dentro) === sinSigno(efectivo)) return permitir('lo-contiene');
  const primero = PRIMER_MIEMBRO[efectivo];
  if (primero !== undefined && sinSigno(primero) === sinSigno(acceso)) return permitir('es-su-miembro');
  return { permitido: false, motivo: 'ninguno' };
}
