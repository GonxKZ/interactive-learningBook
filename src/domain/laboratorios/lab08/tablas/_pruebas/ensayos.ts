/** Historias que hacen lo que las escenas no llegan a hacer: todas las operaciones en las cuatro tablas. */
import type { Ensayo } from '../../comun/_pruebas/guion.ts';
import { L1D_ZEN4 } from '../../comun/geometria.ts';
import { rango } from '../../comun/numeros.ts';
import { CAPACIDAD_MAXIMA, CLAVE_MAXIMA } from '../modelo.ts';
import type { Operacion } from '../modelo.ts';
import type { Configuracion } from '../tipos.ts';

const LINEAL: Configuracion = {
  estrategia: 'lineal',
  capacidad: 16,
  carga: 75,
  semilla: 1,
  borrado: 'desplazar',
  deUnVistazo: true,
  bitsDeEtiqueta: 7,
  montonUsado: false,
  principio: 16,
  inicial: [],
  programa: [],
  geometria: L1D_ZEN4,
};
const CONTROL: Configuracion = { ...LINEAL, estrategia: 'control', borrado: 'lapidas' };

const poner = (...claves: readonly number[]): readonly Operacion[] =>
  claves.map((clave) => ({ tipo: 'poner', clave }));
const quitar = (...claves: readonly number[]): readonly Operacion[] =>
  claves.map((clave) => ({ tipo: 'quitar', clave }));
const buscar = (...claves: readonly number[]): readonly Operacion[] =>
  claves.map((clave) => ({ tipo: 'buscar', clave }));

/** Con la semilla 1, a todas les toca el grupo 1, y la 24 ya no cabe en él. */
const DIECISIETE_DEL_GRUPO_1 = [0, 2, 3, 5, 6, 7, 8, 9, 10, 12, 15, 16, 18, 21, 22, 23, 24];

export const ensayos: readonly Ensayo<Configuracion>[] = [
  {
    nombre: 'todas las operaciones con listas',
    configuracion: {
      ...LINEAL,
      estrategia: 'listas',
      capacidad: 4,
      carga: 100,
      inicial: [1, 2, 3],
      programa: [...poner(3, 4, 5), ...buscar(1, 9), ...quitar(1, 5, 9), ...poner(6)],
    },
  },
  {
    nombre: 'listas en un montón ya usado',
    configuracion: {
      ...LINEAL,
      estrategia: 'listas',
      capacidad: 4,
      carga: 400,
      montonUsado: true,
      inicial: [1, 2, 3, 4, 5, 6],
      programa: [...quitar(2, 4), ...poner(7, 8), ...buscar(8)],
    },
  },
  {
    nombre: 'sondeo lineal que cierra los huecos',
    configuracion: {
      ...LINEAL,
      inicial: rango(1, 11),
      programa: [...poner(4, 20), ...buscar(20, 40), ...quitar(...rango(1, 7), 40), ...poner(21, 22, 23)],
    },
  },
  {
    nombre: 'sondeo lineal con lápidas',
    configuracion: {
      ...LINEAL,
      borrado: 'lapidas',
      carga: 90,
      inicial: rango(1, 14),
      programa: [...quitar(...rango(1, 7)), ...buscar(13, 40), ...poner(30, 31), ...quitar(40)],
    },
  },
  {
    nombre: 'una tabla llena de lápidas que se rehace del mismo tamaño',
    configuracion: {
      ...LINEAL,
      borrado: 'lapidas',
      inicial: rango(1, 13),
      programa: [...quitar(...rango(1, 11)), ...poner(...rango(30, 36))],
    },
  },
  {
    nombre: 'sondeo lineal que borra a lo bruto',
    configuracion: {
      ...LINEAL,
      borrado: 'a-lo-bruto',
      inicial: rango(1, 11),
      programa: [...quitar(2, 5), ...buscar(...rango(1, 11))],
    },
  },
  {
    nombre: 'todas las operaciones con Robin Hood',
    configuracion: {
      ...LINEAL,
      estrategia: 'robin-hood',
      carga: 90,
      inicial: rango(1, 13),
      programa: [...poner(5, 20, 21), ...buscar(20, 3, 60), ...quitar(1, 2, 3, 60), ...poner(22, 23)],
    },
  },
  {
    nombre: 'bytes de control que crecen y se limpian',
    configuracion: {
      ...CONTROL,
      inicial: rango(1, 14),
      programa: [
        ...poner(3),
        ...quitar(...rango(1, 10), 80),
        ...poner(...rango(40, 50)),
        ...buscar(13, 41, 80),
        ...poner(...rango(50, 60)),
      ],
    },
  },
  {
    nombre: 'bytes de control mirados uno a uno y sin etiqueta',
    configuracion: {
      ...CONTROL,
      deUnVistazo: false,
      bitsDeEtiqueta: 0,
      inicial: rango(1, 9),
      programa: [...buscar(8, 60), ...quitar(8), ...poner(60)],
    },
  },
  {
    nombre: 'una clave que se repite por vaciar la casilla sin más',
    configuracion: {
      ...CONTROL,
      capacidad: 32,
      borrado: 'a-lo-bruto',
      inicial: DIECISIETE_DEL_GRUPO_1,
      programa: [...quitar(5, 6), ...buscar(24), ...poner(24), ...quitar(24), ...buscar(24), ...quitar(24)],
    },
  },
  {
    nombre: 'sondeo lineal que vacía la casilla sin más',
    configuracion: {
      ...LINEAL,
      borrado: 'a-lo-bruto',
      inicial: rango(1, 11),
      programa: [...quitar(1, 2, 3), ...buscar(...rango(4, 11)), ...quitar(60)],
    },
  },
  {
    nombre: 'Robin Hood que crece y le quita el sitio a otra',
    configuracion: {
      ...LINEAL,
      estrategia: 'robin-hood',
      capacidad: 8,
      carga: 90,
      semilla: 2,
      inicial: rango(1, 8),
      programa: poner(8),
    },
  },
  {
    nombre: 'claves que no se pueden guardar',
    configuracion: {
      ...LINEAL,
      programa: [...poner(-1, 1.5, CLAVE_MAXIMA, Number.NaN, 7), ...buscar(-3), ...quitar(0.5)],
    },
  },
  {
    nombre: 'una tabla que ya no puede crecer más',
    configuracion: {
      ...LINEAL,
      capacidad: CAPACIDAD_MAXIMA,
      carga: 25,
      inicial: rango(0, 64),
      programa: poner(3, 500),
    },
  },
];
