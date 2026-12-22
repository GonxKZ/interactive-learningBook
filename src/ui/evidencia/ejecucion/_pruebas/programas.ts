/** Programas al azar, y lo que el visor dice de ellos contra lo que pasó de verdad. */
import { fc } from '@fast-check/vitest';
import { PUNTEROS, Programa, VARIABLES } from './verdad.ts';
import type { Expr, Orden, Renglon, Sitio } from './verdad.ts';
import { Historia } from '../cambios.ts';

const variable = fc.constantFrom(...VARIABLES).map((n) => ({ t: 'var', n }) as const);
const puntero = fc.constantFrom(...PUNTEROS);

const { expr, sitio } = fc.letrec<{ expr: Expr; hoja: Expr; sitio: Sitio }>((atar) => ({
  sitio: fc.oneof(
    { weight: 4, arbitrary: variable },
    { weight: 1, arbitrary: atar('hoja').map((e) => ({ t: 'casilla', e }) as const) },
    { weight: 1, arbitrary: puntero.map((p) => ({ t: 'sigue', p }) as const) },
  ),
  hoja: fc.oneof(
    fc.nat(2).map((n) => ({ t: 'num', n }) as const),
    variable,
  ),
  expr: fc.oneof(
    { maxDepth: 2, depthSize: 'small' },
    atar('hoja'),
    atar('sitio'),
    fc
      .tuple(fc.constantFrom('+', '-', '*', '%', '<', '==', '&&', '||'), atar('expr'), atar('expr'))
      .map(([op, a, b]) => ({ t: 'op', op, a, b }) as const),
    fc.tuple(atar('expr'), atar('expr'), atar('expr')).map(([c, a, b]) => ({ t: 'elige', c, a, b }) as const),
    fc.constantFrom('++' as const, '--' as const).map((op) => ({ t: 'cuenta', n: 'i', op }) as const),
    atar('expr').map((a) => ({ t: 'llama', a }) as const),
  ),
}));

const { orden } = fc.letrec<{ orden: Orden }>((atar) => ({
  orden: fc.oneof(
    { maxDepth: 1, depthSize: 'small' },
    fc
      .tuple(sitio, fc.constantFrom('=', '=', '=', '+=', '-='), expr)
      .map(([en, op, e]) => ({ t: 'pon', en, op, e }) as const),
    fc
      .tuple(sitio, fc.constantFrom('++' as const, '--' as const), fc.boolean())
      .map(([en, op, delante]) => ({ t: 'suma', en, op, delante }) as const),
    fc
      .tuple(
        puntero,
        fc.oneof(
          puntero.map((n) => ({ t: 'ptr', n }) as const),
          sitio.map((de) => ({ t: 'dir', de }) as const),
        ),
      )
      .map(([n, e]) => ({ t: 'apunta', n, e }) as const),
    fc
      .tuple(
        fc.array(fc.constantFrom('', ' ', '1', '0 ', '2: '), { minLength: 1, maxLength: 3 }),
        fc.array(expr, { maxLength: 2 }),
        fc.boolean(),
        fc.constantFrom(0, 0, 3),
        fc.boolean(),
      )
      .map(([textos, es, flujo, ancho, salto]) => {
        const huecos = es.slice(0, textos.length);
        return { t: 'imprime', textos, es: huecos, flujo, ancho, salto } as const;
      }),
    fc
      .tuple(expr, atar('orden'), fc.option(atar('orden')))
      .map(([c, a, b]) => ({ t: 'si', c, a, b }) as const),
  ),
}));

/** Los nodos de una expresión, sin entrar en las órdenes que lleve dentro. */
function* nodos(e: Expr): Generator<Expr> {
  yield e;
  if (e.t === 'casilla') yield* nodos(e.e);
  if (e.t === 'llama') yield* nodos(e.a);
  if (e.t === 'op' || e.t === 'elige') yield* [...nodos(e.a), ...nodos(e.b)];
  if (e.t === 'elige') yield* nodos(e.c);
}

/** C no dice qué pasa si en una misma expresión se lee y se cambia lo mismo. */
function definidas(juntas: readonly Expr[]): boolean {
  const todos = juntas.flatMap((e) => [...nodos(e)]);
  const cambia = todos.filter(({ t }) => t === 'cuenta').length;
  const conI = todos.filter((e) => (e.t === 'var' || e.t === 'cuenta') && e.n === 'i').length;
  // Un puntero podría señalar a la `i`.
  return cambia === 0 || (cambia === 1 && conI === 1 && todos.every(({ t }) => t !== 'sigue'));
}

