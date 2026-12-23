/** El árbol sintáctico de Clang, línea a línea, y el nodo que hay en cada una. */
import { z } from 'zod';
import { finDeLaMacro, posicionesPorByte } from '#dominio/evidencia/origenes.ts';
import type { NodoDelCodigo } from '#dominio/evidencia/origenes.ts';

/** Lo que escribe arbol.py, con los sitios en bytes. */
interface NodoCrudo {
  readonly clase: string;
  readonly simbolo: string;
  readonly nombra: 'funcion' | 'estatica' | null;
  readonly lugar: number | null;
  readonly tramo: { readonly desde: number; readonly hasta: number; readonly macro: boolean } | null;
  readonly hijos: readonly NodoCrudo[];
}

const esquemaDeNodo: z.ZodType<NodoCrudo> = z.strictObject({
  clase: z.string(),
  simbolo: z.string(),
  nombra: z.enum(['funcion', 'estatica']).nullable(),
  lugar: z.int().nullable(),
  tramo: z.strictObject({ desde: z.int(), hasta: z.int(), macro: z.boolean() }).nullable(),
  get hijos() {
    return z.array(esquemaDeNodo);
  },
});
const esquema = z.array(z.strictObject({ nodo: esquemaDeNodo, texto: z.array(z.string()).optional() }));

export interface Declaracion {
  readonly nodo: NodoDelCodigo;
  /** Sus líneas en el árbol escrito, si se pidieron. */
  readonly texto: readonly string[];
}

export function leerArbol(json: string, codigo: string): readonly Declaracion[] {
  const posiciones = posicionesPorByte(codigo);
  const en = (byte: number): number => posiciones[byte] ?? codigo.length;
  const convertir = ({ clase, simbolo, nombra, lugar, tramo, hijos }: NodoCrudo): NodoDelCodigo => ({
    clase,
    simbolo,
    nombra,
    lugar: lugar === null ? null : en(lugar),
    tramo:
      tramo === null
        ? null
        : {
            desde: en(tramo.desde),
            hasta: tramo.macro ? finDeLaMacro(codigo, en(tramo.hasta)) : en(tramo.hasta),
          },
    hijos: hijos.map(convertir),
  });
  return esquema.parse(JSON.parse(json)).map(({ nodo, texto = [] }) => ({ nodo: convertir(nodo), texto }));
}

const LUGAR = String.raw`(?:<invalid sloc>|<scratch space>:\d+:\d+|<built-in>:\d+:\d+|(?:line|col):\d+(?::\d+)?|[^\s<>,:]+:\d+:\d+)`;
const SITIOS = new RegExp(String.raw`^( <${LUGAR}(?:, ${LUGAR})?>)(?: ${LUGAR})?`, 'u');
const DIRECCION = / 0x[0-9a-f]{6,16}(?=\s|$)/gu;
const RAMAS = /^((?:[| ] |[|`]-)*)(?:[a-z][a-z_ ]*: )?(\S+)/u;

/** La línea sin las direcciones de memoria del compilador ni los números de línea, que se enseñan de otra forma. */
export function limpiarLinea(linea: string): string {
  const [, ramas = '', clase = ''] = RAMAS.exec(linea) ?? [];
  const cabeza = linea.slice(0, linea.indexOf(clase, ramas.length) + clase.length);
  const resto = linea
    .slice(cabeza.length)
    .replace(/^ 0x[0-9a-f]+/u, '')
    .replace(/^(?: (?:parent|prev) 0x[0-9a-f]+)+/u, '')
    .replace(SITIOS, '');
  const trozos = resto.split(/("(?:[^"\\]|\\.)*")/u);
  return (
    cabeza +
    trozos.map((trozo, indice) => (indice % 2 === 0 ? trozo.replaceAll(DIRECCION, '') : trozo)).join('')
  );
}

export interface LineaDelArbol {
  readonly texto: string;
  readonly nodo: NodoDelCodigo | null;
}

function* enOrden(nodo: NodoDelCodigo): Generator<NodoDelCodigo> {
  yield nodo;
  for (const hijo of nodo.hijos) yield* enOrden(hijo);
}

/**
 * Casa cada línea con su nodo. Clang escribe los dos listados con el mismo recorrido, pero en el que se lee
 * añade líneas que no son nodos, como el espacio de nombres de «std::cout»: esas se quedan sin origen.
 */
export function lineasDelArbol(declaraciones: readonly Declaracion[]): readonly LineaDelArbol[] {
  return declaraciones.flatMap(({ nodo, texto }) => {
    const pendientes = [...enOrden(nodo)];
    const lineas = texto.map((linea) => {
      const clase = RAMAS.exec(linea)?.[2] ?? '';
      const esperada = pendientes[0]?.clase === '' ? '<<<NULL>>>' : pendientes[0]?.clase;
      return { texto: limpiarLinea(linea), nodo: clase === esperada ? (pendientes.shift() ?? null) : null };
    });
    if (pendientes.length > 0) {
      throw new Error(
        `el árbol de Clang no casa con sus sitios: sobra ${String(pendientes[0]?.clase)} después de «${lineas.at(-1)?.texto ?? ''}»`,
      );
    }
    return lineas;
  });
}
