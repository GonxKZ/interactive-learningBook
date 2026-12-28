/** Cómo se cuenta cada paso de un reparto, antes de darlo y después. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Estado, Hecho, Suceso } from './motor.ts';
import { cifraDe, conTresCifras, enOrdenPor } from './reparto.ts';
import type { Cifra } from './reparto.ts';

export const CIFRAS: Readonly<Record<Cifra, string>> = { 0: 'unidades', 1: 'decenas', 2: 'centenas' };

const FILA = new Intl.ListFormat('es');

export interface ComoQueda {
  readonly dice: string;
  /** Si se ha perdido lo que habían ordenado los repartos de antes. */
  readonly seHaPerdido: boolean;
}

/** Cómo está la lista con los repartos que lleva. Por la cifra del último siempre está en orden. */
export function comoQueda({ de, cifras, reparto }: Estado): ComoQueda | null {
  const pasadas = cifras.slice(0, reparto);
  const ultima = pasadas.at(-1);
  if (ultima === undefined) return null;
  if (!enOrdenPor(de, pasadas)) return { dice: `En orden solo por las ${CIFRAS[ultima]}`, seHaPerdido: true };
  const dice =
    pasadas.length === 1
      ? `En orden por las ${CIFRAS[ultima]}`
      : pasadas.length === cifras.length
        ? 'La lista está en orden'
        : `En orden por ${FILA.format(pasadas.toSorted((una, otra) => otra - una).map((cifra) => CIFRAS[cifra]))}`;
  return { dice, seHaPerdido: false };
}

export function describir(_: Accion, estado: Estado): string {
  const { fase, reparto, cifras, de, colocados, desdeElPrimero } = estado;
  const cifra = CIFRAS[cifras[reparto] ?? 0];
  switch (fase) {
    case 'contar':
      return `Contar cuántos hay de cada cifra en las ${cifra}`;
    case 'sumar':
      return 'Sumar los que van antes de cada montón';
    case 'colocar': {
      const numero = de[desdeElPrimero ? colocados : de.length - 1 - colocados] ?? 0;
      return `Colocar el ${conTresCifras(numero)}`;
    }
    case 'fin':
      return 'Seguir repartiendo';
  }
}

function contarlo(hecho: Hecho): string {
  switch (hecho.tipo) {
    case 'cuenta':
      return `Se recorre la lista entera y se cuenta cuántos tienen cada cifra en las ${CIFRAS[hecho.cifra]}. Hay ${hecho.montones} montones con alguno.`;
    case 'suma':
      return 'Cada montón empieza detrás de todos los anteriores. Ahora los contadores dicen en qué casilla va el siguiente de cada uno.';
    case 'coloca': {
      const cual = cifraDe(hecho.numero, hecho.cifra);
      const va = `El ${conTresCifras(hecho.numero)} tiene un ${cual} en las ${CIFRAS[hecho.cifra]} y va a la casilla ${hecho.casilla}.`;
      if (hecho.acaba === null) return va;
      const como = hecho.acaba.enOrden
        ? 'Mirando solo las cifras que ya han pasado, la lista está en orden.'
        : 'Lo que habían ordenado los repartos de antes se ha perdido.';
      return `${va} Era el último. ${como}${hecho.acaba.quedan === 0 ? '' : ' Se vuelve a repartir.'}`;
    }
    case 'acabado':
      return 'Ya se han hecho todos los repartos.';
  }
}

export const narrar = (suceso: Suceso): Narracion => ({ texto: contarlo(suceso), piezas: suceso.piezas });
