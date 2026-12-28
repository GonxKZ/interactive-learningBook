import { describe, expect, it } from 'vitest';
import { motorDeNombres, PROGRAMAS } from '#dominio/lenguaje-l/index.ts';
import { recuadrar } from './recuadros.ts';

const de = (fuente: string) => recuadrar(motorDeNombres.iniciar({ fuente }).guion);

describe('recuadrar', () => {
  it('rodea las líneas de cada ámbito, y las llaves de un bloque quedan fuera', () => {
    const programa =
      'sea a = 1;\nfn f(n: Ent) {\n    si n > 0 {\n        g(a);\n        g(n);\n    }\n    para i en 0..n { g(i); }\n}\nfn g(x: Ent) { sea y = x; }\n';
    expect(de(programa).map(({ clase, nivel, lineas }) => [clase, nivel, lineas])).toEqual([
      ['inicial', 0, null],
      ['programa', 1, [1, 10]],
      ['funcion', 2, [2, 8]],
      ['bloque', 3, [4, 5]],
      ['para', 3, [7, 7]],
      ['funcion', 2, [9, 9]],
    ]);
  });

  it.each(Object.entries(PROGRAMAS))('en %s, cada uno está dentro del que lo rodea', (_, fuente) => {
    const recuadros = de(fuente);
    recuadros.forEach(({ nivel, lineas }, i) => {
      const fuera = recuadros.slice(0, i).findLast((otro) => otro.nivel === nivel - 1);
      if (fuera === undefined || fuera.lineas === null || lineas === null) return;
      expect(lineas[0]).toBeGreaterThanOrEqual(fuera.lineas[0]);
      expect(lineas[1]).toBeLessThanOrEqual(fuera.lineas[1]);
    });
  });
});