function definida(orden: Orden): boolean {
  switch (orden.t) {
    case 'pon':
      return definidas([orden.en, orden.e]);
    case 'suma':
      return definidas([orden.en]);
    case 'apunta':
      return orden.e.t === 'ptr' || definidas([orden.e.de]);
    case 'imprime':
      return definidas(orden.es);
    case 'si':
      return definidas([orden.c]) && definida(orden.a) && (orden.b === null || definida(orden.b));
  }
}

const bien = orden.filter(definida);
const conI = { t: 'var', n: 'i' } as const;
const uno = { t: 'num', n: 1 } as const;
const paso = fc.oneof(
  fc.constantFrom<Orden>(
    { t: 'suma', en: conI, op: '++', delante: false },
    { t: 'suma', en: conI, op: '++', delante: true },
  ),
  fc.nat(2).map((n): Orden => {
    const siguiente: Expr = { t: 'op', op: '+', a: { ...conI }, b: { ...uno } };
    return { t: 'pon', en: conI, op: '=', e: { t: 'op', op: '%', a: siguiente, b: { t: 'num', n: n + 2 } } };
  }),
  fc.constant(0).map((): Orden => ({ t: 'pon', en: conI, op: '+=', e: { ...uno } })),
);
const bucle = fc
  .record({
    declara: fc.boolean(),
    desde: fc.nat(2).map((n): Expr => ({ t: 'num', n })),
    tope: fc.integer({ min: 1, max: 3 }),
    paso,
    cuerpo: fc.array(bien, { minLength: 1, maxLength: 2 }),
    enUna: fc.constantFrom('no' as const, 'nunca' as const, 'cada-vuelta' as const, 'cada-cuerpo' as const),
  })
  .map((resto): Renglon => ({ t: 'para', ...resto }));
const renglon = fc.oneof(
  {
    weight: 3,
    arbitrary: fc
      .array(bien, { minLength: 1, maxLength: 3 })
      .map((ordenes): Renglon => ({ t: 'ordenes', ordenes })),
  },
  { weight: 2, arbitrary: bucle },
);

export const programas = fc
  .record({
    renglones: fc.array(renglon, { minLength: 1, maxLength: 4 }),
    valores: fc.array(fc.nat(2), { minLength: 6, maxLength: 6 }),
    alReves: fc.boolean(),
    conBufer: fc.boolean(),
  })
  // Cada número tiene que ser un objeto distinto, para saber dónde está escrito.
  .map(
    ({ renglones, valores, alReves, conBufer }) =>
      new Programa(structuredClone(renglones), valores, { alReves, conBufer }),
  );

/** Lo que afirma el visor y no es verdad, y cuánto afirma. */
export function mentiras(programa: Programa): {
  readonly falsas: readonly string[];
  dichas: number;
  total: number;
} {
  const historia = new Historia(programa.instantes, new Map([['p.c', programa.texto]]));
  const falsas: string[] = [];
  let [dichas, total] = [0, 0];
  const comparar = (que: string, dicho: unknown, cierto: unknown, paso: number): void => {
    dichas++;
    if (JSON.stringify(dicho) === JSON.stringify(cierto)) return;
    const linea = historia.cambios(paso).linea?.numero ?? 1;
    falsas.push(
      `${programa.lineas[linea - 1] ?? ''} · ${que}: dice ${JSON.stringify(dicho)} y es ${JSON.stringify(cierto)}`,
    );
  };
  programa.pasos.forEach((paso, k) => {
    const { escrituras, impresion, devuelto } = historia.cambios(k);
    for (const { id, origen } of escrituras) {
      total++;
      if (origen.clase === 'linea') continue;
      const dicho =
        origen.clase === 'direccion'
          ? { direccion: origen.de }
          : { fuentes: origen.clase === 'fuentes' ? origen.fuentes : [] };
      comparar(id, dicho, paso.escrito.get(id), k);
    }
    total += paso.impresos.length;
    for (const impreso of impresion?.datos ?? []) {
      const { fuentes, texto, lugar } = impreso;
      const cierto = paso.impresos.find(
        (otro) => JSON.stringify(otro) === JSON.stringify({ fuentes, texto, lugar }),
      );
      comparar('impreso', { fuentes, texto, lugar }, cierto ?? paso.impresos, k);
    }
    if (paso.devuelto !== null) {
      total++;
      if (devuelto.length > 0) comparar('devuelto', devuelto, paso.devuelto, k);
    }
  });
  return { falsas, dichas, total };
}
