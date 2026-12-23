/** Lo que se cuenta de cada suceso, para quien no está mirando el dibujo. */
import type { Narracion } from '../../nucleo/motor.ts';
import { escribirNumero } from '../comun/bytes.ts';
import { contar, enumerar } from '../comun/frases.ts';
import { elemento, escribirDato } from './nombres.ts';
import type { Igualdad, Lectura, Suceso } from './sucesos.ts';

type Suma = Extract<Suceso, { tipo: 'suma' }>;
type Compara = Extract<Suceso, { tipo: 'compara' }>;
type Cambia = Extract<Suceso, { tipo: 'cambia' }>;

/** Junta a los que traen lo mismo, de menos líneas a más. */
const agrupar = (lecturas: readonly Lectura[]): readonly (readonly [number, readonly string[]])[] =>
  [...Map.groupBy(lecturas, ({ lineas }) => lineas)]
    .map(([lineas, suyas]) => [lineas, suyas.map(({ en }) => en)] as const)
    .toSorted(([una], [otra]) => una - otra);

function narrarSuma({ desde, hasta, numero, lecturas, total, quedan }: Suma): string {
  const que =
    numero === 'varios'
      ? `Se leen ${contar(hasta - desde, 'número', 'números')}, de ${elemento(desde)} a ${elemento(hasta - 1)}.`
      : numero === null
        ? `En ${elemento(desde)} no hay nada, y no se suma nada.`
        : `Se lee ${elemento(desde)}, que vale ${escribirNumero(numero)}.`;
  const grupos = agrupar(lecturas);
  const [primero, ...otros] = grupos.filter(([cuantas]) => cuantas > 0);
  const yaEstaba = grupos.find(([cuantas]) => cuantas === 0)?.[1] ?? [];
  const traer =
    primero === undefined
      ? 'Todo estaba ya en las líneas que se habían traído.'
      : `Hay que traer ${contar(primero[0], 'línea de 64 bytes', 'líneas de 64 bytes')} en ${enumerar(primero[1])}${otros
          .map(([cuantas, quienes]) => `; ${escribirNumero(cuantas)}, en ${enumerar(quienes)}`)
          .join('')}.${yaEstaba.length === 0 ? '' : ` En ${enumerar(yaEstaba)} ya estaba.`}`;
  return `${que} ${traer} ${quedan ? 'La suma va por' : 'La suma acaba en'} ${escribirNumero(total)}.`;
}

function narrarComparacion({ uno, otro, numeros, igualdades, repetida }: Compara): string {
  if (repetida) return `Ya se había comparado ${elemento(uno)} con ${elemento(otro)}.`;
  const [primero, segundo] = numeros;
  const valen =
    primero === segundo
      ? `${elemento(uno)} y ${elemento(otro)} valen ${escribirDato(primero)}.`
      : `${elemento(uno)} vale ${escribirDato(primero)} y ${elemento(otro)}, ${escribirDato(segundo)}.`;
  const grupo = (compara: Igualdad['compara'], iguales: boolean): readonly string[] =>
    igualdades.filter((una) => una.compara === compara && una.iguales === iguales).map(({ en }) => en);
  // Un hueco no es ningún número.
  const que = primero === null || segundo === null ? 'los dos elementos' : 'los números';
  const frases = [
    { quienes: grupo('numeros', true), dice: `compara ${que} y dice que son iguales` },
    { quienes: grupo('numeros', false), dice: `compara ${que} y dice que son distintos` },
    {
      quienes: grupo('direcciones', true),
      dice: 'compara las direcciones, y las dos llevan a la misma caja',
    },
    { quienes: grupo('direcciones', false), dice: 'compara las direcciones, y cada una lleva a una caja' },
  ]
    .filter(({ quienes }) => quienes.length > 0)
    .map(({ quienes, dice }) => `En ${enumerar(quienes)}, \`==\` ${dice}.`);
  return [valen, ...frases].join(' ');
}

function narrarCambio({ puesto, antes, ahora, listas }: Cambia): string {
  const cambian = listas.filter((una) => una.antes !== una.ahora);
  const memoria =
    cambian.length === 0
      ? 'Ninguna pide más memoria ni menos.'
      : `${enumerar(cambian.map((una) => `${una.en} pasa de pedir ${contar(una.antes, 'byte', 'bytes')} a pedir ${escribirNumero(una.ahora)}`))}.`;
  return `Se crean otra vez las listas con ${escribirDato(ahora)} en ${elemento(puesto)}, donde había ${escribirDato(antes)}. ${memoria}`;
}

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'suma':
      return { texto: narrarSuma(suceso), piezas: suceso.lecturas.map(({ id }) => id) };
    case 'compara':
      return suceso.repetida
        ? { texto: narrarComparacion(suceso) }
        : {
            texto: narrarComparacion(suceso),
            piezas: suceso.igualdades.map(({ id }) => `${id}/cuentas`),
          };
    case 'cambia':
      return { texto: narrarCambio(suceso) };
    case 'no-cabe':
      return {
        texto:
          suceso.numero === null
            ? `Un ${suceso.en} no puede tener un puesto sin número.`
            : `El ${escribirNumero(suceso.numero)} no cabe en un ${suceso.en}.`,
      };
    case 'no-existe':
      return {
        texto: `No hay ningún puesto ${escribirNumero(suceso.puesto)}: la lista va del 0 al ${escribirNumero(suceso.cuantos - 1)}.`,
      };
    case 'igual':
      return { texto: `En ${elemento(suceso.puesto)} ya había ${escribirDato(suceso.numero)}.` };
    case 'acabado':
      return { texto: 'Todos los números están sumados.' };
  }
}
