/** Lo que se puede señalar: el cuadro de guardias, cada transacción y la foto de la que lee. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Estado, Medico } from './motor.ts';
import { COMO, deGuardia, MEDICOS, otro, pasoDe, QUE_LE_TOCA } from './motor.ts';

function comoVa(estado: Estado, quien: Medico): string {
  const { acaba, escribe } = estado.transacciones[quien];
  if (acaba !== null) return acaba.como === 'aborta' ? 'abortada' : 'confirmada';
  const paso = pasoDe(estado, quien);
  return `${paso === null ? '' : QUE_LE_TOCA[paso](quien)}${escribe ? ', con un cambio sin confirmar' : ''}`;
}

function examinarTransaccion(estado: Estado, quien: Medico): PiezaViva {
  const { acaba, foto } = estado.transacciones[quien];
  const ajeno = COMO[otro(quien)];
  return {
    id: quien,
    padre: null,
    nombre: `La transacción de ${COMO[quien]}`,
    valor: comoVa(estado, quien),
    explicacion:
      acaba?.como === 'aborta'
        ? 'Tiene que empezar otra vez, con una foto nueva.'
        : 'Mira las dos filas y, si están los dos de guardia, escribe que libra. Si estuviera sola, lo haría bien.',
    partes: foto === null ? [] : [`${quien}/foto`],
    relaciones: estado.noVieron.includes(quien)
      ? [
          {
            tipo: 'precede',
            hacia: otro(quien),
            explicacion: `${COMO[quien]} ha leído la fila de ${ajeno} sin ver lo que ${ajeno} escribía. En serie, tendría que haber ido antes.`,
          },
        ]
      : [],
  };
}

function examinarFila({ cuadro, transacciones }: Estado, quien: Medico): PiezaViva {
  const { escribe, acaba } = transacciones[quien];
  return {
    id: `cuadro/${quien}`,
    padre: 'cuadro',
    nombre: `La fila de ${COMO[quien]}`,
    valor: cuadro[quien],
    explicacion:
      escribe && acaba === null
        ? `Hay una versión nueva que solo ve la transacción de ${COMO[quien]}.`
        : 'La última versión confirmada.',
    partes: [],
    relaciones: [],
  };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'cuadro') {
    const quedan = deGuardia(estado.cuadro);
    return {
      id,
      padre: null,
      nombre: 'El cuadro de guardias',
      valor: quedan === 0 ? 'nadie de guardia' : `${quedan} de guardia`,
      explicacion: 'Lo que está confirmado. La regla del hospital es que quede uno por lo menos.',
      partes: MEDICOS.map((quien) => `cuadro/${quien}`),
      relaciones: [],
    };
  }
  for (const quien of MEDICOS) {
    if (id === quien) return examinarTransaccion(estado, quien);
    if (id === `cuadro/${quien}`) return examinarFila(estado, quien);
    const { foto, leidas } = estado.transacciones[quien];
    if (id === `${quien}/foto` && foto !== null) {
      return {
        id,
        padre: quien,
        nombre: `La foto de ${COMO[quien]}`,
        valor: MEDICOS.map(
          (fila) => `${COMO[fila]}, ${leidas.includes(fila) ? foto.cuadro[fila] : 'sin leer'}`,
        ).join('; '),
        explicacion: 'El cuadro como estaba cuando leyó por primera vez. Lo que se confirme después no sale.',
        partes: [],
        relaciones: [{ tipo: 'copia', hacia: 'cuadro', explicacion: 'Se hizo al empezar, y ya no cambia.' }],
      };
    }
  }
  return null;
}
