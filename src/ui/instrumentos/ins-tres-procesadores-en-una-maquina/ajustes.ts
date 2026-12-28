/** Lo que se cambia antes de empezar: cuántos hilos van juntos y de dónde sale la primera distancia. */
import type { Configuracion } from '#dominio/instrumentos/ins-tres-procesadores-en-una-maquina/motor.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

const ANCHOS = [4, 8, 16, 32, 64] as const;

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'elegir',
    id: 'ancho',
    rotulo: 'Hilos en cada subgrupo',
    opciones: ANCHOS.map((ancho) => ({ valor: String(ancho), rotulo: String(ancho) })),
    leer: ({ ancho }) => String(ancho),
    poner: (configuracion, valor) => ({
      ...configuracion,
      ancho: ANCHOS.find((ancho) => String(ancho) === valor) ?? configuracion.ancho,
    }),
  },
  {
    clase: 'elegir',
    id: 'bucle',
    rotulo: 'El bucle empieza',
    opciones: [
      { valor: 'fijo', rotulo: 'En 16' },
      { valor: 'pregunta', rotulo: 'En la mitad de los que haya' },
    ],
    leer: ({ pregunta }) => (pregunta ? 'pregunta' : 'fijo'),
    poner: (configuracion, valor) => ({ ...configuracion, pregunta: valor === 'pregunta' }),
  },
];
