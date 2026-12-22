/**
 * Dónde cae cada campo de cada tipo, como lo escribe Clang con «-fdump-record-layouts-complete»: el
 * desplazamiento, el campo y, al final, el tamaño. Cada campo se busca por su nombre en el tipo que lo declara,
 * y el tipo, por su nombre completo y por los campos que tiene.
 */
import type { NodoDelCodigo } from '#dominio/evidencia/origenes.ts';
import { camposDe, elUnico } from '#dominio/evidencia/tipos.ts';

const COMIENZO = '*** Dumping AST Record Layout';
const FILA = /^([\s\d:-]*)\| (\s*)(.*)$/u;
const ES_UN_TIPO = /^(?:struct|class|union) /u;
const ES_BASE = / \((?:primary |virtual |primary virtual )?base\)/u;
/** Lo que se dice de un campo detrás de su nombre. */
const COLETILLA = / \((?:(?:primary |virtual |primary virtual )?base|empty)\)/gu;

export interface LineaDeDisposicion {
  readonly texto: string;
  readonly nodo: NodoDelCodigo | null;
}

/** Una línea y las que van dentro de ella, con dos espacios más. */
interface Fila {
  readonly texto: string;
  readonly contenido: string;
  readonly dentro: Fila[];
}

function anidar(lineas: readonly string[]): readonly Fila[] {
  const raiz: Fila[] = [];
  const abiertas: Fila[] = [];
  for (const texto of lineas) {
    const [, , margen = '', contenido = ''] = FILA.exec(texto) ?? [];
    const fila = { texto: texto.trimEnd(), contenido, dentro: [] };
    abiertas.length = Math.min(abiertas.length, margen.length / 2);
    (abiertas.at(-1)?.dentro ?? raiz).push(fila);
    if (!contenido.startsWith('[')) abiertas.push(fila);
  }
  return raiz;
}

/** «struct Caja<struct a::P> caja» es de tipo «Caja<struct a::P>». `null` si no es un tipo con campos. */
function tipoEscrito(contenido: string): string | null {
  if (!ES_UN_TIPO.test(contenido)) return null;
  const desde = contenido.indexOf(' ') + 1;
  let abiertos = 0;
  for (let lugar = desde; lugar < contenido.length; lugar += 1) {
    const letra = contenido[lugar] ?? '';
    if ('<('.includes(letra)) abiertos += 1;
    if ('>)'.includes(letra)) abiertos -= 1;
    if (letra === ' ' && abiertos === 0) return contenido.slice(desde, lugar);
  }
  return contenido.slice(desde);
}

/** El nombre del campo de una línea: vacío si no lo tiene, y `null` si la línea no es un campo. */
function campoEscrito({ contenido }: Fila): string | null {
  if (contenido.startsWith('(') || contenido.startsWith('[') || ES_BASE.test(contenido)) return null;
  return /[\p{L}\p{N}_$]+$/u.exec(contenido.replaceAll(COLETILLA, ''))?.[0] ?? '';
}

export function leerDisposicion(
  texto: string,
  buscarTipos: (nombre: string) => readonly NodoDelCodigo[],
): readonly LineaDeDisposicion[] {
  /** Los tipos del archivo que pueden ser el de una línea: se llaman igual y tienen los mismos campos. */
  const candidatos = ({ contenido, dentro }: Fila): readonly NodoDelCodigo[] => {
    const nombre = tipoEscrito(contenido);
    const campos = dentro.map(campoEscrito).filter((campo) => campo !== null);
    return (nombre === null ? [] : buscarTipos(nombre)).filter((nodo) => {
      const suyos = camposDe(nodo);
      return suyos.length === campos.length && suyos.every(({ simbolo }, cual) => simbolo === campos[cual]);
    });
  };
  function* escribir(fila: Fila, nodo: NodoDelCodigo | null): Generator<LineaDeDisposicion> {
    yield { texto: fila.texto, nodo };
    const tipo = elUnico(candidatos(fila));
    const campos = tipo === null ? [] : [...camposDe(tipo)];
    for (const hija of fila.dentro) {
      const esCampo = campoEscrito(hija) !== null;
      yield* escribir(hija, esCampo ? (campos.shift() ?? null) : null);
    }
  }
  return texto
    .split(COMIENZO)
    .slice(1)
    .map((bloque) => anidar(bloque.split('\n').filter((linea) => FILA.test(linea))))
    .flatMap(([cabeza, ...cola]) => {
      // Los tipos de las cabeceras incluidas no se enseñan.
      const suyos = cabeza === undefined ? [] : candidatos(cabeza);
      if (cabeza === undefined || suyos.length === 0) return [];
      return [[...escribir(cabeza, elUnico(suyos)), ...cola.flatMap((fila) => [...escribir(fila, null)])]];
    })
    .flatMap((lineas, indice) => (indice === 0 ? lineas : [{ texto: '', nodo: null }, ...lineas]));
}
