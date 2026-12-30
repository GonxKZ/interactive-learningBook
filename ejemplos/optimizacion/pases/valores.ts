// Dos cuentas iguales con los mismos datos son una sola.
import { sustituye } from './comun.ts';
import { de, dominadores, ordenar, predecesores } from './grafo.ts';
import type { Funcion, Instruccion } from './ir.ts';

// region: clave
const DA_IGUAL_EL_ORDEN = ['suma_e', 'mul_e', 'igual_e'];

/** Dos líneas con la misma clave dan el mismo resultado. */
export function clave({ operacion, operandos }: Instruccion): string {
  const datos = DA_IGUAL_EL_ORDEN.includes(operacion)
    ? operandos.toSorted()
    : operandos;
  return `${operacion} ${datos.join(' ')}`;
}
// endregion

// region: sencilla
/** Un nombre o un número que ya valía lo que da esta línea. */
function sencilla(i: Instruccion): string | undefined {
  const [a = '', b = ''] = i.operandos;
  const otros = i.operandos.filter((o) => o !== i.destino);
  if (i.operacion === 'phi')
    return new Set(otros).size === 1 ? otros[0] : undefined;
  if (i.operacion === 'copia') return a;
  if (i.operacion === 'suma_e' && a === '0') return b;
  if (i.operacion === 'suma_e' && b === '0') return a;
  if (i.operacion === 'resta_e' && b === '0') return a;
  if (i.operacion === 'resta_e' && a === b) return '0';
  if (i.operacion === 'mul_e' && a === '1') return b;
  if (i.operacion === 'mul_e' && b === '1') return a;
  return undefined;
}
// endregion

export function valores(funcion: Funcion): Funcion {
  const nueva = sustituye(funcion, (o) => o);
  const orden = ordenar(nueva.bloques);
  const inmediato = dominadores(orden, predecesores(nueva.bloques));
  const primero = new Map<string, string>();
  const lee = (o: string): string => primero.get(o) ?? o;

  // region: recorre
  function recorre(nombre: string, deArriba: Map<string, string>): void {
    const hechas = new Map(deArriba);
    const bloque = nueva.bloques.find((b) => b.nombre === nombre);
    if (bloque === undefined) return;
    bloque.instrucciones = bloque.instrucciones.filter((i) => {
      if (i.destino === null) return true;
      i.operandos = i.operandos.map(lee);
      const igual = sencilla(i) ?? hechas.get(clave(i));
      if (igual !== undefined) primero.set(i.destino, igual);
      else if (i.operacion !== 'phi') hechas.set(clave(i), i.destino);
      return igual === undefined;
    });
    for (const hijo of orden)
      if (hijo !== nombre && de(inmediato, hijo) === nombre)
        recorre(hijo, hechas);
  }
  // endregion

  recorre(orden[0] ?? '', new Map());
  return sustituye(nueva, lee);
}
