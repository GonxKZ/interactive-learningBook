/** Lo que el lector puede señalar: las tres ciudades y el disco de Madrid, que es donde está lo que falta por saber. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { esFinal, LUGARES } from './motor.ts';
import type { Estado, Lugar, Situacion } from './motor.ts';
import { NOMBRES } from './relato.ts';

/** El disco es una parte de Madrid. */
export const piezas = (): readonly IdPieza[] => LUGARES;

/** Las otras dos no saben qué se decide. Madrid sí, porque lo decide ella. */
const comoEsta = (lugar: Lugar, situacion: Situacion): string =>
  situacion === 'preparada' && lugar !== 'madrid' ? 'en duda' : situacion;

const QUE_PASA: Readonly<Record<Situacion, string>> = {
  trabajando: 'Tiene cogidos los cerrojos y todavía puede echarse atrás.',
  preparada: 'Ha dicho que puede. Tiene los cerrojos cogidos hasta que se decida.',
  confirmada: 'Ya lo sabe, y ha soltado los cerrojos.',
  abortada: 'No se ha hecho nada, y ha soltado los cerrojos.',
};

/** Desde cuándo está como está. */
const desde = ({ maquinas }: Estado, lugar: Lugar): number =>
  maquinas[lugar].tramos.findLast(({ como }) => como === maquinas[lugar].situacion)?.desde ?? 0;

function ciudad(estado: Estado, lugar: Lugar): PiezaViva {
  const { situacion } = estado.maquinas[lugar];
  const apagada = lugar === 'madrid' && !estado.encendida;
  const enDuda = situacion === 'preparada' && lugar !== 'madrid';
  return {
    id: lugar,
    padre: null,
    nombre: NOMBRES[lugar],
    valor: apagada ? 'apagada' : comoEsta(lugar, situacion),
    explicacion: apagada
      ? 'Lo que tenía en la memoria se ha perdido. Le queda lo que haya en su disco.'
      : `${QUE_PASA[situacion]}${lugar === 'madrid' && !esFinal(situacion) ? ' Además coordina: recibe los votos y decide.' : ''}`,
    ...(enDuda
      ? {
          cifras: [
            {
              nombre: 'En duda desde el milisegundo',
              valor: String(desde(estado, lugar)),
              categoria: 'implementacion' as const,
            },
          ],
        }
      : {}),
    partes: lugar === 'madrid' ? ['disco'] : [],
    relaciones: enDuda
      ? [{ tipo: 'espera', hacia: 'madrid', explicacion: 'Espera a que Madrid le diga qué se decide.' }]
      : [],
  };
}

function disco({ maquinas, enSuDisco, encendida }: Estado): PiezaViva {
  const { siGuardado } = maquinas.madrid;
  return {
    id: 'disco',
    padre: 'madrid',
    nombre: 'El disco de Madrid',
    valor:
      enSuDisco === null
        ? siGuardado
          ? 'su sí'
          : 'nada'
        : enSuDisco === 'confirmada'
          ? 'confirmar'
          : 'abortar',
    explicacion:
      enSuDisco === null
        ? `No hay ninguna decisión. ${encendida ? 'Si se apaga ahora, al' : 'Al'} volver tendrá que abortar.`
        : `La decisión está a salvo. ${encendida ? 'Aunque se apague, al' : 'Al'} volver la encontrará aquí.`,
    partes: [],
    relaciones: [],
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'disco') return disco(estado);
  const lugar = LUGARES.find((uno) => uno === id);
  return lugar === undefined ? null : ciudad(estado, lugar);
}
