import { fc, it } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import type { Estructura } from './estructuras.ts';
import { casillasDe, contestar, CUANTOS, escriturasDe, lecturasDe, resumir, valorDe } from './estructuras.ts';
import { mesaDeIntervalos } from './instrumento.ts';

const sitio = fc.integer({ min: -1, max: CUANTOS + 1 });

probarAccionesDelLector(
  mesaDeIntervalos,
  fc.oneof(
    fc.record({ tipo: fc.constant('marcar' as const), sitio }),
    fc.record({ tipo: fc.constant('preguntar' as const), del: sitio, al: sitio }),
    fc.record({ tipo: fc.constant('cambiar' as const), sitio, pone: fc.integer({ min: -1, max: 100 }) }),
  ),
);

const numeros = fc.array(fc.integer({ min: 0, max: 99 }), { minLength: CUANTOS, maxLength: CUANTOS });
const tramo = fc
  .tuple(fc.integer({ min: 0, max: CUANTOS - 1 }), fc.integer({ min: 1, max: CUANTOS }))
  .map(([de, largo]) => ({ de, hasta: Math.min(CUANTOS, de + largo) }));

describe('lo que contesta cada estructura', () => {
  it.prop([numeros, tramo, fc.constantFrom<Estructura>('lista', 'totales', 'fenwick', 'segmentos')])(
    'es la suma de verdad',
    (suyos, cual, estructura) => {
      const buena = resumir('suma', suyos.slice(cual.de, cual.hasta));
      expect(contestar('suma', suyos, lecturasDe(estructura, cual))).toBe(buena);
    },
  );
  it.prop([numeros, tramo, fc.constantFrom<Estructura>('lista', 'segmentos', 'dispersa')])(
    'es el menor de verdad',
    (suyos, cual, estructura) => {
      const buena = Math.min(...suyos.slice(cual.de, cual.hasta));
      expect(contestar('minimo', suyos, lecturasDe(estructura, cual))).toBe(buena);
    },
  );
  it.prop([numeros, fc.integer({ min: 0, max: CUANTOS - 1 }), fc.integer({ min: 0, max: 99 })])(
    'solo cambia en las casillas que se corrigen',
    (suyos, cual, pone) => {
      const despues = suyos.with(cual, pone);
      for (const estructura of ['totales', 'fenwick', 'segmentos', 'dispersa'] as const) {
        const corregidas = escriturasDe(estructura, cual);
        for (const casilla of casillasDe(estructura)) {
          if (corregidas.includes(casilla)) continue;
          expect(valorDe('suma', despues, casilla)).toBe(valorDe('suma', suyos, casilla));
        }
      }
    },
  );
});

describe('las cuentas del capítulo', () => {
  it('en el de Fenwick, el 13 se lee en tres casillas y el 5 se corrige en cuatro', () => {
    const cuales = lecturasDe('fenwick', { de: 0, hasta: 13 }).map(({ casilla }) => casilla.hasta);
    expect(cuales).toEqual([13, 12, 8]);
    expect(escriturasDe('fenwick', 4).map(({ hasta }) => hasta)).toEqual([5, 6, 8, 16]);
  });
  it.prop([tramo])('en el de segmentos no se leen más de dos por piso', (cual) => {
    const filas = lecturasDe('segmentos', cual).map(({ casilla }) => casilla.fila);
    for (const fila of filas) expect(filas.filter((otra) => otra === fila).length).toBeLessThanOrEqual(2);
  });
});
