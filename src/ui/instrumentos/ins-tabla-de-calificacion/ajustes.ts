/** Los dos tipos de la conversión y el lenguaje con el que se compila. */
import { TIPOS } from '#dominio/instrumentos/ins-tabla-de-calificacion/estado.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-tabla-de-calificacion/estado.ts';
import { escribir } from '#dominio/instrumentos/ins-tabla-de-calificacion/reglas.ts';
import { LENGUAJE } from '#dominio/instrumentos/ins-tabla-de-calificacion/textos.ts';
import type { Ajuste } from '../../laboratorio/vista.ts';

const opciones = TIPOS.map((valor) => ({ valor, rotulo: `\`${escribir(valor)}\`` }));

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'elegir',
    id: 'de',
    rotulo: 'Se tiene un',
    opciones,
    leer: ({ de }) => de,
    poner: (configuracion, valor) => ({
      ...configuracion,
      de: TIPOS.find((uno) => uno === valor) ?? configuracion.de,
    }),
  },
  {
    clase: 'elegir',
    id: 'a',
    rotulo: 'Se quiere un',
    opciones,
    leer: ({ a }) => a,
    poner: (configuracion, valor) => ({
      ...configuracion,
      a: TIPOS.find((uno) => uno === valor) ?? configuracion.a,
    }),
  },
  {
    clase: 'elegir',
    id: 'lenguaje',
    rotulo: 'Se compila como',
    opciones: [
      { valor: 'cpp', rotulo: LENGUAJE.cpp },
      { valor: 'c', rotulo: LENGUAJE.c },
    ],
    leer: ({ lenguaje }) => lenguaje,
    poner: (configuracion, valor) => ({ ...configuracion, lenguaje: valor === 'c' ? 'c' : 'cpp' }),
  },
];
