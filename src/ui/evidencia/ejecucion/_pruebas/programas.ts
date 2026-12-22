/** Programas al azar, y lo que el visor dice de ellos contra lo que pasó de verdad. */
import { fc } from '@fast-check/vitest';
import { PUNTEROS, Programa, VARIABLES } from './verdad.ts';
import type { Bucle, Expr, Orden, Renglon, Sitio, Tipo, Tipos } from './verdad.ts';
import { Historia } from '../cambios.ts';

const puntero = fc.constantFrom(...PUNTEROS);
const enteros = fc.nat(2).map((n) => ({ t: 'num', n }) as const);
const variables = fc.constantFrom(...VARIABLES).map((n) => ({ t: 'var', n }) as const);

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
/** Las órdenes que se pueden escribir con esos números, esos nombres y esas cuentas. */
function gramatica(
  numero: fc.Arbitrary<Expr>,
  nombre: fc.Arbitrary<Sitio>,
  cuentas: readonly string[],
): fc.Arbitrary<Renglon> {
  const { expr, sitio } = fc.letrec<{ expr: Expr; hoja: Expr; sitio: Sitio }>((atar) => ({
    sitio: fc.oneof(
      { weight: 4, arbitrary: nombre },
      { weight: 1, arbitrary: atar('hoja').map((e) => ({ t: 'casilla', e }) as const) },
      { weight: 1, arbitrary: puntero.map((p) => ({ t: 'sigue', p }) as const) },
    ),
    hoja: fc.oneof(numero, nombre),
    expr: fc.oneof(
      { maxDepth: 2, depthSize: 'small' },
      atar('hoja'),
      atar('sitio'),
      fc
        .tuple(fc.constantFrom(...cuentas), atar('expr'), atar('expr'))
        .map(([op, a, b]) => ({ t: 'op', op, a, b }) as const),
      fc
        .tuple(atar('expr'), atar('expr'), atar('expr'))
        .map(([c, a, b]) => ({ t: 'elige', c, a, b }) as const),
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

  const bien = orden.filter(definida);
  const bucle = fc
    .record({
      declara: fc.boolean(),
      desde: fc.nat(2).map((n): Expr => ({ t: 'num', n })),
      tope: fc.integer({ min: 1, max: 3 }),
      paso,
      cuerpo: fc.array(bien, { minLength: 1, maxLength: 2 }),
      enUna: fc.constantFrom('no' as const, 'nunca' as const, 'cada-vuelta' as const, 'cada-cuerpo' as const),
    })
    .map((resto): Bucle => ({ t: 'para', ...resto }));
  return fc.oneof(
    {
      weight: 3,
      arbitrary: fc
        .array(bien, { minLength: 1, maxLength: 3 })
        .map((ordenes): Renglon => ({ t: 'ordenes', ordenes })),
    },
    { weight: 2, arbitrary: bucle },
  );
}

/** Programas con esos renglones y esos tipos de variables. */
function deRenglones(renglon: fc.Arbitrary<Renglon>, tipos: fc.Arbitrary<Tipos>): fc.Arbitrary<Programa> {
  return (
    fc
      .record({
        renglones: fc.array(renglon, { minLength: 1, maxLength: 4 }),
        valores: fc.array(fc.nat(2), { minLength: 6, maxLength: 6 }),
        alReves: fc.boolean(),
        conBufer: fc.boolean(),
        tipos,
      })
      // Cada número tiene que ser un objeto distinto, para saber dónde está escrito.
      .map(({ renglones, valores, ...como }) => new Programa(structuredClone(renglones), valores, como))
  );
}

export const programas = deRenglones(
  gramatica(enteros, variables, ['+', '-', '*', '%', '<', '==', '&&', '||']),
  fc.constant({}),
);

/**
 * Con variables de otros tipos, números `unsigned`, `float` y `double`, y una referencia: lo que da una cuenta, y por
 * dónde va un programa, depende de a qué tipo la lleva C.
 */
const TIPOS: readonly Tipo[] = ['int', 'unsigned int', 'float', 'double'];
const deOtroTipo = fc
  .record({ n: fc.constantFrom(0, 1, 2), mas: fc.constantFrom(0, 0.5, 0.1), tipo: fc.constantFrom(...TIPOS) })
  .map(
    ({ n, mas, tipo }) =>
      ({ t: 'num', n: tipo === 'float' || tipo === 'double' ? n + mas : n, tipo }) as const,
  );
export const mezclas = deRenglones(
  gramatica(
    fc.oneof(enteros, deOtroTipo),
    fc.oneof(
      { weight: 3, arbitrary: variables },
      { weight: 1, arbitrary: fc.constant({ t: 'refe' } as const) },
    ),
    ['+', '-', '*', '/', '%', '<', '<', '==', '&&', '||'],
  ),
  fc.record({
    b: fc.constantFrom(...TIPOS),
    c: fc.constantFrom(...TIPOS),
    r: fc.constantFrom('a' as const, 'b' as const, 'c' as const),
  }),
);

/** Un valor que no sale de ninguna función, con números que coinciden a menudo. */
const sinLlamar: fc.Arbitrary<Expr> = fc.oneof(
  fc.nat(2).map((n) => ({ t: 'num', n }) as const),
  fc.constantFrom(...VARIABLES).map((n) => ({ t: 'var', n }) as const),
  fc.nat(1).map((n) => ({ t: 'casilla', e: { t: 'num', n } }) as const),
  fc.constantFrom('++' as const, '--' as const).map((op) => ({ t: 'cuenta', n: 'i', op }) as const),
);
// Un `2` nuevo cada vez: `verdad.ts` sabe dónde está escrito cada número porque es un objeto distinto.
const llamando = fc
  .boolean()
  .map((conA): Expr => ({ t: 'llama', a: conA ? { t: 'var', n: 'a' } : { t: 'num', n: 2 } }));
/** Una rama llama a la función y la otra no: el paso empieza al volver, y puede dar más vueltas por la otra. */
const dosRamas = fc
  .tuple(llamando, sinLlamar, fc.boolean())
  .map(([una, otra, alReves]): readonly [Expr, Expr] => (alReves ? [otra, una] : [una, otra]));
const queDecide: fc.Arbitrary<Expr> = fc.oneof(
  fc.constantFrom('i' as const, 'a' as const, 'b' as const).map((n) => ({ t: 'var', n }) as const),
  fc.constantFrom('++' as const, '--' as const).map((op) => ({ t: 'cuenta', n: 'i', op }) as const),
);
const destino = fc
  .constantFrom('i' as const, 'a' as const, 'b' as const)
  .map((n) => ({ t: 'var', n }) as const);
const queSeBifurca = fc
  .oneof(
    fc.tuple(queDecide, destino, destino, dosRamas).map(([c, una, otra, [a, b]]): Orden => ({
      t: 'si',
      c,
      a: { t: 'pon', en: una, op: '=', e: a },
      b: { t: 'pon', en: otra, op: '=', e: b },
    })),
    fc
      .tuple(queDecide, destino, llamando)
      .map(([c, en, e]): Orden => ({ t: 'si', c, a: { t: 'pon', en, op: '=', e }, b: null })),
    fc
      .tuple(queDecide, destino, dosRamas)
      .map(([c, en, [a, b]]): Orden => ({ t: 'pon', en, op: '=', e: { t: 'elige', c, a, b } })),
    fc.tuple(queDecide, dosRamas).map(([c, [a, b]]): Orden => ({
      t: 'imprime',
      textos: [''],
      es: [{ t: 'elige', c, a, b }],
      flujo: false,
      ancho: 0,
      salto: true,
    })),
  )
  .filter(definida);
const queCuenta = fc
  .tuple(destino, fc.constantFrom('++' as const, '--' as const))
  .map(([en, op]): Orden => ({ t: 'suma', en, op, delante: false }));

/**
 * Un bucle de una línea en el que cada vuelta puede ir por un camino. En un paso el depurador da varias, y ahí es
 * fácil contar la que no es; en los programas de arriba salen muy pocos.
 */
export const bucles = fc
  .record({
    desde: fc.nat(1).map((n): Expr => ({ t: 'num', n })),
    tope: fc.integer({ min: 2, max: 3 }),
    paso,
    antes: fc.array(queCuenta, { maxLength: 1 }),
    bifurca: queSeBifurca,
    despues: fc.array(queCuenta, { maxLength: 1 }),
    enUna: fc.constantFrom(
      'nunca' as const,
      'nunca' as const,
      'cada-vuelta' as const,
      'cada-cuerpo' as const,
    ),
    valores: fc.array(fc.nat(2), { minLength: 6, maxLength: 6 }),
    alReves: fc.boolean(),
    conBufer: fc.boolean(),
  })
  .map(({ antes, bifurca, despues, valores, alReves, conBufer, ...resto }) => {
    const uno: Bucle = { t: 'para', declara: false, cuerpo: [...antes, bifurca, ...despues], ...resto };
    return new Programa(structuredClone([uno]), valores, { alReves, conBufer });
  });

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
