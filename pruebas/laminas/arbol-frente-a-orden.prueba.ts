/** Los seis órdenes dan 14, y lo que cambia de uno a otro es lo que hay que guardar. Se compara con lo compilado. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { alLlamar, LOS_SEIS, PASOS } from '#contenido/laminas/lam-arbol-frente-a-orden/montaje.ts';
import type { Estado, Orden } from '#contenido/laminas/lam-arbol-frente-a-orden/montaje.ts';

const grabado = (ejemplo: string): string =>
  readFileSync(`ejemplos/orden-de-evaluacion/${ejemplo}/resultados.json`, 'utf8').replaceAll('\\n', '\n');
const ultimo = (caso: string): Estado | undefined => PASOS[caso]?.at(-1);
const llenas = ({ guardados }: Estado): number => guardados.filter((uno) => uno !== null).length;
const comoMucho = (orden: Orden): number => Math.max(...alLlamar(orden).map(llenas));

describe('2 + 3 × 4 en los seis órdenes', () => {
  it.each(LOS_SEIS)('en el orden %s se llama a las tres, una por una, y sale 14', (orden) => {
    const pasos = alLlamar(orden);
    expect(pasos.at(-1)).toMatchObject({
      producto: 12,
      suma: 14,
      dice: { a: '2', b: '3', c: '4' },
      guardados: [null, null],
    });
    expect([...new Set(pasos.map(({ llamadas }) => llamadas))]).toEqual([0, 1, 2, 3]);
  });

  it('solo los dos que hacen el producto antes de llamar a `a()` se arreglan con una casilla', () => {
    const casillas = Object.fromEntries(LOS_SEIS.map((orden) => [orden, comoMucho(orden)]));
    expect(casillas).toEqual({ abc: 2, acb: 2, bac: 2, bca: 1, cab: 2, cba: 1 });
  });

  it('GCC guarda tantos registros como casillas se llenan', () => {
    const [, deUnTiron = '', antes = ''] = grabado('registros').split('"salida":');
    const empujados = (codigo: string): number => codigo.split('push').length - 1;
    expect(empujados(deUnTiron)).toBe(comoMucho('abc'));
    expect(empujados(antes)).toBe(comoMucho('bca'));
  });
});

describe('cuando las tres suman 1 a la misma variable', () => {
  it('la cuenta sale con cada orden como en el programa', () => {
    const programa = grabado('contador');
    const clang = ultimo('cada-una-suma-uno');
    const gcc = ultimo('cada-una-suma-uno-al-reves');
    expect(programa).toContain(`clang++: sale ${String(clang?.suma)}, y en i queda ${String(clang?.i)}`);
    expect(programa).toContain(`g++: sale ${String(gcc?.suma)}, y en i queda ${String(gcc?.i)}`);
    expect(ultimo('cada-una-suma-uno-con-a-en-medio')).toMatchObject({ suma: 3 + 2 * 4, i: 4 });
  });
});

describe('los dos cambios de una asignación', () => {
  it('con un 1 da igual quién escribe el último, y con un 5 no', () => {
    expect(ultimo('dos-cambios')?.i).toBe(2);
    expect(ultimo('con-un-cinco')?.i).toBe(6);
    expect(ultimo('el-cinco-al-reves')?.i).toBe(2);
    expect(grabado('cinco')).toMatch(/clang\+\+, C\+\+23: 6/u);
    expect(grabado('cinco')).not.toMatch(/: 2$/mu);
  });
});
