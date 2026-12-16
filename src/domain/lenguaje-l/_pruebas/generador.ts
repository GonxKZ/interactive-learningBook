/**
 * Generador fast-check de programas de L bien tipados para pruebas diferenciales entre el
 * intérprete de árbol, la máquina virtual de pila y la bajada a LLVM IR.
 */
import fc from 'fast-check';

const ENTEROS_BORDE = [
  '0',
  '1',
  '-1',
  '2',
  '-2',
  '7',
  '-7',
  '42',
  '3037000500',
  '9223372036854775807',
  '(-9223372036854775807 - 1)',
] as const;

const REALES_BORDE = [
  '0.0',
  '-0.0',
  '0.1',
  '0.2',
  '1.0',
  '-1.0',
  '2.5',
  '-3.75',
  '1.0e21',
  '1.5e-7',
  '5.0e-324',
  '(1.0 / 0.0)',
  '(-1.0 / 0.0)',
  '(0.0 / 0.0)',
] as const;

const TEXTOS_MUESTRA = ['""', '"hola"', '"raíz"', '"a\\tb"', '"1 + 2"'] as const;

function arbExprEnt(varsEnt: readonly string[], prof: number): fc.Arbitrary<string> {
  const hojas = fc.oneof(
    fc.constantFrom(...ENTEROS_BORDE),
    ...(varsEnt.length > 0 ? [fc.constantFrom(...varsEnt)] : []),
  );
  if (prof <= 0) return hojas;
  const sub = arbExprEnt(varsEnt, prof - 1);
  return fc.oneof(
    hojas,
    fc.tuple(fc.constantFrom('+', '-', '*', '/', '%'), sub, sub).map(([op, a, b]) => `(${a} ${op} ${b})`),
    sub.map((a) => `(-${a})`),
    sub.map((a) => `abs(${a})`),
    fc.tuple(fc.constantFrom('min', 'max'), sub, sub).map(([f, a, b]) => `${f}(${a}, ${b})`),
    arbExprNum(varsEnt, [], prof - 1).map((n) => `ent(${n})`),
  );
}

function arbExprNum(
  varsEnt: readonly string[],
  varsNum: readonly string[],
  prof: number,
): fc.Arbitrary<string> {
  const hojas = fc.oneof(
    fc.constantFrom(...REALES_BORDE),
    ...(varsNum.length > 0 ? [fc.constantFrom(...varsNum)] : []),
  );
  if (prof <= 0) return hojas;
  const sub = arbExprNum(varsEnt, varsNum, prof - 1);
  return fc.oneof(
    hojas,
    fc.tuple(fc.constantFrom('+', '-', '*', '/', '%'), sub, sub).map(([op, a, b]) => `(${a} ${op} ${b})`),
    sub.map((a) => `(-${a})`),
    fc.tuple(fc.constantFrom('raiz', 'suelo', 'abs'), sub).map(([f, a]) => `${f}(${a})`),
    fc.tuple(fc.constantFrom('min', 'max'), sub, sub).map(([f, a, b]) => `${f}(${a}, ${b})`),
    arbExprEnt(varsEnt, prof - 1).map((e) => `num(${e})`),
  );
}

function arbExprBool(
  varsEnt: readonly string[],
  varsNum: readonly string[],
  prof: number,
): fc.Arbitrary<string> {
  const hoja = fc.constantFrom('cierto', 'falso');
  if (prof <= 0) return hoja;
  const subB = arbExprBool(varsEnt, varsNum, prof - 1);
  const subE = arbExprEnt(varsEnt, Math.max(0, prof - 1));
  const subN = arbExprNum(varsEnt, varsNum, Math.max(0, prof - 1));
  return fc.oneof(
    hoja,
    subB.map((b) => `(no ${b})`),
    fc.tuple(fc.constantFrom('y', 'o', '==', '!='), subB, subB).map(([op, a, b]) => `(${a} ${op} ${b})`),
    fc
      .tuple(fc.constantFrom('==', '!=', '<', '<=', '>', '>='), subE, subE)
      .map(([op, a, b]) => `(${a} ${op} ${b})`),
    fc
      .tuple(fc.constantFrom('==', '!=', '<', '<=', '>', '>='), subN, subN)
      .map(([op, a, b]) => `(${a} ${op} ${b})`),
  );
}

function arbExprTexto(varsEnt: readonly string[], varsNum: readonly string[]): fc.Arbitrary<string> {
  return fc.oneof(
    fc.constantFrom(...TEXTOS_MUESTRA),
    arbExprEnt(varsEnt, 1).map((e) => `texto(${e})`),
    arbExprNum(varsEnt, varsNum, 1).map((n) => `texto(${n})`),
    arbExprBool(varsEnt, varsNum, 1).map((b) => `texto(${b})`),
    fc
      .tuple(fc.constantFrom(...TEXTOS_MUESTRA), fc.constantFrom(...TEXTOS_MUESTRA))
      .map(([a, b]) => `(${a} ++ ${b})`),
  );
}

