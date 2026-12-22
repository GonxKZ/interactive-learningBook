/**
 * Programas al azar a partir de una semilla. La misma semilla da siempre el mismo programa, así que lo
 * que hizo glibc con él se puede guardar y volver a comparar sin ejecutar nada.
 *
 * Los textos se eligen para que muchos se pasen por poco: es ahí donde una letra cambia el final.
 */
import type { Instruccion, Programa } from '../programa.ts';

const PUNTEROS = ['a', 'b', 'c', 'd'] as const;
const PETICIONES = [1, 10, 24, 24, 24, 24, 24, 25, 40, 40, 41, 100, 200, 1000, 1032] as const;
/** Letras que encienden marcas distintas en una cabecera, y `!`, que es la cabecera de un bloque de 32. */
const LETRAS = ['a', 'b', 'd', 'e', 'p', 's', '!', '1'] as const;

/** Mulberry32: un generador de 32 bits de estado, de sobra para elegir programas. */
function azar(semilla: number): (limite: number) => number {
  let estado = semilla >>> 0;
  return (limite) => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let mezcla = Math.imul(estado ^ (estado >>> 15), estado | 1);
    mezcla ^= mezcla + Math.imul(mezcla ^ (mezcla >>> 7), mezcla | 61);
    return ((mezcla ^ (mezcla >>> 14)) >>> 0) % limite;
  };
}

export function programaAlAzar(semilla: number): Programa {
  const hasta = azar(semilla);
  const uno = <T>(lista: readonly T[]): T => {
    const elegido = lista[hasta(lista.length)];
    if (elegido === undefined) throw new Error('no se puede elegir de una lista vacía');
    return elegido;
  };
  const pedidos = new Map<string, number>();

  const texto = (cabe: number): string => {
    const largo = Math.max(0, uno([cabe - 1, cabe, cabe + 1, cabe + 2, cabe + 3, cabe + 5, cabe + 7, 12]));
    const letra = uno(LETRAS);
    const final = uno(LETRAS);
    return letra.repeat(Math.max(0, largo - 1)) + (largo === 0 ? '' : final);
  };

  const instruccion = (): Instruccion => {
    const conocidos = [...pedidos.keys()];
    const que = hasta(10);
    if (conocidos.length === 0 || que < 3) {
      const en = uno(PUNTEROS);
      const bytes = uno(PETICIONES);
      pedidos.set(en, bytes);
      return { clase: 'pedir', en, bytes };
    }
    const cual = uno(conocidos);
    if (que < 6) return { clase: 'liberar', que: cual };
    if (que < 8) return { clase: 'copiar', en: cual, texto: texto(Math.min(pedidos.get(cual) ?? 24, 48)) };
    if (que < 9) return { clase: 'imprimir', que: cual };
    const en = uno(PUNTEROS);
    pedidos.set(en, pedidos.get(cual) ?? 24);
    return { clase: 'apuntar', en, a: cual };
  };

  return Array.from({ length: 5 + hasta(9) }, instruccion);
}
