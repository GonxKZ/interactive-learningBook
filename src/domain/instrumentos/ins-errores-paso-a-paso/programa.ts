/**
 * Los programas que se pueden seguir: punteros a texto, y cuatro cosas que hacer con ellos. Bastan para
 * provocar todos los errores de la memoria dinámica que cuenta el capítulo.
 */
import { citarCodigo } from '#dominio/texto/marcado.ts';

export type Instruccion =
  | { readonly clase: 'pedir'; readonly en: string; readonly bytes: number }
  | { readonly clase: 'liberar'; readonly que: string }
  | { readonly clase: 'copiar'; readonly en: string; readonly texto: string }
  | { readonly clase: 'imprimir'; readonly que: string }
  | { readonly clase: 'apuntar'; readonly en: string; readonly a: string };

export type Programa = readonly Instruccion[];

/** `en = malloc(bytes);` */
export const pedir = (en: string, bytes: number): Instruccion => ({ clase: 'pedir', en, bytes });
/** `free(que);` */
export const liberar = (que: string): Instruccion => ({ clase: 'liberar', que });
/** `strcpy(en, "texto");` */
export const copiar = (en: string, texto: string): Instruccion => ({ clase: 'copiar', en, texto });
/** `puts(que);` */
export const imprimir = (que: string): Instruccion => ({ clase: 'imprimir', que });
/** `en = a;` */
export const apuntar = (en: string, a: string): Instruccion => ({ clase: 'apuntar', en, a });

const entreComillas = (texto: string): string => `"${texto.replace(/["\\]/gu, String.raw`\$&`)}"`;

/** El programa en C, una línea por instrucción. */
export function textoDe(programa: Programa): readonly string[] {
  const declarados = new Set<string>();
  const dar = (puntero: string, valor: string): string => {
    const declara = !declarados.has(puntero);
    declarados.add(puntero);
    return `${declara ? 'char *' : ''}${puntero} = ${valor};`;
  };
  return programa.map((instruccion) => {
    switch (instruccion.clase) {
      case 'pedir':
        return dar(instruccion.en, `malloc(${String(instruccion.bytes)})`);
      case 'apuntar':
        return dar(instruccion.en, instruccion.a);
      case 'liberar':
        return `free(${instruccion.que});`;
      case 'copiar':
        return `strcpy(${instruccion.en}, ${entreComillas(instruccion.texto)});`;
      case 'imprimir':
        return `puts(${instruccion.que});`;
    }
  });
}

/* Los programas que puede escribir quien lee. */

const NOMBRE = /^[A-Za-z_]\w*$/u;

/** Las palabras que C se reserva y las funciones que usa el propio programa. */
const RESERVADAS: ReadonlySet<string> = new Set(
  `alignas alignof auto bool break case char const constexpr continue default do double else enum extern false float
  for goto if inline int long nullptr register restrict return short signed sizeof static static_assert struct switch
  thread_local true typedef typeof typeof_unqual union unsigned void volatile while malloc free strcpy puts main`.split(
    /\s+/u,
  ),
);

/** Lo que tiene de malo una línea para el compilador, o `null` si la acepta. */
function defectoDe(instruccion: Instruccion, declarados: ReadonlySet<string>): string | null {
  const [recibe, usa] =
    instruccion.clase === 'pedir'
      ? [instruccion.en, null]
      : instruccion.clase === 'apuntar'
        ? [instruccion.en, instruccion.a]
        : [null, instruccion.clase === 'copiar' ? instruccion.en : instruccion.que];
  if (recibe !== null && (!NOMBRE.test(recibe) || RESERVADAS.has(recibe))) {
    return `${citarCodigo(recibe)} no puede ser el nombre de una variable`;
  }
  if (usa !== null && !declarados.has(usa))
    return `usa \`${usa}\`, que no está declarado en ninguna línea anterior`;
  if (instruccion.clase === 'pedir' && !(Number.isSafeInteger(instruccion.bytes) && instruccion.bytes >= 0)) {
    return 'pide un número de bytes que no es entero o es negativo';
  }
  if (instruccion.clase === 'copiar' && /[\n\r\0]/u.test(instruccion.texto)) {
    return 'el texto tiene un salto de línea o un cero en medio';
  }
  return null;
}

/** Por qué no se puede ejecutar un programa, o `null` si compila. Tener errores de memoria no es un motivo. */
export function porQueNoVale(programa: Programa): string | null {
  if (programa.length === 0) return 'El programa no tiene ninguna línea.';
  const declarados = new Set<string>();
  for (const [indice, instruccion] of programa.entries()) {
    const defecto = defectoDe(instruccion, declarados);
    if (defecto !== null) return `La línea ${String(indice + 1)} no compila: ${defecto}.`;
    if (instruccion.clase === 'pedir' || instruccion.clase === 'apuntar') declarados.add(instruccion.en);
  }
  return null;
}
