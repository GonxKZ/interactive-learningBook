/** Lo que se lee al contar cada tipo. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Suceso } from './estado.ts';
import type { Tipo } from './tipos.ts';

export const idDeCuenta = (lugar: number): IdPieza => `cuentas/${lugar + 1}`;

export const POR_QUE: Readonly<Record<Tipo['clase'], string>> = {
  suelto: 'Son los que se pueden escribir, uno a uno.',
  producto: 'Hay que elegir uno de cada parte, así que se multiplica.',
  suma: 'Hay uno de cualquiera de las alternativas, así que se suma.',
  opcional: 'Son los de dentro y uno más, el de no tener nada.',
  funcion: 'Hay que elegir qué da con cada entrada, así que se multiplica una vez por entrada.',
};

export function narrar(suceso: Suceso): Narracion {
  if (suceso.tipo === 'acabado') return { texto: 'Ya está todo contado.' };
  const { clase, escrito, cuenta, total, lugar } = suceso;
  const igual = cuenta === total ? `Son ${total}.` : `${cuenta} son ${total}.`;
  return {
    texto: `\`${escrito}\`. ${POR_QUE[clase]} ${igual}`,
    piezas: ['figura', 'cuentas', idDeCuenta(lugar)],
  };
}
