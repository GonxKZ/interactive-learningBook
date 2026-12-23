/** Las copias que usan los programas del capítulo, y los números de sus dos láminas. */
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import plaza from '../contenido/laminas/lam-bvh-de-una-escena/lamina.ts';
import distancia from '../contenido/laminas/lam-gjk-paso-a-paso/lamina.ts';
import type { Lamina } from '../src/domain/anatomia/lamina.ts';

const leer = (ruta: string): Promise<string> => readFile(`ejemplos/deteccion-de-colisiones/${ruta}`, 'utf8');

const salida = async (ejemplo: string): Promise<string> =>
  (await leer(`${ejemplo}/resultados.json`)).replaceAll('\\n', '\n');

const valor = (lamina: Lamina, pieza: string, cual = 0): string =>
  lamina.piezas.find(({ id }) => id === pieza)?.cifras?.[cual]?.valor ?? '';

it.each(['caja.hpp', 'arbol.hpp'])('el rayo que va a ras usa el mismo %s que el árbol', async (archivo) => {
  expect(await leer(`ras/${archivo}`)).toBe(await leer(`cajas/${archivo}`));
});

describe('la lámina de la plaza', () => {
  it.each([
    ['raiz', 14],
    ['rama-de-abajo', 18],
    ['rama-de-arriba', 6],
    ['farolas-lejanas', 12],
    ['fuente-y-bancos', 2],
  ])('%s mide lo que dice el programa', async (pieza, nodo) => {
    const area = new RegExp(String.raw`nodo ${nodo}: hijos \d+ y \d+, (\d+) m2`, 'u').exec(
      await salida('cajas'),
    );
    expect(valor(plaza, pieza)).toBe(`${area?.[1]} m²`);
  });

  it('el coste, las cajas miradas y la memoria', async () => {
    const texto = await salida('cajas');
    expect(texto).toContain(`coste: ${valor(plaza, 'arbol').replace('²', '2')}`);
    expect(texto).toContain(`cajas miradas: ${valor(plaza, 'rayo')} de 21`);
    expect(valor(plaza, 'array')).toBe(`${21 * 44} bytes`);
    expect(texto).toContain(`con índices:        ${valor(plaza, 'nodo')}`);
  });

  it('las partes del nodo suman el nodo', () => {
    const bytes = ['caja', 'objeto', 'padre', 'hijos'].map((p) => parseInt(valor(plaza, `nodo/${p}`), 10));
    expect(bytes.reduce((a, b) => a + b, 4)).toBe(44);
  });
});

describe('la lámina del triángulo y el rombo', () => {
  const triangulo = [
    [0, 0],
    [3, 0],
    [1, 3],
  ] as const;
  const rombo = [
    [4, 1],
    [5, 2],
    [4, 3],
    [3, 2],
  ] as const;

  it('la resta tiene doce puntos, y siete por fuera', () => {
    const resta = rombo.flatMap(([bx, by]) => triangulo.map(([ax, ay]) => [bx - ax, by - ay] as const));
    /** Es de fuera si, mirando en alguna dirección, avanza más que todos los demás. */
    const deFuera = resta.filter(([x, y]) =>
      Array.from({ length: 3600 }, (_, k) => (k * Math.PI) / 1800).some((giro) =>
        resta.every(
          ([u, v]) => (u === x && v === y) || (x - u) * Math.cos(giro) + (y - v) * Math.sin(giro) > 1e-9,
        ),
      ),
    );
    expect(valor(distancia, 'resta')).toBe(String(resta.length));
    expect(valor(distancia, 'resta', 1)).toBe(String(deFuera.length));
  });

  it('las distancias de cada vuelta y la respuesta son las del programa', async () => {
    const texto = await salida('formas');
    const vueltas = [...texto.matchAll(/está a ([\d.]+)/gu)].map(([, n = '']) =>
      String(Number(n)).replace('.', ','),
    );
    expect(valor(distancia, 'mas-proximo')).toBe(vueltas.join('; ').replace(/; (?=[^;]*$)/u, ' y '));
    expect(texto).toContain('distancia 1.109, entre (2.08, 1.38) y (3.00, 2.00)');
    expect(valor(distancia, 'respuesta')).toBe('(2,08, 1,38)');
    expect(valor(distancia, 'respuesta', 2)).toBe('1,109');
  });
});
