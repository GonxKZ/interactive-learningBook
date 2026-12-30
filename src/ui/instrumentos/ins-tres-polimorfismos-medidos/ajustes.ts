/** Lo que se cambia antes de empezar: cómo están las figuras y cuántas líneas caben en la caché. */
import type { Configuracion } from '#dominio/instrumentos/ins-tres-polimorfismos-medidos/instrumento.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

const ORDENES = [
  { valor: 'desordenadas', rotulo: 'Como llegaron' },
  { valor: 'ordenadas', rotulo: 'La lista ordenada' },
  { valor: 'pedidas-en-orden', rotulo: 'Pedidas en orden' },
] as const;
const CABEN = [2, 4, 8, 16] as const;

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'elegir',
    id: 'orden',
    rotulo: 'Las figuras',
    opciones: ORDENES,
    leer: ({ orden }) => orden,
    poner: (configuracion, valor) => ({
      ...configuracion,
      orden: ORDENES.find((uno) => uno.valor === valor)?.valor ?? configuracion.orden,
    }),
  },
  {
    clase: 'elegir',
    id: 'caben',
    rotulo: 'Líneas que caben en la caché',
    opciones: CABEN.map((cuantas) => ({ valor: String(cuantas), rotulo: String(cuantas) })),
    leer: ({ caben }) => String(caben),
    poner: (configuracion, valor) => ({
      ...configuracion,
      caben: CABEN.find((cuantas) => String(cuantas) === valor) ?? configuracion.caben,
    }),
  },
];
