import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { bucles, mentiras, mezclas, programas } from './_pruebas/programas.ts';
import { Programa } from './_pruebas/verdad.ts';
import type { Bucle, Expr, Orden, Renglon, Sitio } from './_pruebas/verdad.ts';

/** Cada caso es un programa entero, con todos sus pasos: en una máquina cargada tardan. */
const MUCHO = 240_000;

describe('el visor no miente', () => {
  test.prop([programas])(
    'todo origen que afirma es el verdadero',
    (uno) => {
      expect(mentiras(uno).falsas).toEqual([]);
    },
    MUCHO,
  );

  test.prop([bucles])(
    'tampoco cuando un paso da varias vueltas, cada una por un camino',
    (uno) => {
      expect(mentiras(uno).falsas).toEqual([]);
    },
    MUCHO,
  );

  test.prop([mezclas])(
    'ni cuando hay referencias, `unsigned` y números con decimales',
    (uno) => {
      expect(mentiras(uno).falsas).toEqual([]);
    },
    MUCHO,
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
    const para = (enUna: Bucle['enUna'], desde: number, paso: Orden, cuerpo: Orden): Bucle => ({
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
      [
        String.raw`for (i = 0; i < 2; i = ((i + 1) % 2)) printf("%d\n", (i ? v[0] : f(a))); `,
        [
          para(
            'nunca',
            0,
            pon(i, {
              t: 'op',
              op: '%',
              a: { t: 'op', op: '+', a: i, b: num(1) },
              b: num(2),
            }),
            {
              t: 'imprime',
              textos: [''],
              es: [{ t: 'elige', c: i, a: { t: 'casilla', e: num(0) }, b: f(a) }],
              flujo: false,
              ancho: 0,
              salto: true,
            },
          ),
        ],
        [0, 0, 0, 1, 0, 0],
      ],
      [
        'for (i = 0; i < 3; i++) { i--; i = f((a ? 0 : a)); }',
        [
          {
            ...para('nunca', 0, subeI, subeI),
            tope: 3,
            cuerpo: [
              { t: 'suma', en: i, op: '--', delante: false },
              pon(i, f({ t: 'elige', c: a, a: num(0), b: a })),
            ],
          },
        ],
        [0, 0, 0, 0, 0, 0],
      ],
      [
        'for (i = 1; i < 3; i++) { if (a) i = f(2); a++; }',
        [
          {
            ...para('nunca', 1, subeI, { t: 'si', c: a, a: pon(i, f(num(2))), b: null }),
            tope: 3,
            cuerpo: [
              { t: 'si', c: a, a: pon(i, f(num(2))), b: null },
              { t: 'suma', en: a, op: '++', delante: false },
            ],
          },
        ],
        [0, 0, 0, 0, 0, 0],
      ],
      [
        'for (i = 0; i < 1; i++) { printf("%d", i--); printf("%d", i++); }',
        [
          {
            ...para('cada-vuelta', 0, subeI, subeI),
            tope: 1,
            cuerpo: (['--', '++'] as const).map((op): Orden => ({
              t: 'imprime',
              textos: [''],
              es: [{ t: 'cuenta', n: 'i', op }],
              flujo: false,
              ancho: 0,
              salto: false,
            })),
          },
        ],
        [0, 0, 0, 0, 0, 0],
      ],
    ])('%s', (linea, renglones, valores) => {
      const programa = new Programa(renglones, valores, { alReves: false, conBufer: false });
      expect(programa.lineas).toContain(linea);
      expect(mentiras(programa).falsas).toEqual([]);
    });
  });

  it.each([
    ['los programas', programas, 0.5],
    ['los bucles de una línea', bucles, 0.4],
    ['los que mezclan tipos', mezclas, 0.4],
  ] as const)(
    'y no se calla: en %s sabe decir el origen de buena parte de lo que cambia',
    (_, cuales, parte) => {
      const muestra = fc.sample(cuales, { numRuns: 200, seed: 45 }).map(mentiras);
      const dichas = muestra.reduce((suma, uno) => suma + uno.dichas, 0);
      const total = muestra.reduce((suma, uno) => suma + uno.total, 0);
      expect(dichas / total).toBeGreaterThan(parte);
    },
    MUCHO,
  );
});
