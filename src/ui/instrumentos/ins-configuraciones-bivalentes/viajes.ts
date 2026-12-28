/** Lo que se mueve: lo que oye cada máquina, y al empezar otra ronda, los valores, que vuelven arriba. */
import type { Estado, Suceso } from '#dominio/instrumentos/ins-configuraciones-bivalentes/estado.ts';
import { idDe, loQueHay } from '#dominio/instrumentos/ins-configuraciones-bivalentes/piezas.ts';
import { MAQUINAS } from '#dominio/instrumentos/ins-configuraciones-bivalentes/ronda.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

const escrito = (hay: ReturnType<typeof loQueHay>): string => (typeof hay === 'number' ? String(hay) : '–');

export const viajes = ({
  sucesos,
  anterior,
  estado,
}: {
  readonly sucesos: readonly Suceso[];
  readonly anterior: Estado;
  readonly estado: Estado;
}): readonly Viaje[] => {
  const otraRonda = estado.numero > anterior.numero;
  const tramo = otraRonda ? ([0.5, 1] as const) : ([0, 1] as const);
  const suben = otraRonda
    ? MAQUINAS.filter((maquina) => loQueHay(anterior, 'queda', maquina) !== 'muerta').map(
        (maquina): Viaje => ({
          desde: idDe('queda', maquina),
          hacia: idDe('dice', maquina),
          que: escrito(loQueHay(anterior, 'queda', maquina)),
          tramo: [0, 0.45],
        }),
      )
    : [];
  const oyen = sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'propone' && suceso.tipo !== 'acaba') return [];
    const [de, a] =
      suceso.tipo === 'propone' ? (['dice', 'propone'] as const) : (['propone', 'queda'] as const);
    return suceso.a.map((otra) => ({
      desde: idDe(de, otra),
      hacia: idDe(a, suceso.maquina),
      que: escrito(loQueHay(estado, de, otra)),
      tramo,
    }));
  });
  return [...suben, ...oyen];
};
