/** El triángulo que dibujan dos láminas, contra el que imprime el programa del capítulo. */
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import {
  CAJA,
  cuentasDe,
  DOBLE,
  ESQUINAS,
  FRAGMENTOS,
  LADO,
  VERTICES,
} from '#contenido/laminas/lam-triangulo-rasterizado/raster.ts';

const salida = (await readFile('ejemplos/del-triangulo-al-pixel/cauce/resultados.json', 'utf8')).replaceAll(
  '\\n',
  '\n',
);
const dos = (numero: number): string => numero.toFixed(2);
const filaDe = (que: string): readonly (readonly string[])[] =>
  [...salida.matchAll(new RegExp(`^ +${que} +(.+)$`, 'gmu'))].map(([, numeros = '']) =>
    numeros.split(/ +(?:w = )?/u),
  );

describe('el triángulo de las láminas', () => {
  it('cae en la pantalla donde dice el programa', () => {
    const suyas = VERTICES.map((cual) => ESQUINAS[cual]);
    const [pantalla, recorte] = [filaDe('pantalla'), filaDe('recorte')];
    expect([pantalla.length, recorte.length]).toEqual([3, 3]);
    suyas.forEach(({ x, y, z, w }, i) => {
      const [columna, fila, profundidad] = (pantalla[i] ?? []).map(Number);
      // El programa imprime dos decimales, y antes de redondear a 1/256 de píxel.
      const holgura = 0.005 + 1 / 512;
      expect(Math.abs(x - (columna ?? NaN))).toBeLessThanOrEqual(holgura);
      expect(Math.abs(y - (fila ?? NaN))).toBeLessThanOrEqual(holgura);
      expect([z, w].map(dos)).toEqual([dos(profundidad ?? NaN), recorte[i]?.at(-1)]);
    });
  });

  it('pinta los mismos píxeles, y en cada uno manda el mismo vértice', () => {
    const pintada = [...salida.matchAll(/^[.RVA]{32}$/gmu)].map(([fila]) => fila);
    const mia = Array.from({ length: LADO }, () => '.'.repeat(LADO).split(''));
    for (const { columna, fila, corregidos } of FRAGMENTOS) {
      const manda = VERTICES.reduce((mejor, uno) => (corregidos[uno] > corregidos[mejor] ? uno : mejor));
      mia[LADO - 1 - fila]?.splice(columna, 1, { rojo: 'R', verde: 'V', azul: 'A' }[manda]);
    }
    expect(mia.map((fila) => fila.map((letra) => letra + letra).join(''))).toEqual(pintada);
    expect(FRAGMENTOS).toHaveLength(48);
  });

  it('las tres cuentas dan los números de la anatomía', () => {
    const enTexto = (columna: number, fila: number): readonly string[] =>
      VERTICES.map((cual) => dos(cuentasDe(columna, fila)[cual]));
    expect(enTexto(7, 7)).toEqual(['38.06', '26.87', '30.69']);
    expect(enTexto(10, 9)[1]).toBe('-10.05');
    expect(enTexto(8, 11)[1]).toBe('4.05');
    expect(dos(DOBLE)).toBe('95.62');
    expect(CAJA).toEqual({ desde: [2, 1], hasta: [11, 14] });
  });

  it('los pesos suman uno, con la perspectiva y sin ella', () => {
    for (const { pesos, corregidos } of FRAGMENTOS)
      for (const tres of [pesos, corregidos])
        expect(VERTICES.reduce((suma, uno) => suma + tres[uno], 0)).toBeCloseTo(1, 12);
    const deDentro = FRAGMENTOS.find(({ columna, fila }) => columna === 7 && fila === 7);
    expect(VERTICES.map((uno) => dos(deDentro?.pesos[uno] ?? 0))).toEqual(['0.40', '0.28', '0.32']);
    expect(VERTICES.map((uno) => dos(deDentro?.corregidos[uno] ?? 0))).toEqual(['0.39', '0.37', '0.25']);
  });
});
