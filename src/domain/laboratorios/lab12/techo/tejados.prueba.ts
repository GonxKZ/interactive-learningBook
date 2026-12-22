import { describe, expect, it } from 'vitest';
import { JUGUETE } from './_pruebas/juguete.ts';
import { PROGRAMA, gastoDe } from './programa.ts';
import type { Programa } from './programa.ts';
import { caudalDeMemoria, freno, gflopsDe, hastaDonde, usoDe } from './punto.ts';
import { caudalDe, techoDe, techosDe } from './tejados.ts';

const { tejados, momento } = JUGUETE;
const con = (cambios: Partial<Programa>): Programa => ({ ...PROGRAMA, ...cambios });
const techos = (cambios: Partial<Programa>) => techosDe(gastoDe(con(cambios)), tejados, momento);

describe('los techos de un programa', () => {
  it('son lo que da cada recurso entre lo que pide el programa, del más bajo al más alto', () => {
    // Una FMA por float: 100 / 4 veces por ns en la memoria, 800 / 4 en la L2, 4000 / 4 en la L1 y 8000 / 2.
    expect(techos({})).toEqual([
      { recurso: 'memoria', ritmo: 25 },
      { recurso: 'l2', ritmo: 200 },
      { recurso: 'l1', ritmo: 1000 },
      { recurso: 'unidades', ritmo: 4000 },
    ]);
  });

  it('lo que el programa no usa no le pone techo', () => {
    expect(techos({ sitio: 'l1' }).map(({ recurso }) => recurso)).toEqual(['l1', 'unidades']);
    expect(techos({ nombre: 'copia' }).map(({ recurso }) => recurso)).toEqual(['memoria', 'l2', 'l1']);
  });

  it('con más cuentas por dato acaban mandando las unidades', () => {
    expect(techoDe(con({ cuentas: 128 }), tejados, momento)).toEqual({ recurso: 'memoria', ritmo: 25 });
    expect(techoDe(con({ cuentas: 256 }), tejados, momento)).toEqual({
      recurso: 'unidades',
      ritmo: 8000 / 512,
    });
  });

  it('cada recurso sigue a su reloj', () => {
    const fma = { precision: 'float', operacion: 'fma', lee: 8 } as const;
    const rapidos = { mhz: 2000, memoria: 300 };
    expect(caudalDe(tejados, rapidos, 'memoria', fma)).toBe(300);
    expect(caudalDe(tejados, rapidos, 'l2', fma)).toBe(1600);
    expect(caudalDe(tejados, rapidos, 'l1', fma)).toBe(8000);
    expect(caudalDe(tejados, rapidos, 'l1', { ...fma, lee: 4 })).toBe(4000);
    expect(caudalDe(tejados, rapidos, 'unidades', fma)).toBe(16_000);
    expect(caudalDe(tejados, rapidos, 'unidades', { ...fma, precision: 'double', operacion: 'suma' })).toBe(
      100,
    );
  });

  it('un programa que no gasta nada no tiene techo', () => {
    const nada = { flop: 0, memoria: 0, l2: 0, l1: 0, lee: 8, precision: 'float', operacion: 'fma' } as const;
    expect(techosDe(nada, tejados, momento)).toEqual([]);
  });
});

describe('el punto de un programa', () => {
  it('queda a la parte de su techo que se ha medido', () => {
    const punto = hastaDonde(con({ cuentas: 4 }), JUGUETE);
    expect(punto.ritmo).toBe(12.5);
    expect(gflopsDe(punto)).toBe(100);
    expect(caudalDeMemoria(punto)).toBe(50);
    expect(freno(punto)).toBe('memoria');
  });

  it('cada recurso trabaja la parte del tiempo que le toca', () => {
    const punto = hastaDonde(con({ cuentas: 4 }), JUGUETE);
    expect(usoDe(punto, 'memoria')).toBe(0.5);
    expect(usoDe(punto, 'l2')).toBe(12.5 / 200);
    expect(usoDe(punto, 'unidades')).toBe(12.5 / 1000);
    expect(usoDe(hastaDonde(con({ nombre: 'copia' }), JUGUETE), 'unidades')).toBe(0);
  });

  it('un programa sin medir no tiene punto', () => {
    expect(() => hastaDonde(con({ cuentas: 3 }), JUGUETE)).toThrow(
      'No se ha medido «cuentas float fma 3 memoria»',
    );
  });
});
