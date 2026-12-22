/**
 * Dónde cae cada campo de cada tipo, como lo escribe Clang con «-fdump-record-layouts-complete»: el
 * desplazamiento, el campo y, al final, el tamaño. Cada campo se busca por su nombre en el tipo que lo declara.
 */
import type { NodoDelCodigo } from '#dominio/evidencia/origenes.ts';

const COMIENZO = '*** Dumping AST Record Layout';
const FILA = /^([\s\d:-]*)\| (\s*)(.*)$/u;
const TIPO = /^(?:struct|class|union)\s+(?:.*::)?([\w$]+)/u;
const REGISTROS: ReadonlySet<string> = new Set([
  'RecordDecl',
  'CXXRecordDecl',
  'ClassTemplateSpecializationDecl',
]);

export interface LineaDeDisposicion {
  readonly texto: string;
  readonly nodo: NodoDelCodigo | null;
}

function* registrosDe(nodos: readonly NodoDelCodigo[]): Generator<NodoDelCodigo> {
  for (const nodo of nodos) {
    if (REGISTROS.has(nodo.clase) && nodo.hijos.some(({ clase }) => clase === 'FieldDecl')) yield nodo;
    yield* registrosDe(nodo.hijos);
  }
}

export function leerDisposicion(
  texto: string,
  arbol: readonly NodoDelCodigo[],
): readonly LineaDeDisposicion[] {
  const registros = new Map([...registrosDe(arbol)].map((nodo) => [nodo.simbolo, nodo]));
  const bloques = texto
    .split(COMIENZO)
    .slice(1)
    .map((bloque) => bloque.split('\n').filter((linea) => FILA.test(linea)));
  return bloques
    .map((filas) => {
      // Dentro de cada campo que es a su vez un tipo van los campos de ese tipo, con dos espacios más.
      const contexto: (NodoDelCodigo | undefined)[] = [];
      return filas.map((fila): LineaDeDisposicion => {
        const [, , margen = '', contenido = ''] = FILA.exec(fila) ?? [];
        const hondura = margen.length / 2;
        const nombre = /([\w$]+)$/u.exec(contenido)?.[1];
        const tipo = registros.get(TIPO.exec(contenido)?.[1] ?? '');
        const campo =
          hondura === 0
            ? tipo
            : contexto[hondura - 1]?.hijos.find(
                ({ clase, simbolo }) => clase === 'FieldDecl' && simbolo === nombre,
              );
        if (!contenido.startsWith('[')) contexto[hondura] = tipo;
        return { texto: fila.trimEnd(), nodo: contenido.startsWith('[') ? null : (campo ?? null) };
      });
    })
    .filter(([primera]) => primera?.nodo !== null && primera !== undefined)
    .flatMap((filas, indice) => (indice === 0 ? filas : [{ texto: '', nodo: null }, ...filas]));
}
