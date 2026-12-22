/**
 * Encuentra, en el texto de un módulo de datos, la línea en la que está escrito el valor al que lleva un
 * camino como `capitulos[3].terminos[1]`. Sigue el árbol sintáctico de TypeScript, no el texto: atraviesa
 * constantes, `as const`, `satisfies`, llamadas como `planificar({...})` y expansiones `...vacio`, que es
 * como están escritos los planes y los datos del libro.
 *
 * Cuando el camino no se puede seguir hasta el final, devuelve la línea de lo último que encontró: el
 * objeto al que le falta un campo o la lista a la que le falta un elemento.
 */
import ts from 'typescript';

export type Localizador = (camino: readonly PropertyKey[]) => number | null;

const NINGUNO: Localizador = () => null;

function nombreDe(nombre: ts.PropertyName): string | null {
  return ts.isIdentifier(nombre) ||
    ts.isStringLiteral(nombre) ||
    ts.isNumericLiteral(nombre) ||
    ts.isNoSubstitutionTemplateLiteral(nombre)
    ? nombre.text
    : null;
}

interface Hallazgo {
  /** Lo que da la línea: el campo con su nombre, o el elemento de la lista. */
  readonly nodo: ts.Node;
  /** Lo que vale, para seguir bajando; `null` si es algo que no se puede recorrer, como un método. */
  readonly valor: ts.Expression | null;
}

/**
 * Sitúa caminos dentro del valor que exporta un archivo: el de `export default` o, si se pide, el de una
 * constante con nombre.
 */
export function crearLocalizador(fuente: string, exportacion: string | null = null): Localizador {
  const archivo = ts.createSourceFile('modulo.ts', fuente, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const constantes = new Map<string, ts.Expression>();
  let exportado: ts.Expression | null = null;
  for (const sentencia of archivo.statements) {
    if (ts.isVariableStatement(sentencia)) {
      for (const { name, initializer } of sentencia.declarationList.declarations) {
        if (ts.isIdentifier(name) && initializer !== undefined) constantes.set(name.text, initializer);
      }
    } else if (ts.isExportAssignment(sentencia) && sentencia.isExportEquals !== true) {
      exportado = sentencia.expression;
    }
  }
  const raiz = exportacion === null ? exportado : (constantes.get(exportacion) ?? null);
  if (raiz === null) return NINGUNO;
  const inicio = raiz;

  /** Quita lo que no cambia el valor: paréntesis, tipos, nombres de constantes y envoltorios. */
  const desenvolver = (expresion: ts.Expression): ts.Expression => {
    const vistos = new Set<string>();
    let actual = expresion;
    for (;;) {
      if (
        ts.isParenthesizedExpression(actual) ||
        ts.isAsExpression(actual) ||
        ts.isSatisfiesExpression(actual) ||
        ts.isNonNullExpression(actual) ||
        ts.isTypeAssertionExpression(actual)
      ) {
        actual = actual.expression;
        continue;
      }
      // Solo las llamadas a una función por su nombre, como planificar({...}) o registrar(lab).
      const [primero] =
        ts.isCallExpression(actual) && ts.isIdentifier(actual.expression) ? actual.arguments : [];
      if (primero !== undefined) {
        actual = primero;
        continue;
      }
      const valor =
        ts.isIdentifier(actual) && !vistos.has(actual.text) ? constantes.get(actual.text) : undefined;
      if (valor === undefined || !ts.isIdentifier(actual)) return actual;
      vistos.add(actual.text);
      actual = valor;
    }
  };

  /** El campo `clave` de un objeto. Si aparece varias veces vale el último, también dentro de expansiones. */
  const campo = (
    objeto: ts.ObjectLiteralExpression,
    clave: string,
    vistos: Set<ts.Node>,
  ): Hallazgo | null => {
    if (vistos.has(objeto)) return null;
    vistos.add(objeto);
    for (const miembro of [...objeto.properties].reverse()) {
      if (ts.isSpreadAssignment(miembro)) {
        const dentro = desenvolver(miembro.expression);
        const hallado = ts.isObjectLiteralExpression(dentro) ? campo(dentro, clave, vistos) : null;
        if (hallado !== null) return hallado;
      } else if (ts.isShorthandPropertyAssignment(miembro)) {
        if (miembro.name.text === clave) return { nodo: miembro, valor: miembro.name };
      } else if (nombreDe(miembro.name) === clave) {
        return { nodo: miembro, valor: ts.isPropertyAssignment(miembro) ? miembro.initializer : null };
      }
    }
    return null;
  };

  /** El elemento `indice` de una lista, si ninguna expansión antes de él impide contarlo. */
  const elemento = (lista: ts.ArrayLiteralExpression, indice: number): Hallazgo | null => {
    const hasta = lista.elements.slice(0, indice + 1);
    const buscado = hasta[indice];
    if (buscado === undefined || hasta.some((uno) => ts.isSpreadElement(uno))) return null;
    return { nodo: buscado, valor: buscado };
  };

  /** Un paso del camino: el campo de un objeto o el elemento de una lista; `undefined` si no se puede dar. */
  const paso = (valor: ts.Expression, clave: PropertyKey): Hallazgo | null | undefined => {
    if (typeof clave === 'number' && ts.isArrayLiteralExpression(valor)) return elemento(valor, clave);
    if (typeof clave === 'string' && ts.isObjectLiteralExpression(valor))
      return campo(valor, clave, new Set());
    return undefined;
  };

  return (camino) => {
    let nodo: ts.Node = inicio;
    let valor: ts.Expression | null = desenvolver(inicio);
    for (const clave of camino) {
      if (valor === null) break;
      const hallado = paso(valor, clave);
      if (hallado === undefined) break;
      if (hallado === null) {
        nodo = valor;
        break;
      }
      nodo = hallado.nodo;
      valor = hallado.valor === null ? null : desenvolver(hallado.valor);
    }
    return archivo.getLineAndCharacterOfPosition(nodo.getStart(archivo)).line + 1;
  };
}

export function ubicarCamino(
  fuente: string,
  camino: readonly PropertyKey[],
  exportacion: string | null = null,
): number | null {
  return crearLocalizador(fuente, exportacion)(camino);
}

/**
 * En un archivo de datos, la primera línea que nombra el destino de una conexión: entre comillas, como
 * en `termino: 'pila'`, o en una mención `[[pila]]` o `[[pila|…]]`. De una pieza se busca su lámina.
 */
export function lineaQueNombra(fuente: string, destino: string): number | null {
  const id = destino.slice(destino.indexOf(':') + 1).replace(/#.*$/u, '');
  const escapado = id.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
  const patron = new RegExp(`['"\`]${escapado}['"\`]|\\[\\[${escapado}(?:\\||\\]\\])`, 'u');
  const indice = fuente.split('\n').findIndex((linea) => patron.test(linea));
  return indice === -1 ? null : indice + 1;
}
