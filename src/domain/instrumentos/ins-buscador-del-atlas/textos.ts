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
/** La lectura de la línea que se ha dado, si es su oficio el que ha salido. */
const suLectura = (oficio: IdOficio, problema: Problema | null): string | null =>
  problema !== null && LINEAS[problema].es === oficio ? `La línea se lee «${LINEAS[problema].seLee}».` : null;

/** En el dibujo, la de ejemplo está debajo y señalada. En la frase hay que decir cuál es. */
export const comoSeLeeEnElDibujo = (oficio: IdOficio, problema: Problema | null): string =>
  suLectura(oficio, problema) ?? `La de abajo se lee «${OFICIOS[oficio].seLee}».`;
const comoSeLee = (oficio: IdOficio, problema: Problema | null): string =>
  suLectura(oficio, problema) ??
  `Por ejemplo, \`${OFICIOS[oficio].codigo}\` se lee «${OFICIOS[oficio].seLee}».`;

export function narrar(suceso: Suceso): Narracion {
  if (suceso.tipo === 'no-procede') return { texto: suceso.motivo };
  const { dice, fuera, quedan, sale, problema, acierta } = suceso;
  const queda =
    sale === FUERA
      ? `${NO_ESTA} ${HAZ_LA_FICHA}`
      : sale !== null && esOficio(sale)
        ? `Queda uno. ${loQueHace(sale)} ${comoSeLee(sale, problema)}`
        : `Quedan ${quedan}.`;
  return {
    // La pregunta está en el dibujo, y con la letra grande no cabría aquí con las respuestas que siguen.
    texto: `${dice}. ${queda}${acierta === false ? ' En la línea de arriba no hace eso, así que alguna respuesta no era.' : ''}`,
    categoria: 'norma',
    piezas: [
      'clave',
      ...fuera.map(idDeOficio),
      ...(sale === null || sale === FUERA ? [] : [idDeOficio(sale)]),
    ],
  };
}
