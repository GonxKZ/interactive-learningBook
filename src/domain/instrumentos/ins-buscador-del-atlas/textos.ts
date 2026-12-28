/** Lo que se lee al contestar. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Suceso } from './estado.ts';
import { OFICIOS } from './oficios.ts';
import type { IdOficio } from './oficios.ts';

/** En un identificador no caben los guiones bajos. */
export const idDeOficio = (oficio: string): IdPieza => `oficio-${oficio.replaceAll('_', '-')}`;

export const esOficio = (texto: string): texto is IdOficio => Object.hasOwn(OFICIOS, texto);

export const loQueHace = (oficio: IdOficio): string => `${OFICIOS[oficio].hace}.`;
export const comoSeLee = (oficio: IdOficio): string => `Se lee «${OFICIOS[oficio].seLee}».`;

export function narrar(suceso: Suceso): Narracion {
  if (suceso.tipo === 'no-procede') return { texto: suceso.motivo };
  const { pregunta, dice, fuera, quedan, sale, acierta } = suceso;
  const queda =
    sale !== null && esOficio(sale)
      ? `Queda uno. ${loQueHace(sale)} ${comoSeLee(sale)}`
      : `Quedan ${quedan}.`;
  return {
    texto: `${pregunta} ${dice}. ${queda}${acierta === false ? ' En la línea de arriba no hace eso, así que alguna respuesta no era.' : ''}`,
    categoria: 'norma',
    piezas: ['clave', ...fuera.map(idDeOficio), ...(sale === null ? [] : [idDeOficio(sale)])],
  };
}
