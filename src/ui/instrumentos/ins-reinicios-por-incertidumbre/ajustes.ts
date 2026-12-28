/** El margen que se ha puesto en la configuración, y lo que va adelantado o atrasado el reloj de quien lee. */
import { ATRASO } from '#dominio/instrumentos/ins-reinicios-por-incertidumbre/motor.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-reinicios-por-incertidumbre/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

/** Los mismos que se comparan en el capítulo. */
const MARGENES = [0, 5, 20, 100, 500];

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'elegir',
    id: 'margen',
    rotulo: 'El margen, en milisegundos',
    opciones: MARGENES.map((margen) => ({ valor: String(margen), rotulo: String(margen) })),
    leer: ({ margen }) => String(margen),
    poner: (configuracion, valor) => ({
      ...configuracion,
      margen: MARGENES.find((uno) => String(uno) === valor) ?? configuracion.margen,
    }),
  },
  {
    clase: 'numero',
    id: 'reloj',
    rotulo: 'Lo que adelanta el reloj de quien lee',
    ayuda: 'Con un número negativo, va atrasado.',
    minimo: -ATRASO,
    maximo: ATRASO,
    escribir: (reloj) => `${numeroEscrito(reloj)} ms`,
    leer: ({ reloj }) => reloj,
    poner: (configuracion, reloj) => ({ ...configuracion, reloj }),
  },
];

export const ajustables = ['medio-segundo'];
