/**
 * Lo que dice C23 de mirar unos bytes con un tipo: si el puntero puede apuntar ahí (§6.3.2.3 ¶7) y si ese
 * tipo puede leer lo que hay guardado (§6.5.1 ¶6 y ¶7, la regla del tipo efectivo).
 *
 * La tira es memoria pedida con `calloc`, que no tiene tipo declarado: el que manda es el último con el que
 * se escribió. Está contrastado con TypeSanitizer y con UBSan en `pruebas/lab01/bytes/`, menos lo que se escribió
 * con un tipo de caracteres y se lee con otro: TypeSanitizer no lo apunta, y ahí solo queda lo que dice la norma.
 */
import { bytesDe, esDeCaracteres, soloCambiaElSigno, type Tipo } from './tipos.ts';

/** Con qué se escribió un byte: el tipo del objeto y dónde empieza. `null` si nadie le ha dado un tipo. */
export type Huella = { readonly tipo: Tipo | 'texto'; readonly desde: number } | null;

export type Regla =
  /** Copiar bytes no mira de qué tipo son. */
  | 'copia'
  /** Se leen de uno en uno, como caracteres. */
  | 'byte-a-byte'
  /** Se leen con el tipo con el que se escribieron, o con el mismo cambiando el signo. */
  | 'su-tipo'
  /** Nadie les había dado un tipo. */
  | 'sin-tipo'
  /** El tipo pide una dirección que sea múltiplo de su tamaño. */
  | 'desalineado'
  /** Se escribieron con otro tipo. */
  | 'otro-tipo'
  /** El tipo es el suyo, pero se leen trozos de un número que empieza en otro sitio. */
  | 'a-caballo';

/** Si la norma promete algo. De los trozos no dice nada claro, y eso no es una promesa. */
export const estaDefinido = (regla: Regla): boolean =>
  regla !== 'desalineado' && regla !== 'otro-tipo' && regla !== 'a-caballo';

export const estaAlineado = (direccion: number, tipo: Tipo): boolean => direccion % bytesDe(tipo) === 0;

/** Si ese tipo puede leer lo que dejó esa huella. Donde no se ha escrito nada, sí. */
const esElSuyo = (tipo: Tipo, huella: Huella): boolean =>
  huella === null || (huella.tipo !== 'texto' && soloCambiaElSigno(huella.tipo, tipo));

/** Qué pasa al leer con un puntero de ese tipo los bytes que empiezan en `en`. */
export function reglaAlLeer(tipo: Tipo, direccion: number, en: number, huellas: readonly Huella[]): Regla {
  if (!estaAlineado(direccion, tipo)) return 'desalineado';
  if (esDeCaracteres(tipo)) return 'byte-a-byte';
  if (huellas.every((huella) => huella === null)) return 'sin-tipo';
  if (!huellas.every((huella) => esElSuyo(tipo, huella))) return 'otro-tipo';
  return huellas.every((huella) => huella?.desde === en) ? 'su-tipo' : 'a-caballo';
}

/** De qué tipo es lo que había ahí. Si hay varios, el que da el problema; si ninguno lo da, el primero. */
export function tipoQueHabia(tipo: Tipo, en: number, huellas: readonly Huella[]): Tipo | 'texto' | null {
  const puestas = huellas.filter((huella) => huella !== null);
  const cual =
    puestas.find((huella) => !esElSuyo(tipo, huella)) ??
    puestas.find((huella) => huella.desde !== en) ??
    puestas[0];
  return cual?.tipo ?? null;
}

/** Escribir le da su tipo a esos bytes, así que solo importa la alineación. */
export const reglaAlEscribir = (tipo: Tipo, direccion: number): Regla =>
  estaAlineado(direccion, tipo) ? 'su-tipo' : 'desalineado';
