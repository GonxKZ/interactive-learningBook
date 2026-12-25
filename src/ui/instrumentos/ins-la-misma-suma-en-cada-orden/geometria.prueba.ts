import { describe, expect, it } from 'vitest';
import { mesaDeLaMismaSuma } from '#dominio/instrumentos/ins-la-misma-suma-en-cada-orden/instrumento.ts';
import {
  empezar,
  hayAlgoEn,
  MANERAS,
  PASOS,
  sumarTanda,
} from '#dominio/instrumentos/ins-la-misma-suma-en-cada-orden/lectura.ts';
import type { Estado, Manera } from '#dominio/instrumentos/ins-la-misma-suma-en-cada-orden/lectura.ts';
import { columnasDe, escalaDe, escalonesDe, seDibuja, trazoDe } from './geometria.ts';

const LA_LISTA = 2 ** 24;
/** Todos los momentos de una historia, del primero al último. */
function historiaDe(manera: Manera, cuantos: number): readonly Estado[] {
  const estados = [empezar(manera, cuantos)];
  for (let paso = 0; paso < PASOS; paso += 1)
    estados.push(sumarTanda(estados[paso] ?? empezar(manera, cuantos)));
  return estados;
}
const CORTAS = MANERAS.map((manera) => historiaDe(manera, 2 ** 12));

describe('los totales, en columnas', () => {
  it.each([
    ['en-orden', 1],
    ['carriles', 16],
    ['trozos', 8],
    ['parejas', 6],
  ] as const)('%s tiene %i', (manera, cuantas) => {
    expect(columnasDe(empezar(manera, LA_LISTA))).toHaveLength(cuantas);
  });

  it('ninguna se sale por arriba y, si no hay nada dentro, no se ve', () => {
    for (const estado of CORTAS.flat())
      for (const { cual, alto } of columnasDe(estado)) {
        expect(alto).toBeLessThanOrEqual(1);
        expect(alto > 0).toBe(hayAlgoEn(estado, cual) && (estado.totales[cual] ?? 0) > 0);
      }
  });

  it('las que no se dibujan nunca tienen nada', () => {
    for (const estado of CORTAS.flat())
      estado.totales.forEach((_, cual) => {
        if (!seDibuja(estado, cual)) expect(hayAlgoEn(estado, cual)).toBe(false);
      });
  });

  it('los grupos se llaman por los millones de números que juntan', () => {
    expect(columnasDe(empezar('parejas', LA_LISTA)).map(({ rotulo }) => rotulo)).toEqual([
      '0,5',
      '1',
      '2',
      '4',
      '8',
      '16',
    ]);
  });
});

describe('los escalones de la izquierda', () => {
  it('son los que separan un `float` del siguiente a esa altura', () => {
    const vecino = (valor: number): number => {
      const vista = new DataView(new ArrayBuffer(4));
      vista.setFloat32(0, valor);
      vista.setUint32(0, vista.getUint32(0) + 1);
      return vista.getFloat32(0) - valor;
    };
    for (const { desde, hasta, salto } of escalonesDe(LA_LISTA)) {
      expect(vecino(desde)).toBe(salto);
      expect(hasta).toBe(2 * desde);
      expect(vecino(hasta - salto)).toBe(salto);
    }
    expect(escalonesDe(LA_LISTA).map(({ salto }) => salto)).toEqual([0.5, 0.25, 0.125]);
  });
});

describe('la curva del error', () => {
  it(
    'cabe en su escala con la lista del capítulo, y la llena al menos hasta la mitad',
    { timeout: 60_000 },
    () => {
      for (const manera of MANERAS) {
        const { de, a } = escalaDe([manera]);
        const errores = (historiaDe(manera, LA_LISTA).at(-1)?.historia ?? []).map(({ error }) => error);
        expect(Math.max(...errores), manera).toBeLessThan(a);
        expect(Math.min(...errores), manera).toBeGreaterThan(de);
        expect(Math.max(...errores.map(Math.abs)), manera).toBeGreaterThan(a / 2);
      }
    },
  );

  it('dos historias que se comparan van a la misma escala, la de la que más se equivoca', () => {
    expect(escalaDe(['parejas', 'en-orden'])).toEqual(escalaDe(['en-orden']));
    for (const { configuracion, comparar } of mesaDeLaMismaSuma.escenarios)
      if (comparar !== undefined)
        expect(escalaDe([configuracion.manera, comparar.configuracion.manera]).a).toBeGreaterThanOrEqual(
          escalaDe([comparar.configuracion.manera]).a,
        );
  });

  it('empieza en el cero, a la izquierda, y pasa por cada punto', () => {
    const escala = escalaDe(['trozos']);
    const historia = [
      { sumados: 0, error: 0 },
      { sumados: 512, error: 30 },
      { sumados: 1024, error: -60 },
    ];
    expect(trazoDe(historia, 1024, escala)).toEqual([
      { x: 0, y: 0.5 },
      { x: 0.5, y: 0.75 },
      { x: 1, y: 0 },
    ]);
  });
});
