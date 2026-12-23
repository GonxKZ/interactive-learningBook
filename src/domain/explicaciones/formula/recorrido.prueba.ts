import { describe, expect, test } from 'vitest';
import {
  pasoDe,
  pasosDe,
  rayasDe,
  recorridoDe,
  saltoLargo,
  sitioDe,
  valorAlTirar,
  valorDe,
  valorEn,
} from './recorrido.ts';
import type { Tira } from './recorrido.ts';

const lineal = { minimo: 0, maximo: 1, paso: 0.1, escala: 'lineal' } as const;
/** El exponente de un `float`, el número de una vuelta con signo y los datos de una búsqueda por mitades. */
const exponente = { minimo: 1, maximo: 254, paso: 1, escala: 'lineal' } as const;
const vuelta = { minimo: -300, maximo: 300, paso: 1, escala: 'lineal' } as const;
const mitades = { minimo: 1, maximo: 2 ** 30, paso: 1, escala: 'logaritmica' } as const;
const nucleos = { minimo: 2, maximo: 1024, paso: 1, escala: 'logaritmica' } as const;

/** Lo que mide un píxel de una tira de 300. */
const PIXEL = 1 / 300;
const alRecorrerla = (tira: Tira): ReadonlySet<number> =>
  new Set(Array.from({ length: 301 }, (_, pixel) => valorAlTirar(tira, pixel / 300, PIXEL)));

describe('de paso en paso', () => {
  test('se puede parar en todos, sin restos de la suma', () => {
    expect(pasosDe(lineal)).toBe(10);
    expect(Array.from({ length: 11 }, (_, paso) => valorDe(lineal, paso))).toEqual([
      0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1,
    ]);
    expect(valorDe(lineal, -3)).toBe(0);
    expect(valorDe(lineal, 99)).toBe(1);
    expect(pasoDe(lineal, 0.34)).toBe(3);
    expect(pasoDe(lineal, 7)).toBe(10);
    expect(pasoDe(lineal, -7)).toBe(0);
  });

  test('de 126 se va al 127, y de ahí al 128', () => {
    for (const tira of [exponente, vuelta]) {
      const paso = pasoDe(tira, 126);
      expect([0, 1, 2].map((mas) => valorDe(tira, paso + mas))).toEqual([126, 127, 128]);
    }
  });

  test('también con millones de pasos, y también si va por órdenes de magnitud', () => {
    expect(valorDe(mitades, pasoDe(mitades, 1023) + 1)).toBe(1024);
    const bits = { minimo: 0, maximo: 140_737_488_355_327, paso: 1, escala: 'lineal' } as const;
    expect(valorDe(bits, pasoDe(bits, 93_824_992_247_824) + 1)).toBe(93_824_992_247_825);
  });

  test('si el último paso no llega al máximo, es más corto', () => {
    const corta = { minimo: 0, maximo: 10, paso: 4, escala: 'lineal' } as const;
    expect(pasosDe(corta)).toBe(3);
    expect(recorridoDe(corta)).toEqual([0, 4, 8, 10]);
    expect(pasoDe(corta, 10)).toBe(3);
  });

  test('al pasar por el cero no sale un «−0»', () => {
    expect(valorDe({ minimo: -0.000005, maximo: 0.000995, paso: 0.000001, escala: 'lineal' }, 5)).toBe(0);
  });

  test('un paso muy pequeño no se pierde, y si solo hay un valor no hay ninguno', () => {
    expect(recorridoDe({ minimo: 0, maximo: 3e-9, paso: 1e-9, escala: 'lineal' })).toEqual([
      0, 1e-9, 2e-9, 3e-9,
    ]);
    const fija = { minimo: 4096, maximo: 4096, paso: 1, escala: 'lineal' } as const;
    expect([pasosDe(fija), recorridoDe(fija), sitioDe(fija, 4096), rayasDe(fija)]).toEqual([
      0,
      [4096],
      0,
      [],
    ]);
  });
});

describe('en qué sitio cae un valor', () => {
  test('repartidos por igual o por órdenes de magnitud', () => {
    expect(sitioDe(vuelta, 0)).toBe(0.5);
    expect(sitioDe(mitades, 1024)).toBeCloseTo(1 / 3);
    expect(sitioDe(mitades, 0.5)).toBe(0);
    expect(valorEn(vuelta, 0.5)).toBe(0);
    expect(valorEn(mitades, 1 / 3)).toBeCloseTo(1024);
    expect(valorEn(lineal, 7)).toBe(1);
  });
});

