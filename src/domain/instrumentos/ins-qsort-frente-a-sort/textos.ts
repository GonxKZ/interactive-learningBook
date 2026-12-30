/** Lo que se lee con cada pareja. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import type { Lista, Manera, Pareja, Suceso } from './estado.ts';

export const QUIEN: Readonly<Record<Manera, string>> = {
  qsort: '`qsort`',
  'qsort-double': '`qsort`',
  sort: '`std::sort`',
};

export const COMO_LLEGAN: Readonly<Record<Lista, string>> = {
  'las-del-programa': 'las del programa',
  'en-orden': 'ya en orden',
  'al-reves': 'al revés',
};

const EN_ALTO = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** `6,4·10⁻³¹⁴`. */
export function enPotencias(numero: number): string {
  if (numero === 0) return '0';
  const [cifras = '0', exponente = '0'] = numero.toExponential(1).split('e');
  const alto = exponente
    .replace('+', '')
    .replace('-', '⁻')
    .replaceAll(/\d/gu, (cifra) => EN_ALTO.charAt(Number(cifra)));
  return `${numeroEscrito(Number(cifras))}·10${alto}`;
}

/** Los dos números tal como los ve la función. */
export const loQueLee = (manera: Manera, { lee }: Pareja): readonly [string, string] => {
  const escribir = manera === 'qsort-double' ? enPotencias : numeroEscrito;
  return [escribir(lee[0]), escribir(lee[1])];
};

/** ¿Ha dicho la verdad? */
export const acierta = ({ antes, notas }: Pareja): boolean => antes === Math.min(...notas);

/** La nota que hay detrás de una, que es la que se lleva quien lee ocho bytes. */
const laDeAlLado = ({ array }: Pareja, sitio: Pareja['uno']): number =>
  sitio === 'fuera' ? 0 : (array[sitio + 1] ?? 0);

function contar(manera: Manera, pareja: Pareja): string {
  const { notas, antes, uno, otro } = pareja;
  switch (manera) {
    case 'sort':
      return `\`${notas[0]} < ${notas[1]}\` se mira ahí mismo, sin llamar a nadie. Va antes el ${antes}.`;
    case 'qsort':
      return `\`qsort\` pasa dos direcciones y la función lee ${notas[0]} y ${notas[1]}. Contesta que va antes el ${antes}.`;
    case 'qsort-double':
      return `Con el ${notas[0]} se lleva también el ${laDeAlLado(pareja, uno)}, y con el ${notas[1]}, el ${laDeAlLado(pareja, otro)}. Contesta que va antes el ${antes}${acierta(pareja) ? '' : ', y no es verdad'}.`;
  }
}

export const enFila = (notas: readonly (number | null)[]): string =>
  notas.map((nota) => nota ?? '_').join(' ');

export function narrar(suceso: Suceso): Narracion {
  if (suceso.tipo === 'acabado') return { texto: 'No queda ninguna pareja por comparar.' };
  const { manera, cambia } = suceso;
  const piezas = [
    'funcion',
    ...(cambia.array ? ['array'] : []),
    ...(cambia.aparte ? ['aparte'] : []),
    ...(suceso.tipo === 'comparadas' ? ['cuentas'] : []),
  ];
  if (suceso.tipo === 'colocadas') {
    return {
      texto: `${QUIEN[manera]} ha acabado, y quedan ${enFila(suceso.array)}. ${suceso.enOrden ? 'Están en orden.' : 'No están en orden, y nadie ha avisado.'}`,
      categoria: 'implementacion',
      piezas,
    };
  }
  return { texto: contar(manera, suceso.pareja), categoria: 'implementacion', piezas };
}
