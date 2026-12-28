/** Lo que se lee al contestar. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Problema, Suceso } from './estado.ts';
import { FUERA, LINEAS, OFICIOS } from './oficios.ts';
import type { IdOficio } from './oficios.ts';

/** En un identificador no caben los guiones bajos. */
export const idDeOficio = (oficio: string): IdPieza => `oficio-${oficio.replaceAll('_', '-')}`;

export const esOficio = (texto: string): texto is IdOficio => Object.hasOwn(OFICIOS, texto);

export const NO_ESTA = 'Este no está en el atlas.';
export const HAZ_LA_FICHA = 'Haz tú su ficha, con un programa corto en el que salga.';

export const loQueHace = (oficio: IdOficio): string => `${OFICIOS[oficio].hace}.`;
/** Si ha salido el de la línea que se ha dado, cómo se lee ella. Si no, cómo se lee la de ejemplo. */
export const comoSeLee = (oficio: IdOficio, problema: Problema | null = null): string =>
  problema !== null && LINEAS[problema].es === oficio
    ? `La línea se lee «${LINEAS[problema].seLee}».`
    : `Por ejemplo, \`${OFICIOS[oficio].codigo}\` se lee «${OFICIOS[oficio].seLee}».`;

export function narrar(suceso: Suceso): Narracion {
  if (suceso.tipo === 'no-procede') return { texto: suceso.motivo };
  const { pregunta, dice, fuera, quedan, sale, problema, acierta } = suceso;
  const queda =
    sale === FUERA
      ? `${NO_ESTA} ${HAZ_LA_FICHA}`
      : sale !== null && esOficio(sale)
        ? `Queda uno. ${loQueHace(sale)} ${comoSeLee(sale, problema)}`
        : `Quedan ${quedan}.`;
  return {
    texto: `${pregunta} ${dice}. ${queda}${acierta === false ? ' En la línea de arriba no hace eso, así que alguna respuesta no era.' : ''}`,
    categoria: 'norma',
    piezas: [
      'clave',
      ...fuera.map(idDeOficio),
      ...(sale === null || sale === FUERA ? [] : [idDeOficio(sale)]),
    ],
  };
}
