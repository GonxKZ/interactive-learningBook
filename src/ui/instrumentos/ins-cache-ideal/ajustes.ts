/** Lo que se puede cambiar en la escena libre antes de empezar. */
import type { Configuracion } from '#dominio/instrumentos/ins-cache-ideal/estado.ts';
import { CABIDAS, LADO, TESELAS } from '#dominio/instrumentos/ins-cache-ideal/producto.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'elegir',
    id: 'tesela',
    rotulo: 'Lado de la tesela',
    opciones: TESELAS.map((lado) => ({
      valor: String(lado),
      rotulo: lado === LADO ? 'Sin teselas' : `${lado} por ${lado}`,
    })),
    leer: ({ tesela }) => String(tesela),
    poner: (configuracion, valor) => ({
      ...configuracion,
      tesela: TESELAS.find((lado) => String(lado) === valor) ?? configuracion.tesela,
    }),
  },
  {
    clase: 'elegir',
    id: 'cabida',
    rotulo: 'Líneas que caben en la caché',
    opciones: CABIDAS.map((cuantas) => ({ valor: String(cuantas), rotulo: String(cuantas) })),
    leer: ({ cabida }) => String(cabida),
    poner: (configuracion, valor) => ({
      ...configuracion,
      cabida: CABIDAS.find((cuantas) => String(cuantas) === valor) ?? configuracion.cabida,
    }),
  },
];
