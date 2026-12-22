/** Historias que hacen lo que las escenas no llegan a hacer: todos los arreglos de los dos árboles y del array. */
import type { Ensayo } from '../../comun/_pruebas/guion.ts';
import { L1D_ZEN4 } from '../../comun/geometria.ts';
import { rango } from '../../comun/numeros.ts';
import { CLAVES_COMO_MUCHO, CLAVE_MAXIMA } from '../modelo.ts';
import type { Operacion } from '../modelo.ts';
import type { Configuracion } from '../tipos.ts';

const ROJINEGRO: Configuracion = {
  estrategia: 'rojinegro',
  hijos: 4,
  recambios: 0,
  semilla: 1,
  principio: 16,
  inicial: [],
  programa: [],
  geometria: L1D_ZEN4,
};
const B: Configuracion = { ...ROJINEGRO, estrategia: 'b' };
const ORDENADO: Configuracion = { ...ROJINEGRO, estrategia: 'ordenado' };

const poner = (...claves: readonly number[]): readonly Operacion[] =>
  claves.map((clave) => ({ tipo: 'poner', clave }));
const quitar = (...claves: readonly number[]): readonly Operacion[] =>
  claves.map((clave) => ({ tipo: 'quitar', clave }));
const buscar = (...claves: readonly number[]): readonly Operacion[] =>
  claves.map((clave) => ({ tipo: 'buscar', clave }));
const RECORRER: Operacion = { tipo: 'recorrer', clave: 0 };

export const ensayos: readonly Ensayo<Configuracion>[] = [
  {
    nombre: 'giros dobles y repetidos al poner en el rojinegro',
    configuracion: { ...ROJINEGRO, programa: [...poner(30, 10, 20, 50, 40, 20, 5, 7), ...buscar(7, 8)] },
  },
  {
    nombre: 'todos los arreglos al quitar en el rojinegro',
    configuracion: {
      ...ROJINEGRO,
      inicial: rango(1, 21),
      programa: [...quitar(...rango(1, 9), 40), ...quitar(20, 19, 18, 17, 12, 16, 9, 10, 11, 13, 14, 15)],
    },
  },
  {
    nombre: 'el rojinegro vacío',
    configuracion: {
      ...ROJINEGRO,
      programa: [...buscar(1), ...quitar(1), RECORRER, ...poner(1), ...quitar(1)],
    },
  },
  {
    nombre: 'particiones y claves que corren en el B-tree',
    configuracion: {
      ...B,
      programa: [...poner(50, 40, 30, 20, 10, 5, 45, 47, 48, 20), ...buscar(20, 21), RECORRER],
    },
  },
  {
    nombre: 'préstamos por los dos lados y fusiones en el B-tree',
    configuracion: {
      ...B,
      inicial: rango(1, 21),
      programa: [...quitar(20, 19, 18, 17, 16, 1, 2, 3, 8, 40), ...quitar(...rango(4, 8), ...rango(9, 16))],
    },
  },
  {
    nombre: 'un B-tree de tres pisos que se queda en dos',
    configuracion: {
      ...B,
      hijos: 8,
      inicial: rango(1, 41),
      programa: quitar(20, 4, 8, 12, 16, 24, 28, 1, 2, 3, 5, 6, 7),
    },
  },
  {
    nombre: 'el B-tree vacío',
    configuracion: { ...B, programa: [...buscar(1), ...quitar(1), RECORRER, ...poner(1), ...quitar(1)] },
  },
  {
    nombre: 'todas las operaciones en el array ordenado',
    configuracion: {
      ...ORDENADO,
      inicial: [2, 4, 6, 8, 10, 12, 14],
      programa: [
        ...poner(16, 1, 9, 9),
        ...buscar(1, 7, 20),
        ...quitar(16, 1, 7),
        RECORRER,
        ...quitar(2, 4, 6, 8, 9, 10, 12, 14),
        RECORRER,
      ],
    },
  },
  {
    nombre: 'el array ordenado vacío',
    configuracion: { ...ORDENADO, programa: [...buscar(1), ...quitar(1), RECORRER, ...poner(3)] },
  },
  {
    nombre: 'claves que no se pueden guardar',
    configuracion: {
      ...ROJINEGRO,
      programa: [
        ...poner(-1, 1.5, CLAVE_MAXIMA + 1, Number.NaN, CLAVE_MAXIMA),
        ...buscar(-3),
        ...quitar(0.5),
      ],
    },
  },
  {
    nombre: 'un array que ya no admite más',
    configuracion: { ...ORDENADO, inicial: rango(0, CLAVES_COMO_MUCHO), programa: poner(3, 5000) },
  },
];
