/** Lo que se puede cambiar en la escena libre antes de empezar. */
import type { Configuracion } from '#dominio/instrumentos/ins-etiquetas-de-memoria/estado.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';
import { escribirGuion, leerGuion } from './guion.ts';

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'texto',
    id: 'guion',
    rotulo: 'Lo que ocurre',
    ayuda: 'Una orden por renglón: «pide 24», «usa A 23», «libera A» o «reutiliza A».',
    renglones: 5,
    leer: ({ guion }) => escribirGuion(guion),
    poner: (configuracion, escrito) => {
      const guion = leerGuion(escrito);
      return 'error' in guion ? guion : { ...configuracion, guion };
    },
  },
  {
    clase: 'elegir',
    id: 'regla',
    rotulo: 'Qué etiqueta sale',
    opciones: [
      { valor: 'distinta', rotulo: 'Ni la que había ni la de los lados' },
      { valor: 'cualquiera', rotulo: 'Una cualquiera' },
    ],
    leer: ({ regla }) => regla,
    poner: (configuracion, valor) => ({
      ...configuracion,
      regla: valor === 'cualquiera' ? 'cualquiera' : 'distinta',
    }),
  },
  {
    clase: 'numero',
    id: 'semilla',
    rotulo: 'Otra tirada',
    ayuda: 'Con cada número salen otras etiquetas, y con el mismo, siempre las mismas.',
    minimo: 1,
    maximo: 20,
    leer: ({ semilla }) => semilla,
    poner: (configuracion, semilla) => ({ ...configuracion, semilla }),
  },
];
