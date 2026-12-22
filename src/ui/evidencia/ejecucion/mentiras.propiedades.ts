import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { mentiras, programas } from './_pruebas/programas.ts';
import { Programa } from './_pruebas/verdad.ts';
import type { Bucle, Expr, Orden, Renglon, Sitio } from './_pruebas/verdad.ts';

describe('el visor no miente', () => {
  test.prop([programas], { numRuns: Number(process.env['MENTIRAS'] ?? 1500) })(
    'todo origen que afirma es el verdadero',
    (uno) => {
      expect(mentiras(uno).falsas).toEqual([]);
    },
  );

  /** Bucles de una línea en los que un paso da más de una vuelta, cada una por un camino distinto. */
  describe('si el depurador no enseña cada vuelta, no se da por hecho qué camino siguió', () => {
    const num = (n: number) => ({ t: 'num', n }) as const;
    const [i, a, b] = [
      { t: 'var', n: 'i' } as const,
      { t: 'var', n: 'a' } as const,
      { t: 'var', n: 'b' } as const,
    ];
    const f = (e: Expr): Expr => ({ t: 'llama', a: e });
    const pon = (en: Sitio, e: Expr, op = '='): Orden => ({ t: 'pon', en, op, e });
    const subeI: Orden = { t: 'suma', en: i, op: '++', delante: false };
    const para = (enUna: Bucle['enUna'], desde: number, paso: Orden, cuerpo: Orden): Renglon => ({
      t: 'para',
      declara: false,
      desde: num(desde),
      tope: 2,
      paso,
      cuerpo: [cuerpo],
      enUna,
    });

    it.each<readonly [linea: string, renglones: readonly Renglon[], valores: readonly number[]]>([
      [
        'for (i = 0; i < 2; i++) if (i--) a = f(f(a)); else a = i++; ',
        [
          { t: 'ordenes', ordenes: [pon(i, num(2))] },
          para('nunca', 0, subeI, {
            t: 'si',
            c: { t: 'cuenta', n: 'i', op: '--' },
            a: pon(a, f(f(a))),
            b: pon(a, { t: 'cuenta', n: 'i', op: '++' }),
          }),
        ],
        [0, 0, 0, 0, 0, 0],
      ],
      [
        'for (i = 1; i < 2; i++) if (i++) i = f(2); ',
        [
          para('cada-cuerpo', 1, subeI, {
            t: 'si',
            c: { t: 'cuenta', n: 'i', op: '++' },
            a: pon(i, f(num(2))),
            b: null,
          }),
        ],
        [0, 0, 0, 0, 0, 0],
      ],
      [
        'for (i = 0; i < 2; i += 1) *q -= (b ? f(a) : (0 ? 0 : a)); ',
        [
          para(
            'nunca',
            0,
            pon(i, num(1), '+='),
            pon(
              { t: 'sigue', p: 'q' },
              { t: 'elige', c: b, a: f(a), b: { t: 'elige', c: num(0), a: num(0), b: a } },
              '-=',
            ),
          ),
        ],
        [0, 1, 0, 0, 0, 0],
      ],
    ])('%s', (linea, renglones, valores) => {
      const programa = new Programa(renglones, valores, { alReves: false, conBufer: false });
      expect(programa.lineas).toContain(linea);
      expect(mentiras(programa).falsas).toEqual([]);
    });
  });

  it('y no se calla: de la mayoría de lo que cambia sabe decir el origen', () => {
    const muestra = fc.sample(programas, { numRuns: 400, seed: 45 }).map(mentiras);
    const dichas = muestra.reduce((suma, uno) => suma + uno.dichas, 0);
    const total = muestra.reduce((suma, uno) => suma + uno.total, 0);
    expect(dichas / total).toBeGreaterThan(0.5);
  });
});
