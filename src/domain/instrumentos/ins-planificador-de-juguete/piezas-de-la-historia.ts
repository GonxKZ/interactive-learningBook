/** Lo que se lee al señalar en la línea de tiempo una tarea o uno de sus ratos. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { finalDe, quitesDe, ratosDe, type Rato } from './historia.ts';
import type { Estado, Tramo } from './planificador.ts';

export const idDeTarea = (tarea: number): string => `tarea-${tarea + 1}`;
export const idDeHistoria = (tarea: number): string => `${idDeTarea(tarea)}/historia`;
export const idDeRato = ({ tarea, desde }: Pick<Tramo, 'tarea' | 'desde'>): string =>
  `${idDeTarea(tarea)}/rato-${desde}`;

const nombre = ({ tareas }: Estado, tarea: number): string => `«${tareas[tarea]?.nombre ?? ''}»`;

export function historia(estado: Estado, tarea: number): PiezaViva | null {
  const viva = estado.tareas[tarea];
  if (viva === undefined) return null;
  const { ritmo, corrido, peorEspera } = viva;
  const pide =
    ritmo === null
      ? 'Siempre tiene algo que calcular, así que nunca suelta el procesador por su cuenta.'
      : `Cada ${ritmo.periodo} ms le toca trabajar ${ritmo.trabajo}.`;
  const espera =
    peorEspera === 0 ? '' : ` Una vez pasaron ${peorEspera} ms desde que le tocaba hasta que empezó.`;
  return {
    id: idDeHistoria(tarea),
    padre: idDeTarea(tarea),
    nombre: `Los ratos de ${nombre(estado, tarea)}`,
    valor: `${corrido} ms de procesador`,
    explicacion: `${pide}${espera}`,
    partes: ratosDe(estado, tarea).map(idDeRato),
    relaciones: [],
  };
}

function comoEmpieza({ espero, tocaba }: Rato): string {
  if (espero === null) return 'Sigue por donde iba.';
  return espero === 0
    ? 'Empieza en cuanto le toca.'
    : `Le tocaba en el ${tocaba} y empieza ${espero} ms tarde.`;
}

function comoAcaba(estado: Estado, rato: Rato): string {
  const final = finalDe(estado, rato);
  if (final === null) return 'Todavía lo tiene.';
  switch (final.tipo) {
    case 'acaba':
      return 'Lo suelta porque ha acabado.';
    case 'apartada':
      return 'La apartan a la mitad.';
    case 'turno':
      return `Se le acaba el turno y sigue ${nombre(estado, final.quien)}, que es igual de urgente.`;
    case 'se-lo-quitan':
      return `Se lo quita ${nombre(estado, final.quien)}, que es más urgente.`;
  }
}

export function rato(estado: Estado, tarea: number, desde: number): PiezaViva | null {
  const suyo = ratosDe(estado, tarea).find((uno) => uno.desde === desde);
  if (suyo === undefined) return null;
  return {
    id: idDeRato(suyo),
    padre: idDeHistoria(tarea),
    nombre: `Rato de ${nombre(estado, tarea)}, del ${desde} al ${suyo.hasta}`,
    valor: `${suyo.hasta - desde} ms de procesador`,
    explicacion: `${comoEmpieza(suyo)} ${comoAcaba(estado, suyo)}`,
    partes: [],
    relaciones: quitesDe(estado, suyo).map(({ tramo, ms }) => ({
      tipo: 'espera',
      hacia: idDeRato(tramo),
      explicacion: `Le hizo esperar ${ms} ms.`,
    })),
  };
}
