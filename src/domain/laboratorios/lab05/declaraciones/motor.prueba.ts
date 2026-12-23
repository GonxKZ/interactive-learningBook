/** Cada invariante se rompe con un estado estropeado a mano: así se sabe que vigila algo. */
import { describe, expect, it } from 'vitest';
import type { CapaElegida } from '../comun/escritura.ts';
import type { Estado } from './modelo.ts';
import { motorDeDeclaraciones as motor } from './motor.ts';

const rotos = (estado: Estado): readonly string[] =>
  motor.invariantes.filter(({ seCumple }) => !seCumple(estado)).map(({ nombre }) => nombre);

const EN_ORDEN = 'el analizador lee los símbolos en orden y no vuelve atrás';
const HACIA_FUERA = 'del nombre hacia fuera no se salta ninguna capa';
const RECETAS = 'las recetas populares leen lo mismo que el compilador';
const ESCRITO = 'lo que se escribe, leído otra vez, tiene las mismas capas que se han dicho';
const UNA_VEZ = 'cada pieza y cada objeto se prueban una vez como mucho';

describe('los invariantes de la mesa', () => {
  const texto = 'int *a[3];';
  it.each([-1, 0.5, 1000])('el analizador no puede haber dado %d pasos', (pasos) => {
    expect(rotos({ actividad: 'analizar', lenguaje: 'cpp', texto, pasos })).toContain(EN_ORDEN);
  });

  it('en cualquier momento del análisis se cumplen todos', () => {
    let estado = motor.iniciar({ actividad: 'analizar', lenguaje: 'cpp', texto });
    expect(rotos(estado)).toEqual([]);
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
      ({ estado } = motor.reducir(estado, accion));
      expect(rotos(estado)).toEqual([]);
    }
  });

  it('un estado de otra actividad no rompe los de esta', () => {
    expect(rotos({ actividad: 'quitar', lenguaje: 'cpp', texto, probadas: [] })).toEqual([]);
    expect(rotos({ actividad: 'asignar', lenguaje: 'cpp', texto, probados: [] })).toEqual([]);
  });

  it('no se leen más capas de las que hay', () => {
    expect(
      rotos({ actividad: 'leer', lenguaje: 'cpp', texto: '', recetas: false, leidas: ['nombre'] }),
    ).toEqual([HACIA_FUERA]);
  });

  it('las capas se leen del nombre hacia fuera, sin repetir y sin inventar', () => {
    let estado = motor.iniciar({ actividad: 'leer', lenguaje: 'cpp', texto, recetas: false });
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
      ({ estado } = motor.reducir(estado, accion));
    }
    if (estado.actividad !== 'leer') throw new Error('La actividad no cambia');
    const { leidas } = estado;
    expect(leidas).toHaveLength(3);
    expect(rotos({ ...estado, leidas: [] })).toEqual([]);
    expect(rotos({ ...estado, leidas: [...leidas].reverse() })).toEqual([HACIA_FUERA]);
    expect(rotos({ ...estado, leidas: [...leidas, 'base'] })).toEqual([HACIA_FUERA]);
    expect(rotos({ ...estado, leidas: leidas.slice(1) })).toEqual([HACIA_FUERA]);
    const sinNombre = { actividad: 'leer', lenguaje: 'cpp', texto: '3;', recetas: true } as const;
    expect(rotos({ ...sinNombre, leidas: [] })).toEqual([]);
    expect(rotos({ ...sinNombre, leidas: ['base'] })).toEqual([HACIA_FUERA]);
  });

  it('las recetas se rompen en el paso en el que se equivocan, y solo si están puestas', () => {
    const enCadaPaso = (recetas: boolean, suyo: string): (readonly string[])[] => {
      let estado = motor.iniciar({ actividad: 'leer', lenguaje: 'cpp', texto: suyo, recetas });
      const vistos = [rotos(estado)];
      for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
        ({ estado } = motor.reducir(estado, accion));
        vistos.push(rotos(estado));
      }
      return vistos;
    };
    // Al leer la primera capa ya fallan las dos: una va hacia la izquierda y la otra salta a `int`.
    expect(enCadaPaso(true, 'int a[2][3];')).toEqual([[], [RECETAS], [RECETAS], [RECETAS]]);
    expect(enCadaPaso(false, 'int a[2][3];')).toEqual([[], [], [], []]);
    expect(enCadaPaso(true, 'int *a[3];')).toEqual([[], [], [], []]);
    const [recetas] = motor.invariantes.filter(({ nombre }) => nombre === RECETAS);
    const leyendo = { actividad: 'leer', lenguaje: 'cpp', texto, leidas: [] } as const;
    expect(recetas?.exigible?.({ ...leyendo, recetas: true })).toBe(false);
    expect(recetas?.exigible?.({ ...leyendo, recetas: false })).toBe(true);
  });

  it('lo escrito tiene que tener las capas elegidas', () => {
    const puntero: CapaElegida = { clase: 'puntero', cv: [] };
    const array: CapaElegida = { clase: 'array', limite: 2 };
    const referencia: CapaElegida = { clase: 'referencia', valor: 'lvalue' };
    const escribiendo = { actividad: 'escribir', nombre: 'a', pedido: null, base: null } as const;
    expect(rotos({ ...escribiendo, capas: [puntero, array] })).toEqual([]);
    expect(rotos({ ...escribiendo, capas: [array, puntero], base: 'char' })).toEqual([]);
    expect(rotos({ ...escribiendo, nombre: 'a b', capas: [puntero] })).toEqual([ESCRITO]);
    expect(rotos({ ...escribiendo, nombre: '*a', capas: [referencia] })).toEqual([ESCRITO]);
  });

  it('nada se prueba dos veces, ni lo que no existe', () => {
    const quitando = { actividad: 'quitar', lenguaje: 'cpp', texto: 'const int *const a = 0;' } as const;
    expect(rotos({ ...quitando, probadas: ['pieza-1', 'pieza-2'] })).toEqual([]);
    expect(rotos({ ...quitando, probadas: ['pieza-1', 'pieza-1'] })).toEqual([UNA_VEZ]);
    expect(rotos({ ...quitando, probadas: ['pieza-1', 'pieza-99'] })).toEqual([UNA_VEZ]);
    const asignando = { actividad: 'asignar', lenguaje: 'cpp', texto: 'int *a;' } as const;
    expect(rotos({ ...asignando, probados: [0, 1] })).toEqual([]);
    expect(rotos({ ...asignando, probados: [1, 1] })).toEqual([UNA_VEZ]);
    expect(rotos({ ...asignando, probados: [0, -1] })).toEqual([UNA_VEZ]);
    expect(rotos({ ...asignando, probados: [0, 1.5] })).toEqual([UNA_VEZ]);
  });
});
