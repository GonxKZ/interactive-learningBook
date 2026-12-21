/**
 * Los programas que se pueden seguir: punteros a texto, y cuatro cosas que hacer con ellos. Bastan para
 * provocar todos los errores de la memoria dinámica que cuenta el capítulo.
 */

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
