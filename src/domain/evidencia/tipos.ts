/**
 * Los tipos con campos que declara un archivo, por el nombre completo con el que los llama el compilador:
 * «a::P» y «P» son dos tipos distintos. A los que no tienen nombre los llama por su sitio, «(unnamed at an.c:2:45)».
 */
import { posicionesPorByte } from './origenes.ts';
import type { NodoDelCodigo } from './origenes.ts';

const DE_CMASMAS: ReadonlySet<string> = new Set([
  'CXXRecordDecl',
  'ClassTemplateSpecializationDecl',
  'ClassTemplatePartialSpecializationDecl',
]);
const FUNCIONES = /(?:Function|Method|Constructor|Destructor|Conversion)Decl$/u;
const POR_SU_SITIO = /\((?:unnamed|anonymous|lambda)(?: \w+)? at (.+):(\d+):(\d+)\)$/u;

export const camposDe = ({ hijos }: NodoDelCodigo): readonly NodoDelCodigo[] =>
  hijos.filter(({ clase }) => clase === 'FieldDecl');

interface TipoDeclarado {
  readonly nombre: string;
  readonly nodo: NodoDelCodigo;
}

function* recorrer(nodos: readonly NodoDelCodigo[], camino: readonly string[]): Generator<TipoDeclarado> {
  for (const nodo of nodos) {
    const { clase, simbolo, hijos } = nodo;
    // En C, un tipo declarado dentro de otro no lleva delante el nombre del de fuera.
    const suyo = clase === 'RecordDecl' || simbolo.includes('::') ? [simbolo] : [...camino, simbolo];
    if (clase === 'RecordDecl' || DE_CMASMAS.has(clase)) {
      if (camposDe(nodo).length > 0) yield { nombre: suyo.join('::'), nodo };
      yield* recorrer(hijos, suyo);
    } else if (clase === 'NamespaceDecl') yield* recorrer(hijos, simbolo === '' ? camino : suyo);
    // Los que se declaran dentro de una función se llaman solo por su nombre.
    else yield* recorrer(hijos, FUNCIONES.test(clase) ? [] : camino);
  }
}

/** «Caja<struct a::P>::Nudo» es el «Caja::Nudo» del código. */
function sinArgumentos(nombre: string): string {
  let abiertos = 0;
  let resto = '';
  for (const letra of nombre) {
    if (letra === '<') abiertos += 1;
    if (abiertos === 0) resto += letra;
    if (letra === '>') abiertos -= 1;
  }
  return resto;
}

/** Prepara la búsqueda. Contesta todos los que se llaman así: si hay más de uno, no se sabe cuál es. */
export function tiposDe(
  codigo: string,
  archivo: string,
  arbol: readonly NodoDelCodigo[],
): (nombre: string) => readonly NodoDelCodigo[] {
  const tipos = [...recorrer(arbol, [])];
  const lineas = codigo.split('\n');
  const posicionDe = (linea: number, columna: number): number =>
    lineas.slice(0, linea - 1).reduce((suma, { length }) => suma + length + 1, 0) +
    (posicionesPorByte(lineas[linea - 1] ?? '')[columna - 1] ?? 0);
  return (nombre) => {
    const [sitio, suArchivo, linea, columna] = POR_SU_SITIO.exec(nombre) ?? [];
    if (sitio === undefined) {
      const buscado = sinArgumentos(nombre);
      return tipos.filter((tipo) => tipo.nombre === buscado).map(({ nodo }) => nodo);
    }
    if (suArchivo !== archivo) return [];
    const posicion = posicionDe(Number(linea), Number(columna));
    return tipos.filter(({ nodo }) => nodo.tramo?.desde === posicion).map(({ nodo }) => nodo);
  };
}

/**
 * El único de ellos, o `null`. Las versiones de una plantilla salen todas del mismo código y cuentan como una: se
 * reconocen por dónde acaban, porque unas empiezan en «template» y otras en «struct».
 */
export function elUnico(nodos: readonly NodoDelCodigo[]): NodoDelCodigo | null {
  const [primero, ...demas] = nodos;
  return primero !== undefined && demas.every(({ tramo }) => tramo?.hasta === primero.tramo?.hasta)
    ? primero
    : null;
}
