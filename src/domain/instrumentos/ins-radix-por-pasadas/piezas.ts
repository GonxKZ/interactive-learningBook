/** Las piezas del reparto: los números, los montones y la cifra que se mira. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Estado } from './motor.ts';
import { CIFRAS } from './palabras.ts';
import { cifraDe, conTresCifras } from './reparto.ts';
import type { Cifra } from './reparto.ts';

export const deNumero = (numero: number): string => `numero-${numero}`;

export const piezas = ({ numeros }: Estado): readonly string[] => [
  ...numeros.map(deNumero),
  'montones',
  'cifra',
];

const laCifra = ({ cifras, reparto }: Estado): Cifra => cifras[reparto] ?? cifras.at(-1) ?? 0;

function examinarNumero(estado: Estado, numero: number): PiezaViva | null {
  const { de, a, fase, montones } = estado;
  if (!de.includes(numero)) return null;
  const cifra = laCifra(estado);
  const cual = cifraDe(numero, cifra);
  const [lee, escribe] = [de.indexOf(numero), a.indexOf(numero)];
  return {
    id: deNumero(numero),
    padre: null,
    nombre: `El ${conTresCifras(numero)}`,
    valor:
      escribe === -1 ? `en la casilla ${lee} de la lista que se lee` : `colocado en la casilla ${escribe}`,
    explicacion:
      fase === 'fin'
        ? 'Ya no se mueve más.'
        : escribe !== -1
          ? `Tiene un ${cual} en las ${CIFRAS[cifra]}, y ahí empieza o sigue el montón de los suyos.`
          : fase === 'colocar'
            ? `Tiene un ${cual} en las ${CIFRAS[cifra]}. Si le tocara ahora, iría a la casilla ${montones[cual] ?? 0}.`
            : `Tiene un ${cual} en las ${CIFRAS[cifra]}, que es lo único que se mira en este reparto.`,
    partes: [],
    relaciones: [],
  };
}

const QUE_SON = {
  contar: 'Hay un contador por cifra. Antes de cada reparto se ponen todos a cero.',
  sumar: 'Cuántos números hay con cada cifra. Para saber dónde empieza un montón falta sumar los de antes.',
  colocar:
    'La casilla en la que va el siguiente número de cada montón. Avanza uno cada vez que se coloca alguno.',
  fin: 'Ya no hacen falta.',
} as const;

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const { fase, montones } = estado;
  if (id === 'montones') {
    return {
      ...{ id, padre: null, nombre: 'Los contadores de los montones', valor: montones.join(' ') },
      explicacion: QUE_SON[fase],
      ...{ partes: [], relaciones: [] },
    };
  }
  if (id === 'cifra') {
    return {
      ...{ id, padre: null, nombre: 'La cifra que se mira' },
      valor: fase === 'fin' ? 'ninguna, ya se ha acabado' : CIFRAS[laCifra(estado)],
      explicacion: 'En cada reparto se mira una sola, y las demás no cuentan.',
      ...{ partes: [], relaciones: [] },
    };
  }
  const [, numero] = /^numero-(\d{1,3})$/u.exec(id) ?? [];
  return numero === undefined || String(Number(numero)) !== numero
    ? null
    : examinarNumero(estado, Number(numero));
}