/** Genera programas completos de L bien tipados con estructuras, clausuras, bucles y control de flujo. */
export const arbProgramaBienTipado: fc.Arbitrary<string> = fc
  .record({
    usaClausura: fc.boolean(),
    usaBucle: fc.boolean(),
    usaEstructura: fc.boolean(),
    inicioBucle: fc.integer({ min: -3, max: 3 }),
    finBucle: fc.integer({ min: -2, max: 6 }),
    exprEnt1: arbExprEnt(['x'], 2),
    exprEnt2: arbExprEnt(['x', 'acc'], 1),
    exprNum1: arbExprNum(['x'], ['r'], 2),
    exprBool1: arbExprBool(['x'], ['r'], 2),
    exprTexto1: arbExprTexto(['x'], ['r']),
    valorInicialEnt: fc.constantFrom('0', '1', '-3', '5', '12'),
    valorInicialNum: fc.constantFrom('0.5', '-1.25', '2.0', '0.1'),
    ordenaCamposInverso: fc.boolean(),
  })
  .map((cfg) => {
    const lineas: string[] = [
      'estructura Estado { a: Ent, b: Num, ok: Bool, etiqueta: Texto }',
      'fn aux(n: Ent) -> Ent {',
      '    si n > 0 {',
      '        devuelve n - 1;',
      '    } sino {',
      '        devuelve n;',
      '    }',
      '}',
    ];
    if (cfg.usaClausura) {
      lineas.push(
        'fn fabrica(base: Ent) -> fn(Ent) -> Ent {',
        '    var cuenta = base;',
        '    devuelve fn(paso: Ent) -> Ent {',
        '        cuenta = cuenta + paso;',
        '        devuelve cuenta;',
        '    };',
        '}',
      );
    }
    lineas.push(
      'fn principal() {',
      `    sea x = ${cfg.valorInicialEnt};`,
      `    sea r = ${cfg.valorInicialNum};`,
      '    var acc = 0;',
      `    escribe("ini:" ++ ${cfg.exprTexto1});`,
      `    sea e1 = ${cfg.exprEnt1};`,
      '    escribe("e1:" ++ texto(e1));',
      `    sea n1 = ${cfg.exprNum1};`,
      '    escribe("n1:" ++ texto(n1));',
      `    sea b1 = ${cfg.exprBool1};`,
      '    escribe("b1:" ++ texto(b1));',
    );
    if (cfg.usaEstructura) {
      const lit = cfg.ordenaCamposInverso
        ? 'Estado { etiqueta: "v", ok: b1, b: n1, a: e1 }'
        : 'Estado { a: e1, b: n1, ok: b1, etiqueta: "v" }';
      lineas.push(
        `    sea st = ${lit};`,
        '    sea st2 = st con { a: aux(st.a), ok: no st.ok };',
        '    escribe("st:" ++ texto(st2.a) ++ ":" ++ texto(st2.b) ++ ":" ++ texto(st2.ok) ++ ":" ++ st2.etiqueta);',
      );
    }
    if (cfg.usaBucle) {
      lineas.push(
        `    para i en ${cfg.inicioBucle}..${cfg.finBucle} {`,
        `        acc = acc + i;`,
        `        si i == 0 {`,
        `            escribe("cero:" ++ texto(${cfg.exprEnt2}));`,
        '        }',
        '    }',
        '    escribe("acc:" ++ texto(acc));',
      );
    }
    if (cfg.usaClausura) {
      lineas.push('    sea c = fabrica(x);', '    escribe("cl:" ++ texto(c(1)) ++ "," ++ texto(c(2)));');
    }
    lineas.push('}');
    return lineas.join('\n');
  });

/** Genera reglas bien tipadas sobre `Particula` para pruebas diferenciales del anfitrión «P». */
export const arbReglaParticula: fc.Arbitrary<string> = fc
  .record({
    g: fc.constantFrom('9.8', '0.0', '3.5', '-1.25'),
    rebote: fc.constantFrom('0.9', '0.5', '1.0'),
    umbral: fc.constantFrom('RADIO', '2.0', '0.5'),
    cambiaId: fc.boolean(),
  })
  .map((cfg) =>
    [
      `sea G = ${cfg.g};`,
      `sea REBOTE = ${cfg.rebote};`,
      'regla fuerza(p: Particula, dt: Num) -> Particula {',
      '    devuelve p con { vy: p.vy - G * dt };',
      '}',
      'regla paso(p: Particula, dt: Num) -> Particula {',
      `    sea p1 = p con { x: p.x + p.vx * dt, y: p.y + p.vy * dt, edad: p.edad + 1 };`,
      `    si p1.y < ${cfg.umbral} {`,
      cfg.cambiaId
        ? '        devuelve p1 con { id: p1.id + 1 };'
        : `        devuelve p1 con { y: ${cfg.umbral}, vy: -p1.vy * REBOTE };`,
      '    }',
      '    devuelve p1;',
      '}',
    ].join('\n'),
  );
