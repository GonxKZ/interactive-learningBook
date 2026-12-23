/** Un dato que pasa de una instrucción a otra: por un atajo, de etapa a etapa, o por el banco de registros. */
import type { Estado, Suceso } from '#dominio/instrumentos/ins-diagrama-de-ciclos/motor.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';
import { idDeEtapa } from './geometria.ts';

export function viajes({
  sucesos,
  estado: { programa, diagrama, ciclo },
}: {
  readonly sucesos: readonly Suceso[];
  readonly estado: Estado;
}): readonly Viaje[] {
  if (!sucesos.some(({ tipo }) => tipo === 'ciclo')) return [];
  return diagrama.filas.flatMap(({ tramos, usa }, lugar) =>
    usa.flatMap(({ de, registro, atajo }): readonly Viaje[] => {
      const [suya, otra, productora] = [programa[lugar], programa[de], diagrama.filas[de]];
      if (suya === undefined || otra === undefined || productora === undefined) return [];
      if (atajo !== null)
        return tramos.EX[0] === ciclo
          ? [{ desde: idDeEtapa(otra, atajo), hacia: idDeEtapa(suya, 'EX'), que: registro }]
          : [];
      return tramos.ID[1] === ciclo && productora.tramos.WB[0] === ciclo
        ? [{ desde: idDeEtapa(otra, 'WB'), hacia: idDeEtapa(suya, 'ID'), que: registro }]
        : [];
    }),
  );
}
