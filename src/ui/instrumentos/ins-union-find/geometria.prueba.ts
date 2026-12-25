import { expect, test } from 'vitest';
import { mesaDelBosque } from '#dominio/instrumentos/ins-union-find/instrumento.ts';
import type { Accion, Configuracion } from '#dominio/instrumentos/ins-union-find/motor.ts';
import { enZigzag, hilo, loRecorrido, pisosDe, saltosDe, sitioDe } from './geometria.ts';

const { motor } = mesaDelBosque;
const SUELTOS: Configuracion = { cuantos: 5, porRango: false, aplanando: true, guion: [] };

/** Lo que se ve en el último paso de una serie de acciones. */
function alFinal(configuracion: Configuracion, ...acciones: readonly Accion[]) {
  const inicio = motor.iniciar(configuracion);
  return acciones.reduce(({ estado }, accion) => ({ anterior: estado, ...motor.reducir(estado, accion) }), {
    anterior: inicio,
    ...motor.reducir(inicio, { tipo: 'buscar', quien: 0 }),
  });
}

test('cada uno cuelga en su columna, tantos pisos más abajo como enlaces le faltan', () => {
  const cadena = [1, 2, 2];
  expect(cadena.map((_, quien) => sitioDe(cadena, quien))).toEqual([
    { x: 0.5, y: 2.5 },
    { x: 1.5, y: 1.5 },
    { x: 2.5, y: 0.5 },
  ]);
});

test('con dieciséis, los impares cuelgan medio piso más abajo y no se pisan con los de al lado', () => {
  const padre = Array.from({ length: 16 }, (_, quien) => quien);
  expect(enZigzag(16)).toBe(true);
  expect(enZigzag(8)).toBe(false);
  expect(sitioDe(padre, 4).y).toBe(0.25);
  expect(sitioDe(padre, 5).y).toBe(0.75);
});

test('hay sitio para la cadena más larga, y con dieciséis, para lo que da el rango', () => {
  expect(pisosDe([0, 1, 2])).toBe(3);
  const uno = Array.from({ length: 16 }, (_, quien) => quien);
  expect(pisosDe(uno)).toBe(5);
  const cadena = uno.map((quien) => Math.min(15, quien + 1));
  expect(pisosDe(cadena)).toBe(16);
});

test('el hilo cruza de lado por la raya que separa los dos pisos', () => {
  expect(hilo({ x: 0.5, y: 2.5 }, { x: 3.5, y: 1.5 })).toBe('M0.5 2.5C0.5 2 3.5 2 3.5 1.5');
  expect(hilo({ x: 5.5, y: 1.75 }, { x: 0.5, y: 0.25 })).toBe('M5.5 1.75C5.5 1 0.5 1 0.5 0.25');
});

test('al aplanar se ve por dónde se ha subido, con los hilos en el sitio en que estaban', () => {
  const uniones = [1, 2, 3].map((otro): Accion => ({ tipo: 'unir', uno: otro - 1, otro }));
  const { estado, anterior, sucesos } = alFinal(SUELTOS, ...uniones, { tipo: 'buscar', quien: 0 });
  // Uniendo cada uno con el siguiente sale la cadena entera: 0, 1, 2 y 3.
  expect(anterior.padre).toEqual([1, 2, 3, 3, 4]);
  const { pisados, recolgados, antiguos } = loRecorrido(estado, anterior, sucesos);
  expect([...pisados]).toEqual([0, 1, 2, 3]);
  expect([...recolgados]).toEqual([0, 1]);
  expect(antiguos).toEqual([
    hilo({ x: 0.5, y: 3.5 }, { x: 1.5, y: 2.5 }),
    hilo({ x: 1.5, y: 2.5 }, { x: 2.5, y: 1.5 }),
  ]);
});

test('al unir se recuelga un jefe, y se ve el gancho de la barra que ha dejado', () => {
  const { estado, anterior, sucesos } = alFinal(SUELTOS, { tipo: 'unir', uno: 0, otro: 1 });
  const { recolgados, antiguos } = loRecorrido(estado, anterior, sucesos);
  expect([...recolgados]).toEqual([0]);
  expect(antiguos).toEqual(['M0.5 0V0.5']);
  expect(loRecorrido(estado, null, []).recolgados.size).toBe(0);
});

test('una búsqueda son saltos de uno al siguiente', () => {
  expect(saltosDe([0, 3, 5])).toEqual([
    [0, 3],
    [3, 5],
  ]);
  expect(saltosDe([4])).toEqual([]);
});
