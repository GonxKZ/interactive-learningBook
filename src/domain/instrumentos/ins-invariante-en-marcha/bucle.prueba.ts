import { describe, expect, it } from 'vitest';
import type { Configuracion, Ejecucion, IdCuerpo } from './bucle.ts';
import { CUERPOS, darVuelta, empezar, normalizar, TOPE_DE_VUELTAS } from './bucle.ts';

function hastaElFinal(configuracion: Partial<Configuracion>): Ejecucion {
  let ejecucion = empezar({
    a: 1071,
    b: 462,
    cuerpo: 'resto',
    guarda: 'b-distinto-de-cero',
    ...configuracion,
  });
  while (ejecucion.fin === null) ejecucion = darVuelta(ejecucion);
  return ejecucion;
}
const parejas = ({ inicial, vueltas }: Ejecucion): readonly (readonly [number, number])[] =>
  [inicial, ...vueltas.map(({ despues }) => despues)].map(({ a, b }) => [a, b]);

describe('Euclides con restos', () => {
  it('con 1071 y 462 pasa por las parejas del capítulo y contesta 21', () => {
    const ejecucion = hastaElFinal({});
    expect(parejas(ejecucion)).toEqual([
      [1071, 462],
      [462, 147],
      [147, 21],
      [21, 0],
    ]);
    expect(ejecucion.fin).toEqual({ tipo: 'sale', respuesta: 21, veredicto: 'buena' });
  });

  it('en cada vuelta conserva el invariante y baja la variante', () => {
    const { vueltas } = hastaElFinal({});
    expect(vueltas.map(({ invariante }) => invariante)).toEqual([true, true, true]);
    expect(vueltas.map(({ variante }) => variante)).toEqual([
      { nombre: 'b', antes: 462, despues: 147, baja: true },
      { nombre: 'b', antes: 147, despues: 21, baja: true },
      { nombre: 'b', antes: 21, despues: 0, baja: true },
    ]);
  });

  it('con el pequeño delante gasta una vuelta en cambiarlos de sitio', () => {
    expect(parejas(hastaElFinal({ a: 462, b: 1071 }))[1]).toEqual([1071, 462]);
  });

  it('con 5 y 0 contesta sin dar ninguna vuelta', () => {
    const ejecucion = hastaElFinal({ a: 5, b: 0 });
    expect(ejecucion.vueltas).toEqual([]);
    expect(ejecucion.fin).toEqual({ tipo: 'sale', respuesta: 5, veredicto: 'buena' });
  });

  it('de 0 y 0 no había prometido nada', () => {
    expect(hastaElFinal({ a: 0, b: 0 }).fin).toEqual({
      tipo: 'sale',
      respuesta: 0,
      veredicto: 'nadie-la-prometio',
    });
  });

  it('con la condición equivocada llega a dividir entre 0', () => {
    const ejecucion = hastaElFinal({ guarda: 'a-distinto-de-b' });
    expect(ejecucion.fin).toEqual({ tipo: 'divide-entre-cero' });
    expect(ejecucion.actual).toEqual({ a: 21, b: 0 });
  });

  it('cuando ya ha acabado, otra vuelta no cambia nada', () => {
    const acabada = hastaElFinal({});
    expect(darVuelta(acabada)).toBe(acabada);
  });
});

describe('las restas', () => {
  const restas = { cuerpo: 'restas', guarda: 'a-distinto-de-b' } as const;

  it('dan 21 en 11 vueltas', () => {
    const ejecucion = hastaElFinal(restas);
    expect(ejecucion.vueltas).toHaveLength(11);
    expect(ejecucion.fin).toEqual({ tipo: 'sale', respuesta: 21, veredicto: 'buena' });
  });

  it('con 5 y 0 vuelven al mismo estado en la primera vuelta', () => {
    const ejecucion = hastaElFinal({ ...restas, a: 5, b: 0 });
    expect(ejecucion.fin).toEqual({ tipo: 'se-repite', desde: 0, hasta: 1 });
    expect(ejecucion.vueltas[0]?.variante).toEqual({ nombre: 'a + b', antes: 5, despues: 5, baja: false });
  });
});

describe('los cuerpos estropeados', () => {
  it.each<[IdCuerpo, number, number]>([
    ['intercambio', 0, 2],
    ['igual', 0, 1],
  ])('%s conserva el invariante y no acaba nunca', (cuerpo, desde, hasta) => {
    const { vueltas, fin } = hastaElFinal({ cuerpo });
    expect(vueltas.every(({ invariante }) => invariante)).toBe(true);
    expect(fin).toEqual({ tipo: 'se-repite', desde, hasta });
  });

  it('sumar conserva el invariante, no repite ningún estado y tampoco acaba', () => {
    const { vueltas, fin } = hastaElFinal({ cuerpo: 'suma' });
    expect(vueltas.every(({ invariante }) => invariante)).toBe(true);
    expect(fin).toEqual({ tipo: 'tope' });
    expect(vueltas).toHaveLength(TOPE_DE_VUELTAS);
  });

  it('quedarse con el cociente acaba y contesta mal', () => {
    const ejecucion = hastaElFinal({ cuerpo: 'cociente' });
    expect(parejas(ejecucion)).toEqual([
      [1071, 462],
      [462, 2],
      [2, 231],
      [231, 0],
    ]);
    expect(ejecucion.vueltas.map(({ invariante }) => invariante)).toEqual([false, false, false]);
    expect(ejecucion.fin).toEqual({ tipo: 'sale', respuesta: 231, veredicto: 'mala' });
  });

  it('quitarle 1 a b acaba siempre y rompe el invariante en la primera vuelta', () => {
    const ejecucion = hastaElFinal({ cuerpo: 'resta-uno', b: 4 });
    expect(ejecucion.vueltas[0]?.invariante).toBe(false);
    expect(ejecucion.vueltas.every(({ variante }) => variante.baja)).toBe(true);
    expect(ejecucion.fin).toEqual({ tipo: 'sale', respuesta: 1071, veredicto: 'mala' });
  });

  it('una respuesta puede ser buena con el invariante roto por el camino', () => {
    const ejecucion = hastaElFinal({ cuerpo: 'resta-uno', a: 3, b: 6 });
    expect(ejecucion.vueltas.some(({ invariante }) => !invariante)).toBe(true);
    expect(ejecucion.fin).toEqual({ tipo: 'sale', respuesta: 3, veredicto: 'buena' });
  });

  it('cada cuerpo se explica con palabras distintas y con su código', () => {
    const todos = Object.values(CUERPOS);
    expect(new Set(todos.map(({ codigo }) => codigo)).size).toBe(todos.length);
    expect(new Set(todos.map(({ texto }) => texto)).size).toBe(todos.length);
  });
});

describe('las entradas del lector', () => {
  it('se quedan en enteros de 0 a 9999', () => {
    const base = { cuerpo: 'resto', guarda: 'b-distinto-de-cero' } as const;
    expect(normalizar({ ...base, a: -4, b: 123_456 })).toEqual({ ...base, a: 0, b: 9999 });
    expect(normalizar({ ...base, a: 7.9, b: Number.NaN })).toEqual({ ...base, a: 7, b: 0 });
  });
});
