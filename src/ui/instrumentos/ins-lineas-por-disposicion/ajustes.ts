/** Lo que se puede cambiar en la escena libre antes de empezar. */
import { DISPOSICIONES, RECORRIDOS } from '#dominio/instrumentos/ins-lineas-por-disposicion/disposicion.ts';
import type { Disposicion, Recorrido } from '#dominio/instrumentos/ins-lineas-por-disposicion/disposicion.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-lineas-por-disposicion/estado.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

const MANERAS: Readonly<Record<Disposicion, string>> = {
  juntas: 'Cada partícula entera',
  calientes: 'Lo de mover, aparte',
  columnas: 'Un array por campo',
  bloques: 'Bloques de 16, campo a campo',
};

const TRABAJOS: Readonly<Record<Recorrido, string>> = {
  mover: 'Mover las 32',
  'solo-la-x': 'Leer la x de las 32',
  'una-suelta': 'Mover solo la 21',
  pintar: 'Pintar las 32',
};

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'elegir',
    id: 'disposicion',
    rotulo: 'Cómo se guardan',
    opciones: DISPOSICIONES.map((una) => ({ valor: una, rotulo: MANERAS[una] })),
    leer: ({ disposicion }) => disposicion,
    poner: (configuracion, valor) => ({
      ...configuracion,
      disposicion: DISPOSICIONES.find((una) => una === valor) ?? configuracion.disposicion,
    }),
  },
  {
    clase: 'elegir',
    id: 'recorrido',
    rotulo: 'Qué se hace con ellas',
    opciones: RECORRIDOS.map((uno) => ({ valor: uno, rotulo: TRABAJOS[uno] })),
    leer: ({ recorrido }) => recorrido,
    poner: (configuracion, valor) => ({
      ...configuracion,
      recorrido: RECORRIDOS.find((uno) => uno === valor) ?? configuracion.recorrido,
    }),
  },
];
