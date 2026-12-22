/**
 * Las pruebas de tornasol con las que se contrasta la mesa: los programas de sus escenas y otros tres
 * publicados. Cada una dice qué finales no pueden salir según Sewell y otros (2010).
 */
import { escenariosDeOrden } from '#dominio/laboratorios/lab02/orden/escenarios.ts';
import type { Configuracion, Instruccion, Valores } from '#dominio/laboratorios/lab02/orden/tipos.ts';

export interface PruebaPublicada {
  readonly id: string;
  /** Dónde está en Sewell y otros (2010). */
  readonly lugar: string;
  readonly configuracion: Configuracion;
  /** El final por el que se pregunta, y si se permite. */
  readonly final: Valores;
  readonly permitido: boolean;
}

function deLaEscena(id: string, cual: 'escena' | 'comparar' = 'escena'): Configuracion {
  const escena = escenariosDeOrden.find((una) => una.id === id);
  const configuracion = cual === 'escena' ? escena?.configuracion : escena?.comparar?.configuracion;
  if (configuracion === undefined) throw new Error(`No existe la configuración de «${id}»`);
  return configuracion;
}

const [X, Y] = [0, 1];
const escribir = (variable: number, valor = 1): Instruccion => ({ tipo: 'escribir', variable, valor });
const leer = (registro: string, variable: number): Instruccion => ({ tipo: 'leer', variable, registro });
const programas = (...suyos: Configuracion['programas']): Configuracion => ({
  modelo: 'tso',
  variables: ['x', 'y'],
  programas: suyos,
  alFinal: [],
  conCaches: false,
  guion: [],
});

export const PUBLICADAS: readonly PruebaPublicada[] = [
  {
    id: 'sb',
    lugar: '§1 y §3.2, ejemplo 8-3',
    configuracion: deLaEscena('los-dos-ven-cero'),
    final: [0, 0],
    permitido: true,
  },
  {
    id: 'sb-mfence',
    lugar: '§3.2, prueba amd5',
    configuracion: deLaEscena('con-una-barrera'),
    final: [0, 0],
    permitido: false,
  },
  {
    id: 'sb-xchg',
    lugar: '§3.2, ejemplo 8-9',
    configuracion: deLaEscena('sb-con-valla', 'comparar'),
    final: [0, 0],
    permitido: false,
  },
  {
    id: 'sb-un-xchg',
    lugar: '§3.2, el ejemplo 8-9 con una sola escritura protegida',
    configuracion: deLaEscena('sb-con-valla'),
    final: [0, 0],
    permitido: true,
  },
  {
    id: 'mp',
    lugar: '§3.2, ejemplo 8-1',
    configuracion: deLaEscena('avisar-con-una-bandera'),
    final: [1, 0],
    permitido: false,
  },
  {
    id: 'lb',
    lugar: '§3.2, ejemplo 8-2',
    configuracion: programas([leer('r1', X), escribir(Y)], [leer('r2', Y), escribir(X)]),
    final: [1, 1],
    permitido: false,
  },
  {
    id: 'transitiva',
    lugar: '§3.2, ejemplo 8-6',
    configuracion: programas([escribir(X)], [leer('r1', X), escribir(Y)], [leer('r2', Y), leer('r3', X)]),
    final: [1, 1, 0],
    permitido: false,
  },
  {
    id: 'iriw',
    lugar: '§2.2 y §3.2, ejemplo 8-7',
    configuracion: deLaEscena('cuatro-que-no-se-ponen-de-acuerdo'),
    final: [1, 0, 1, 0],
    permitido: false,
  },
  {
    id: 'n6',
    lugar: '§2.2',
    configuracion: deLaEscena('libre'),
    final: [1, 0, 1],
    permitido: true,
  },
  {
    id: 'n5',
    lugar: '§2.3',
    configuracion: programas([escribir(X), leer('r1', X)], [escribir(X, 2), leer('r2', X)]),
    final: [2, 1],
    permitido: false,
  },
];
