/** Historias que hacen lo que las escenas no llegan a hacer: todas las operaciones en las tres estructuras. */
import type { Ensayo } from '../../comun/_pruebas/guion.ts';
import { L1D_ZEN4 } from '../../comun/geometria.ts';
import { rango } from '../../comun/numeros.ts';
import type { Handle, Operacion } from '../modelo.ts';
import type { Configuracion } from '../tipos.ts';

const VACIO: Configuracion = {
  estructura: 'disperso',
  universo: 16,
  sinLimpiar: false,
  semilla: 1,
  handles: false,
  generacion: 0,
  casillas: 16,
  inicial: [],
  programa: [],
  geometria: L1D_ZEN4,
};

const meter = (...valores: readonly number[]): readonly Operacion[] =>
  valores.map((valor) => ({ tipo: 'meter', valor }));
const quitar = (...valores: readonly number[]): readonly Operacion[] =>
  valores.map((valor) => ({ tipo: 'quitar', valor }));
const contiene = (...valores: readonly number[]): readonly Operacion[] =>
  valores.map((valor) => ({ tipo: 'contiene', valor }));
const RECORRER: Operacion = { tipo: 'recorrer' };
const VACIAR: Operacion = { tipo: 'vaciar' };
const handle = (ranura: number, generacion: number): Handle => ({ ranura, generacion });

export const ensayos: readonly Ensayo<Configuracion>[] = [
  {
    nombre: 'todas las operaciones en el conjunto disperso',
    configuracion: {
      ...VACIO,
      inicial: [...meter(5, 1), { tipo: 'crear', ranura: 3 }],
      programa: [
        ...meter(5, 7),
        ...quitar(7, 9),
        ...contiene(1, 9),
        RECORRER,
        VACIAR,
        RECORRER,
        ...meter(2),
        VACIAR,
      ],
    },
  },
  {
    nombre: 'todas las operaciones en el mapa de bits',
    configuracion: {
      ...VACIO,
      estructura: 'bits',
      universo: 64,
      inicial: meter(3, 40),
      programa: [...meter(3, 5), ...quitar(5, 6), ...contiene(40, 41), RECORRER, VACIAR, RECORRER],
    },
  },
  {
    // Con dieciséis casillas, el 0, el 21 y el 34 caen seguidos y el último da la vuelta.
    nombre: 'todas las operaciones en la tabla hash',
    configuracion: {
      ...VACIO,
      estructura: 'hash',
      universo: 64,
      inicial: meter(...rango(0, 11)),
      programa: [
        ...meter(4, 20, 21, 22, 23, 24, 23),
        ...contiene(20, 60),
        ...quitar(4, 9, 0, 50),
        RECORRER,
        ...contiene(22, 24),
        VACIAR,
        RECORRER,
      ],
    },
  },
  {
    nombre: 'un recorrido con doce elementos y otro con trece',
    configuracion: {
      ...VACIO,
      universo: 1024,
      inicial: meter(...rango(0, 12).map((orden) => orden * 80 + 3)),
      programa: [RECORRER, ...meter(1023), RECORRER, ...contiene(500)],
    },
  },
  {
    nombre: 'quitar los pares cuando no hay ninguno y cuando se escapan dos',
    configuracion: {
      ...VACIO,
      inicial: meter(1, 3),
      programa: [
        { tipo: 'quitar-pares', sentido: 'adelante' },
        ...meter(2, 4, 6, 8),
        { tipo: 'quitar-pares', sentido: 'adelante' },
        { tipo: 'quitar-pares', sentido: 'atras' },
        VACIAR,
        VACIAR,
        { tipo: 'quitar-pares', sentido: 'atras' },
      ],
    },
  },
  {
    nombre: 'lo que no se puede hacer con números sueltos',
    configuracion: {
      ...VACIO,
      programa: [
        ...meter(16, -1, 1.5, Number.NaN),
        { tipo: 'crear', ranura: 2 },
        { tipo: 'usar', handle: handle(2, 0) },
        { tipo: 'destruir', handle: handle(2, 0) },
      ],
    },
  },
  {
    nombre: 'lo que solo se puede hacer en el conjunto disperso',
    configuracion: {
      ...VACIO,
      estructura: 'bits',
      programa: [{ tipo: 'quitar-pares', sentido: 'atras' }],
    },
  },
  {
    nombre: 'lo que no se puede hacer con handles de tres bits',
    configuracion: {
      ...VACIO,
      handles: true,
      generacion: 3,
      programa: [
        { tipo: 'crear', ranura: 2 },
        { tipo: 'crear', ranura: 2 },
        ...meter(3),
        ...quitar(2),
        VACIAR,
        { tipo: 'quitar-pares', sentido: 'atras' },
        { tipo: 'crear', ranura: 16 },
        { tipo: 'usar', handle: handle(16, 0) },
        { tipo: 'usar', handle: handle(2, 8) },
        { tipo: 'usar', handle: handle(2, -1) },
        { tipo: 'usar', handle: handle(2, 0.5) },
        { tipo: 'usar', handle: handle(2, 0) },
        { tipo: 'usar', handle: handle(5, 0) },
        { tipo: 'destruir', handle: handle(2, 1) },
        { tipo: 'destruir', handle: handle(2, 0) },
        { tipo: 'destruir', handle: handle(2, 1) },
        RECORRER,
      ],
    },
  },
  {
    nombre: 'handles con un bit',
    configuracion: {
      ...VACIO,
      handles: true,
      generacion: 1,
      programa: [
        { tipo: 'crear', ranura: 2 },
        { tipo: 'usar', handle: handle(2, 2) },
        { tipo: 'destruir', handle: handle(2, 0) },
        { tipo: 'crear', ranura: 2 },
        { tipo: 'destruir', handle: handle(2, 1) },
      ],
    },
  },
  {
    nombre: 'handles sin generación',
    configuracion: {
      ...VACIO,
      handles: true,
      programa: [
        { tipo: 'crear', ranura: 2 },
        { tipo: 'usar', handle: handle(2, 1) },
        { tipo: 'destruir', handle: handle(2, 0) },
        { tipo: 'usar', handle: handle(2, 0) },
      ],
    },
  },
  {
    nombre: 'la misma pregunta con otra caché',
    configuracion: {
      ...VACIO,
      inicial: meter(5),
      programa: contiene(5),
      geometria: { ...L1D_ZEN4, bytes: 48 * 1024, vias: 12 },
    },
  },
];
