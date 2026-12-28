/** Lo que se cambia en la escena de las dos funciones: cuál se ejecuta, con qué número y si reutiliza el marco. */
import { N_MAXIMA } from '#dominio/instrumentos/ins-llamada-de-cola-en-espacio-constante/motor.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-llamada-de-cola-en-espacio-constante/motor.ts';
import type { IdPrograma } from '#dominio/instrumentos/ins-llamada-de-cola-en-espacio-constante/programas.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

const PROGRAMAS = [
  { valor: 'par-o-impar', rotulo: 'par? e impar?' },
  { valor: 'suma', rotulo: 'suma' },
  { valor: 'suma-y-sigue', rotulo: 'suma-y-sigue' },
] as const satisfies readonly { valor: IdPrograma; rotulo: string }[];

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'numero',
    id: 'n',
    rotulo: 'Empieza con',
    minimo: 0,
    maximo: N_MAXIMA,
    leer: ({ n }) => n,
    poner: (configuracion, n) => ({ ...configuracion, n }),
  },
  {
    clase: 'activar',
    id: 'reutiliza',
    rotulo: 'Reutilizar el marco',
    ayuda: 'Solo se puede si al volver no queda nada por hacer.',
    leer: ({ reutiliza }) => reutiliza,
    poner: (configuracion, reutiliza) => ({ ...configuracion, reutiliza }),
  },
  {
    clase: 'elegir',
    id: 'programa',
    rotulo: 'Programa',
    opciones: PROGRAMAS,
    leer: ({ programa }) => programa,
    poner: (configuracion, valor) => ({
      ...configuracion,
      programa: PROGRAMAS.find((uno) => uno.valor === valor)?.valor ?? configuracion.programa,
    }),
  },
];
