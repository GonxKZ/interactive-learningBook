/** Las tres cosas que se pueden cambiar: la maleta, el parámetro que la recibe y cómo se entrega. */
import {
  ARGUMENTOS,
  ENTREGAS,
  PARAMETROS,
} from '#dominio/instrumentos/ins-colapsador-de-referencias/estado.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-colapsador-de-referencias/estado.ts';
import { LO_QUE_SE_PASA } from '#dominio/instrumentos/ins-colapsador-de-referencias/reglas.ts';
import { LO_QUE_SE_ENTREGA } from '#dominio/instrumentos/ins-colapsador-de-referencias/textos.ts';
import type { Ajuste } from '../../laboratorio/vista.ts';

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'elegir',
    id: 'argumento',
    rotulo: 'Se pasa',
    ayuda: '`fija` es una variable constante.',
    opciones: ARGUMENTOS.map((valor) => ({ valor, rotulo: `\`${LO_QUE_SE_PASA[valor].codigo}\`` })),
    leer: ({ argumento }) => argumento,
    poner: (configuracion, valor) => ({
      ...configuracion,
      argumento: ARGUMENTOS.find((uno) => uno === valor) ?? configuracion.argumento,
    }),
  },
  {
    clase: 'elegir',
    id: 'parametro',
    rotulo: 'El parámetro es',
    opciones: PARAMETROS.map((valor) => ({ valor, rotulo: `\`${valor}\`` })),
    leer: ({ parametro }) => parametro,
    poner: (configuracion, valor) => ({
      ...configuracion,
      parametro: PARAMETROS.find((uno) => uno === valor) ?? configuracion.parametro,
    }),
  },
  {
    clase: 'elegir',
    id: 'entrega',
    rotulo: 'Se entrega',
    opciones: ENTREGAS.map((valor) => ({ valor, rotulo: `\`${LO_QUE_SE_ENTREGA[valor]}\`` })),
    leer: ({ entrega }) => entrega ?? 'nombre',
    poner: (configuracion, valor) => ({
      ...configuracion,
      entrega: ENTREGAS.find((uno) => uno === valor) ?? configuracion.entrega,
    }),
  },
];
