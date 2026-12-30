/** Historias que hacen lo que las escenas no llegan a hacer con las cinco maneras. */
import type { Ensayo } from '../../comun/_pruebas/guion.ts';
import { L1D_ZEN4 } from '../../comun/geometria.ts';
import { rango } from '../../comun/numeros.ts';
import type { Estrategia, Operacion } from '../modelo.ts';
import type { Configuracion } from '../tipos.ts';

const con = (estrategia: Estrategia, programa: readonly Operacion[], n = 8): Configuracion => ({
  estrategia,
  inicial: rango(1, n + 1),
  programa,
  geometria: L1D_ZEN4,
});
const preguntar = (desde: number, hasta = desde): Operacion => ({
  tipo: 'preguntar',
  desde,
  hasta,
  cuanto: 0,
});
const anadir = (cuanto: number, desde: number, hasta = desde): Operacion => ({
  tipo: 'anadir',
  desde,
  hasta,
  cuanto,
});

export const ensayos: readonly Ensayo<Configuracion>[] = [
  {
    nombre: 'el array',
    configuracion: con('array', [preguntar(3), preguntar(7, 12), anadir(-2, 4), anadir(3, 5, 10)], 16),
  },
  {
    nombre: 'la tabla de sumas',
    configuracion: con(
      'prefijos',
      [
        preguntar(1, 5),
        preguntar(2, 5),
        preguntar(5),
        anadir(3, 16),
        anadir(3, 15),
        anadir(5, 15, 16),
        anadir(-1, 4, 9),
      ],
      16,
    ),
  },
  {
    nombre: 'el árbol de Fenwick',
    configuracion: con('fenwick', [
      preguntar(2, 7),
      preguntar(6),
      preguntar(8),
      preguntar(8),
      anadir(2, 8),
      anadir(-3, 2, 4),
    ]),
  },
  {
    nombre: 'el árbol de segmentos',
    configuracion: con('segmentos', [
      preguntar(1, 8),
      preguntar(3, 6),
      preguntar(4),
      preguntar(2, 8),
      preguntar(1, 7),
      anadir(2, 8),
      anadir(-3, 2, 4),
    ]),
  },
  {
    nombre: 'las notas que se juntan, se anulan y se reparten',
    configuracion: con('notas', [
      preguntar(1, 8),
      anadir(5, 1, 8),
      anadir(2, 1, 8),
      preguntar(3, 6),
      anadir(-7, 1, 4),
      anadir(1, 2, 7),
      preguntar(1),
      anadir(-1, 5, 8),
    ]),
  },
  {
    nombre: 'lo que no se puede hacer',
    configuracion: con('fenwick', [
      preguntar(0, 3),
      preguntar(5, 9),
      preguntar(6, 2),
      preguntar(1.5),
      anadir(0, 3),
      anadir(1001, 3),
      anadir(0.5, 3),
      anadir(1000, 3),
    ]),
  },
];