describe('dónde se cae al tirar', () => {
  test('con un exponente se pasa por todos', () => {
    expect(alRecorrerla(exponente).size).toBe(254);
  });

  test('en el número más redondo de los que hay debajo del dedo', () => {
    const datos = { minimo: 0, maximo: 100_000, paso: 1, escala: 'lineal' } as const;
    expect([0, 0.111, 0.123, 0.5, 1].map((parte) => valorAlTirar(datos, parte, PIXEL))).toEqual([
      0, 11_000, 12_200, 50_000, 100_000,
    ]);
    expect(valorAlTirar(vuelta, 0.5, PIXEL)).toBe(0);
    expect(valorAlTirar(vuelta, 0.4, PIXEL)).toBe(-60);
    expect(valorAlTirar(lineal, 0.52, PIXEL)).toBe(0.5);
  });

  test('por órdenes de magnitud se pasa por las potencias de dos y por las de diez', () => {
    const visitados = alRecorrerla(mitades);
    for (let potencia = 1; potencia <= 2 ** 30; potencia *= 2) expect(visitados).toContain(potencia);
    for (let potencia = 1; potencia <= 1e9; potencia *= 10) expect(visitados).toContain(potencia);
    for (const cuantos of [128, 256, 512]) expect(alRecorrerla(nucleos)).toContain(cuantos);
  });

  test('una potencia que no es un paso no tira de nadie', () => {
    const hercios = { minimo: 1e6, maximo: 4.8e8, paso: 1e6, escala: 'logaritmica' } as const;
    for (const valor of alRecorrerla(hercios)) expect(valor % 1e6).toBe(0);
  });
});

describe('las teclas que dan saltos largos', () => {
  test('por órdenes de magnitud van a 1, 2, 5, 10…', () => {
    const subida = [1];
    while (subida.length < 8) subida.push(saltoLargo(mitades, subida.at(-1) ?? 0, 1));
    expect(subida).toEqual([1, 2, 5, 10, 20, 50, 100, 200]);
    expect(saltoLargo(mitades, 1024, 1)).toBe(2000);
    expect(saltoLargo(mitades, 1024, -1)).toBe(1000);
    expect(saltoLargo(mitades, 1, -1)).toBe(1);
    expect(saltoLargo(mitades, 9e8, 1)).toBe(1e9);
    expect(saltoLargo(mitades, 1e9, 1)).toBe(2 ** 30);
  });

  test('y si no, una décima parte de la tira', () => {
    expect(saltoLargo(vuelta, 0, 1)).toBe(60);
    expect(saltoLargo(vuelta, 0, -1)).toBe(-60);
    expect(saltoLargo(vuelta, 290, 1)).toBe(300);
    expect(saltoLargo({ minimo: 0, maximo: 3, paso: 1, escala: 'lineal' }, 1, 1)).toBe(2);
  });
});

describe('los valores con los que se dibuja la curva', () => {
  test('todos si caben, y si no, doscientos repartidos', () => {
    expect(recorridoDe(exponente)).toHaveLength(254);
    expect(recorridoDe({ minimo: 0, maximo: 1024, paso: 1, escala: 'lineal' })).toHaveLength(1025);
    const recorrido = recorridoDe({ minimo: 0, maximo: 7_864_320, paso: 524, escala: 'lineal' });
    expect(recorrido).toHaveLength(201);
    expect(recorrido.slice(0, -1).filter((valor) => valor % 524 !== 0)).toEqual([]);
  });

  test('en escala logarítmica, cada orden de magnitud tiene los mismos', () => {
    const recorrido = recorridoDe({ minimo: 1, maximo: 1e6, paso: 1, escala: 'logaritmica' });
    const entre = (desde: number, hasta: number) =>
      recorrido.filter((valor) => valor >= desde && valor < hasta).length;
    for (const orden of [1e3, 1e4, 1e5])
      expect(Math.abs(entre(orden, 10 * orden) - 33)).toBeLessThanOrEqual(1);
    expect([recorrido.at(0), recorrido.at(-1)]).toEqual([1, 1e6]);
    expect(new Set(recorrido).size).toBe(recorrido.length);
  });
});

describe('las rayas de la regla', () => {
  const donde = (tira: Tira) => rayasDe(tira).map(({ sitio }) => Number(valorEn(tira, sitio).toPrecision(9)));

  test('están en números redondos, y las de cada cinco son más largas', () => {
    expect(donde(exponente)).toEqual([20, 40, 60, 80, 100, 120, 140, 160, 180, 200, 220, 240]);
    expect(rayasDe(exponente).findIndex(({ larga }) => larga)).toBe(4);
    expect(donde(vuelta)).toEqual([-300, -250, -200, -150, -100, -50, 0, 50, 100, 150, 200, 250, 300]);
    expect(donde(lineal)).toHaveLength(11);
  });

  test('por órdenes de magnitud se juntan, y con muchos solo quedan las de las decenas', () => {
    const hasta = { minimo: 5, maximo: 200, paso: 1, escala: 'logaritmica' } as const;
    expect(donde(hasta)).toEqual([5, 6, 7, 8, 9, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 200]);
    expect(
      rayasDe(hasta)
        .filter(({ larga }) => larga)
        .map(({ sitio }) => Math.round(valorEn(hasta, sitio))),
    ).toEqual([10, 100]);
    expect(donde(mitades)).toEqual([1, 10, 100, 1e3, 1e4, 1e5, 1e6, 1e7, 1e8, 1e9]);
  });
});
