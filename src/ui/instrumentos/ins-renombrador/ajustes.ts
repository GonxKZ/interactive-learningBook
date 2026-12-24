/** Lo que se puede cambiar en la escena de «¿Cuántos registros bastan?». */
import type { Configuracion } from '#dominio/instrumentos/ins-renombrador/motor.ts';
import {
  desdeCero,
  encadenado,
  productos,
  VALORES_DE_LOS_BUCLES,
  VALORES_DE_LOS_PRODUCTOS,
} from '#dominio/instrumentos/ins-renombrador/programas.ts';
import type { Operacion } from '#dominio/instrumentos/ins-renombrador/programas.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

/** Los tres programas del capítulo. Se distinguen por lo primero que hacen. */
const PROGRAMAS: readonly (Pick<Configuracion, 'programa' | 'valores'> & {
  readonly valor: Operacion;
  readonly rotulo: string;
})[] = [
  { valor: 'pone', rotulo: 'Con mov delante', programa: desdeCero(8), valores: VALORES_DE_LOS_BUCLES },
  { valor: 'multiplica', rotulo: 'Encadenado', programa: encadenado(8), valores: VALORES_DE_LOS_BUCLES },
  { valor: 'carga', rotulo: 'Cuatro productos', programa: productos(4), valores: VALORES_DE_LOS_PRODUCTOS },
];

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'numero',
    id: 'fisicos',
    rotulo: 'Registros físicos',
    ayuda: 'Cuántos hay en total, contando los que ya tienen nombre.',
    minimo: 3,
    maximo: 18,
    leer: ({ fisicos }) => fisicos,
    poner: (configuracion, fisicos) => ({ ...configuracion, fisicos }),
    disponible: ({ renombra }) => renombra,
  },
  {
    clase: 'elegir',
    id: 'programa',
    rotulo: 'El programa',
    opciones: PROGRAMAS.map(({ valor, rotulo }) => ({ valor, rotulo })),
    leer: ({ programa }) => programa[0]?.operacion ?? 'pone',
    poner: (configuracion, elegido) => {
      const { programa, valores } = PROGRAMAS.find(({ valor }) => valor === elegido) ?? configuracion;
      return { ...configuracion, programa, valores };
    },
  },
  {
    clase: 'activar',
    id: 'renombra',
    rotulo: 'Con renombrado',
    ayuda: 'Sin él, cada nombre tiene un solo registro, siempre el mismo.',
    leer: ({ renombra }) => renombra,
    poner: (configuracion, renombra) => ({ ...configuracion, renombra }),
  },
];
