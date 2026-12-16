import { describe, expect, it } from 'vitest';
import { barajar, crearAzar, elegir, tirarEntero, tirarReal } from './azar.ts';

describe('azar con semilla', () => {
  it('produce la secuencia conocida de mulberry32 para la semilla 1', () => {
    const primera = tirarReal(crearAzar(1));
    const segunda = tirarReal(primera.azar);
    expect([primera.valor, segunda.valor]).toEqual([0.6270739405881613, 0.002735721180215478]);
  });

  it('rechaza intervalos que no son de enteros crecientes', () => {
    expect(() => tirarEntero(crearAzar(1), 3, 2)).toThrow(RangeError);
    expect(() => tirarEntero(crearAzar(1), 0.5, 2)).toThrow(RangeError);
    expect(() => tirarEntero(crearAzar(1), 0, 2.5)).toThrow(/\[0, 2.5\]/);
  });

  it('un intervalo de un solo valor no deja nada al azar', () => {
    expect(tirarEntero(crearAzar(9), 4, 4).valor).toBe(4);
  });

  it('elegir recorre todas las opciones tarde o temprano', () => {
    const vistas = new Set<string>();
    let azar = crearAzar(7);
    for (let i = 0; i < 100; i += 1) {
      const tirada = elegir(azar, ['a', 'b', 'c']);
      vistas.add(tirada.valor);
      azar = tirada.azar;
    }
    expect([...vistas].sort()).toEqual(['a', 'b', 'c']);
  });

  it('elegir reparte por igual: ninguna opción absorbe los extremos', () => {
    const cuentas = { a: 0, b: 0, c: 0 };
    let azar = crearAzar(11);
    for (let i = 0; i < 3000; i += 1) {
      const tirada = elegir(azar, ['a', 'b', 'c'] as const);
      cuentas[tirada.valor] += 1;
      azar = tirada.azar;
    }
    for (const cuenta of Object.values(cuentas)) expect(Math.abs(cuenta - 1000)).toBeLessThan(120);
  });

  it('barajar no toca las listas de cero o un elemento ni gasta tiradas en ellas', () => {
    const azar = crearAzar(3);
    expect(barajar(azar, [])).toEqual({ valor: [], azar });
    expect(barajar(azar, ['único'])).toEqual({ valor: ['único'], azar });
  });

  it('barajar conserva los huecos: undefined también es un elemento', () => {
    const { valor } = barajar(crearAzar(5), [undefined, 1, undefined, 2]);
    expect(valor).toHaveLength(4);
    expect(valor.filter((elemento) => elemento === undefined)).toHaveLength(2);
  });
});
