/** La distancia y los carriles. */
import { ANCHOS } from '#dominio/instrumentos/ins-vectorizador/motor.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-vectorizador/motor.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

const escribir = (distancia: number): string =>
  distancia === 0 ? 'el mismo sitio' : `${Math.abs(distancia)} ${distancia > 0 ? 'atrás' : 'adelante'}`;

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'numero',
    id: 'distancia',
    rotulo: 'De dónde lee',
    minimo: -8,
    maximo: 8,
    escribir,
    leer: ({ distancia }) => distancia,
    poner: (configuracion, distancia) => ({ ...configuracion, distancia }),
  },
  {
    clase: 'elegir',
    id: 'carriles',
    rotulo: 'Los carriles',
    opciones: ANCHOS.map((ancho) => ({ valor: String(ancho), rotulo: String(ancho) })),
    leer: ({ carriles }) => String(carriles),
    poner: (configuracion, valor) => ({
      ...configuracion,
      carriles: ANCHOS.find((ancho) => String(ancho) === valor) ?? configuracion.carriles,
    }),
  },
];
