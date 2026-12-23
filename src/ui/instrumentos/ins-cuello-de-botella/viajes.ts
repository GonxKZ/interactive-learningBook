/** La palabra que cruza: de su celda al tubo y del tubo al procesador, o al revés si se guarda. */
import type { mesaDelCuelloDeBotella } from '#dominio/instrumentos/ins-cuello-de-botella/instrumento.ts';
import type { PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';
import { memoriasDe } from './geometria.ts';

type Props = PropsDeVista<typeof mesaDelCuelloDeBotella>;

export function viajes({ sucesos, estado }: Pick<Props, 'sucesos' | 'estado'>): readonly Viaje[] {
  if (!sucesos.some(({ tipo }) => tipo === 'turno')) return [];
  return memoriasDe(estado).flatMap(({ id, tubo, viaje }): readonly Viaje[] => {
    if (viaje === null) return [];
    const que = String(viaje.valor);
    const [desde, hacia] = viaje.sentido === 'viene' ? [id, 'procesador'] : ['procesador', id];
    return [
      { desde, hacia: tubo, que, tramo: [0, 0.5] },
      { desde: tubo, hacia, que, tramo: [0.5, 1] },
    ];
  });
}
