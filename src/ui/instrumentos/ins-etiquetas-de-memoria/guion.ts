/** El guion de la escena libre, escrito a mano: una orden por renglón. */
import { BYTES, NOMBRES } from '#dominio/instrumentos/ins-etiquetas-de-memoria/estado.ts';
import type { Accion } from '#dominio/instrumentos/ins-etiquetas-de-memoria/estado.ts';
import { literal } from '#dominio/texto/marcado.ts';

const ORDENES_MAXIMAS = 40;
const ES_ASI = 'Escribe «pide 24», «usa A 23», «libera A» o «reutiliza A».';

export function escribirGuion(guion: readonly Accion[]): string {
  return guion
    .map((accion) => {
      switch (accion.tipo) {
        case 'pedir':
          return `pide ${accion.bytes}`;
        case 'usar':
          return `usa ${accion.puntero} ${accion.byte}`;
        case 'liberar':
          return `libera ${accion.puntero}`;
        case 'reutilizar':
          return `reutiliza ${accion.puntero}`;
      }
    })
    .join('\n');
}

function leerOrden(renglon: string): Accion | { readonly error: string } {
  const pide = /^pide\s+(\d+)$/iu.exec(renglon);
  if (pide !== null) {
    const bytes = Number(pide[1]);
    return bytes >= 1 && bytes <= BYTES
      ? { tipo: 'pedir', bytes }
      : { error: `En «${literal(renglon)}», los bytes van del 1 al ${BYTES}.` };
  }
  const partes = /^(usa|libera|reutiliza)\s+([a-z])(?:\s+(-?\d+))?$/iu.exec(renglon);
  const [, verbo = '', letra = '', numero] = partes ?? [];
  const puntero = letra.toUpperCase();
  const lleva = verbo.toLowerCase() === 'usa';
  if (partes === null || lleva !== (numero !== undefined))
    return { error: `«${literal(renglon)}» no se entiende. ${ES_ASI}` };
  if (!NOMBRES.includes(puntero))
    return { error: `No hay ningún puntero ${puntero}: van de la ${NOMBRES.at(0)} a la ${NOMBRES.at(-1)}.` };
  if (verbo.toLowerCase() === 'libera') return { tipo: 'liberar', puntero };
  if (!lleva) return { tipo: 'reutilizar', puntero };
  const byte = Number(numero);
  return Math.abs(byte) < BYTES
    ? { tipo: 'usar', puntero, byte }
    : {
        error: `En «${literal(renglon)}», el byte se cuenta desde el principio del bloque, hasta el ${BYTES - 1}.`,
      };
}

export function leerGuion(escrito: string): readonly Accion[] | { readonly error: string } {
  const renglones = escrito
    .split(/\n/u)
    .map((renglon) => renglon.trim())
    .filter((renglon) => renglon !== '');
  if (renglones.length > ORDENES_MAXIMAS)
    return { error: `Caben ${ORDENES_MAXIMAS} órdenes, y has escrito ${renglones.length}.` };
  const guion: Accion[] = [];
  for (const renglon of renglones) {
    const leida = leerOrden(renglon);
    if ('error' in leida) return leida;
    guion.push(leida);
  }
  return guion;
}
