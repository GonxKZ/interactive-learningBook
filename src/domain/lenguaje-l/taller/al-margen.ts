/** Lo que se escribe al margen del programa mientras se ejecuta: cuánto ha valido cada renglón. */
import type { LugarEnElArbol } from '../arbol.ts';
import type { Expresion, Nodo } from '../ast.ts';
import type { Marca } from './renglones.ts';
import type { Seguimiento, ValorVisto } from './seguir.ts';
import type { Valor } from '../valores.ts';

const CIFRAS = 5;
const LARGO_DE_TEXTO = 14;

/** Un valor en pocas letras. Un `Num` se redondea a cinco cifras; entero se lee en la nota. */
export function escribirCorto(valor: Valor): string {
  if (valor === null) return 'nada';
  if (typeof valor === 'bigint') return valor.toString();
  if (typeof valor === 'boolean') return valor ? 'cierto' : 'falso';
  if (typeof valor === 'number') {
    if (Number.isNaN(valor)) return 'nan';
    if (!Number.isFinite(valor)) return valor > 0 ? 'inf' : '-inf';
    return String(Number(valor.toPrecision(CIFRAS)));
  }
  if (typeof valor === 'string') {
    const letras = Array.from(valor.replaceAll('\n', '↵'));
    return letras.length <= LARGO_DE_TEXTO
      ? `"${letras.join('')}"`
      : `"${letras.slice(0, LARGO_DE_TEXTO - 1).join('')}…"`;
  }
  return valor.clase === 'estructura' ? valor.nombre : 'fn';
}

/** Lo que merece la pena leer de un nodo sin tener que tocarlo: lo que se guarda, se decide o se escribe. */
function loQueCuenta(nodo: Nodo): Expresion | null {
  if (nodo.clase === 'ligadura' || nodo.clase === 'asignacion' || nodo.clase === 'inicializador')
    return nodo.valor;
  if (nodo.clase === 'si') return nodo.condicion;
  if (nodo.clase === 'expresion') {
    const { expresion } = nodo;
    const escribe =
      expresion.clase === 'llamada' &&
      expresion.funcion.clase === 'identificador' &&
      expresion.funcion.nombre === 'escribe';
    return escribe ? (expresion.argumentos[0] ?? null) : null;
  }
  if (nodo.clase !== 'devuelve') return null;
  return nodo.valor?.clase === 'con' || nodo.valor?.clase === 'literal-estructura' ? null : nodo.valor;
}

/** Por número de renglón, desde el 1. Si en uno hay varios, van en orden. */
export function valoresPorRenglon(
  arbol: ReadonlyMap<number, LugarEnElArbol>,
  { valores }: Pick<Seguimiento, 'valores'>,
): ReadonlyMap<number, readonly ValorVisto[]> {
  const renglones = new Map<number, ValorVisto[]>();
  for (const { nodo } of arbol.values()) {
    const cuenta = loQueCuenta(nodo);
    const visto = cuenta === null ? undefined : valores.get(cuenta.id);
    if (cuenta === null || visto === undefined) continue;
    const { linea } = cuenta.tramo.inicio;
    renglones.set(linea, [...(renglones.get(linea) ?? []), visto]);
  }
  return renglones;
}

/** Las sentencias por las que no se ha pasado, para imprimirlas más flojas. */
export function sinPasar(
  arbol: ReadonlyMap<number, LugarEnElArbol>,
  { pasados }: Pick<Seguimiento, 'pasados'>,
): readonly Marca<'sin-pasar'>[] {
  const marcas: Marca<'sin-pasar'>[] = [];
  for (const { nodo, padre } of arbol.values()) {
    const deSentencias = padre !== null && arbol.get(padre)?.nodo.clase === 'bloque';
    if (!deSentencias || pasados.has(nodo.id) || !pasados.has(padre)) continue;
    marcas.push({
      clase: 'sin-pasar',
      desde: nodo.tramo.inicio.indice,
      hasta: nodo.tramo.fin.indice,
    });
  }
  // Un bloque en el que no se ha entrado va entero, y lo de dentro ya no hace falta mirarlo.
  for (const { nodo } of arbol.values()) {
    if (nodo.clase !== 'si' || !pasados.has(nodo.id)) continue;
    for (const rama of [nodo.entonces, nodo.sino]) {
      if (rama === null || pasados.has(rama.id)) continue;
      const { inicio, fin } = rama.tramo;
      marcas.push({ clase: 'sin-pasar', desde: inicio.indice, hasta: fin.indice });
    }
  }
  return marcas;
}
