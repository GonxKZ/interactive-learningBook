/** Lo que se cambia antes de empezar: cómo están los objetos y qué recuerda el procesador. */
import type { Configuracion } from '#dominio/instrumentos/ins-coste-de-la-llamada-virtual/instrumento.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

const ORDENES = [
  { valor: 'al-azar', rotulo: 'Mezclados' },
  { valor: 'juntas', rotulo: 'Juntos' },
  { valor: 'por-turno', rotulo: 'Por turno' },
] as const;
const APUESTAS = [
  { valor: 'la-ultima', rotulo: 'El último salto' },
  { valor: 'por-historia', rotulo: 'Las parejas' },
] as const;

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'elegir',
    id: 'orden',
    rotulo: 'Los objetos',
    opciones: ORDENES,
    leer: ({ orden }) => orden,
    poner: (configuracion, valor) => ({
      ...configuracion,
      orden: ORDENES.find((uno) => uno.valor === valor)?.valor ?? configuracion.orden,
    }),
  },
  {
    clase: 'elegir',
    id: 'apuesta',
    rotulo: 'El procesador recuerda',
    opciones: APUESTAS,
    leer: ({ apuesta }) => apuesta,
    poner: (configuracion, valor) => ({
      ...configuracion,
      apuesta: APUESTAS.find((una) => una.valor === valor)?.valor ?? configuracion.apuesta,
    }),
  },
];
