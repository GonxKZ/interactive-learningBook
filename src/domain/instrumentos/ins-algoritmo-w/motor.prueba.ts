import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { ejecutar } from './ejecuta.ts';
import { letrasDe, motor, resultadoDe, tipoDe } from './motor.ts';
import type { Estado } from './motor.ts';
import { PIEZAS_COMO_MUCHO, dentroDe, escribir, leer, partirPor } from './programa.ts';
import type { Nodo } from './programa.ts';
import { entero, escribirTipo } from './tipos.ts';
import { recorrer } from './traza.ts';

function historia(programa: string, restriccion = true) {
  let estado: Estado = motor.iniciar({ programa, restriccion });
  const textos: string[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    estado = paso.estado;
  }
  return { estado, textos };
}

const LA_CAJA = 'let r = ref (fn x => x) in (r := (fn n => n + 1), (!r) true)';

describe('el tipo que se encuentra', () => {
  it.each([
    ['fn f => fn g => fn x => f (g x)', "('a -> 'b) -> ('c -> 'a) -> 'c -> 'b"],
    ['fn f => fn x => f (f x)', "('a -> 'a) -> 'a -> 'a"],
    ['fn x => x + 1', 'int -> int'],
    ['1 + 2 + 3', 'int'],
    ['let id = fn x => x in (id 1, id true)', 'int * bool'],
    ['let i = fn x => x in i i', "'a -> 'a"],
    ['fn x => let y = x in (y, y)', "'a -> 'a * 'a"],
    ['fn x => let f = fn y => (y, x) in (f 2, f true)', "'a -> (int * 'a) * (bool * 'a)"],
    ['fn x => fn y => x', "'a -> 'b -> 'a"],
    ['ref (fn x => x)', "('a -> 'a) ref"],
    ['fn c => !c + 1', 'int ref -> int'],
    ['fn c => fn v => c := (v, v)', "('a * 'a) ref -> 'a -> 'a * 'a"],
    ['let x = 1 in let x = true in x', 'bool'],
  ])('%s', (programa, tipo) => {
    expect(tipoDe(historia(programa).estado)).toBe(`\`${tipo}\``);
  });

  it.each([
    'fn x => x x',
    'fn f => (f 1, f true)',
    'fn f => fn g => (f g, g f)',
    'fn f => f (fn x => f)',
    '1 + true',
    '1 2',
    LA_CAJA,
  ])('%s no tiene', (programa) => {
    const { estado } = historia(programa);
    expect(tipoDe(estado)).toBeNull();
    expect(letrasDe(estado)).toBeNull();
    expect(motor.examinar(estado, 'tipo')?.valor).toBe('no tiene');
  });
});

const arbolDe = (programa: string): Nodo => {
  const lectura = leer(programa);
  if (!lectura.bien) throw new Error(lectura.motivo);
  return lectura.arbol;
};
const todos = (nodo: Nodo): readonly Nodo[] => [nodo, ...dentroDe(nodo).flatMap(todos)];
/** Un signo se escribe con la operación, y no por su cuenta. */
const esSigno = (nodo: Nodo): boolean => nodo.clase === 'nombre' && ['+', ':=', '!'].includes(nodo.cual);

describe('cada trozo del programa', () => {
  it.each(['fn f => fn g => fn x => f (g x)', LA_CAJA, '1 + 2 + 3', 'fn c => c := !c + 1'])(
    'se encuentra en %s, con lo de delante y lo de detrás',
    (programa) => {
      const arbol = arbolDe(programa);
      for (const nodo of todos(arbol)) {
        const [antes, suyo, detras] = partirPor(arbol, nodo.numero);
        expect(suyo).toBe(esSigno(nodo) ? '' : escribir(nodo));
        expect(antes + suyo + detras).toBe(escribir(arbol));
      }
    },
  );

  it('si no hay ninguno con ese número, el programa va entero delante', () => {
    expect(partirPor(arbolDe('f 1'.replace('f', '(fn x => x)')), 99)).toEqual(['(fn x => x) 1', '', '']);
  });

  it('tiene su tipo desde que se pasa por él', () => {
    const arbol = arbolDe('fn f => fn x => f (f x)');
    const pasos = recorrer(arbol, true);
    const tipos = (cual: number): readonly string[] => {
      const { tipos: suyos, sabido } = pasos[cual] ?? { tipos: new Map(), sabido: [] };
      return todos(arbol).map(({ numero }) => {
        const suyo = suyos.get(numero);
        return suyo === undefined ? '' : escribirTipo(entero(suyo, sabido));
      });
    };
    // fn f, fn x, f (f x), f, f x, f, x
    expect(tipos(2)).toEqual(['', '', '', 't2 -> t3', 't3', 't2 -> t3', 't2']);
    expect(tipos(4)).toEqual([
      '(t4 -> t4) -> t4 -> t4',
      't4 -> t4',
      't4',
      't4 -> t4',
      't4',
      't4 -> t4',
      't4',
    ]);
  });
});

describe('lo que cuenta', () => {
  it('sigue la composición hasta el final', () => {
    expect(historia('fn f => fn g => fn x => f (g x)').textos).toEqual([
      'De `f` no se sabe nada, y se le pone una letra nueva, `t1`.',
      'De `g` no se sabe nada, y se le pone una letra nueva, `t2`.',
      'De `x` no se sabe nada, y se le pone una letra nueva, `t3`.',
      'Por `g x`, `t2` tiene que ser `t3 -> t4`. Sale que `t2` es `t3 -> t4`.',
      'Por `f (g x)`, `t1` tiene que ser `t4 -> t5`. Sale que `t1` es `t4 -> t5`.',
      "No quedan llamadas. El programa es `('a -> 'b) -> ('c -> 'a) -> 'c -> 'b`.",
      'Se ejecuta sin mirar los tipos. Da una función.',
    ]);
  });

  it('dice por qué una letra queda libre o no', () => {
    expect(historia('let id = fn x => x in id').textos).toContain(
      '`id` es `t1 -> t1`. Nadie más va a hablar de `t1`, y se deja libre para copiarla en cada uso.',
    );
    expect(historia('fn x => let y = x in y').textos).toContain(
      '`y` es `t1`. `t1` es también de algo de fuera, así que no se puede copiar.',
    );
    expect(historia(LA_CAJA).textos).toContain(
      '`r` es `(t2 -> t2) ref`. Lo que se nombra no es un valor, porque al ejecutarlo se hace una llamada. `t2` no queda libre.',
    );
    expect(historia('let n = 1 in n').textos).toContain('`n` es `int`. No le queda ninguna letra.');
  });

  it('dice por qué no puede ser', () => {
    expect(historia('fn x => x x').textos).toContain(
      'Por `x x`, `t1` tiene que ser `t1 -> t2`. No puede ser: `t1` tendría que ser `t1 -> t2`, y se contiene a sí misma.',
    );
    expect(historia('1 2').textos).toEqual([
      'Por `1 2`, `int` tiene que ser `int -> t1`. No puede ser: `int` no puede ser `int -> t1`.',
      'Se ejecuta sin mirar los tipos. Sale mal, porque se ha llamado a 1 como si fuera una función.',
    ]);
  });
});

describe('al ejecutarlo', () => {
  it('el rechazado que iba bien se dice', () => {
    expect(historia('(fn f => (f 1, f true)) (fn x => x)').textos.at(-1)).toBe(
      'Se ejecuta sin mirar los tipos. Da (1, true). Se ha rechazado un programa que iba bien.',
    );
  });

  it('sin la restricción se acepta uno que sale mal', () => {
    const { estado, textos } = historia(LA_CAJA, false);
    expect(tipoDe(estado)).toBe('`(int -> int) * bool`');
    expect(resultadoDe(estado)).toEqual({
      clase: 'mal',
      motivo: 'se ha sumado true, que no es un entero',
    });
    expect(textos.at(-1)).toContain('Se había aceptado, y no se debía.');
  });

  it('primero se suma y después se guarda', () => {
    expect(resultadoDe(historia('let r = ref 1 in (r := !r + 1, !r)').estado)).toEqual({
      clase: 'bien',
      escribe: '(2, 2)',
    });
  });

  it('un programa con tipo puede no acabar', () => {
    const { estado } = historia('let r = ref (fn x => x) in let f = fn n => (!r) n in (r := f, f 1)');
    expect(tipoDe(estado)).not.toBeNull();
    expect(resultadoDe(estado)).toEqual({ clase: 'no-acaba' });
  });
});

describe('leer lo que se escribe', () => {
  it.each([
    ['', 'No hay nada escrito.'],
    ['f 1', 'Nadie ha dicho qué es `f`.'],
    ['fn => 1', 'Aquí va un nombre y hay «=>».'],
    ['fn x =>', 'Se acaba antes de tiempo.'],
    ['fn x x', 'Aquí va «=>» y hay «x».'],
    ['(1, 2', 'Se acaba y falta «)».'],
    ['1 )', 'Sobra desde «)».'],
    ['1 - 2', 'Aquí no se usa «-».'],
    ['let in = 1 in 2', 'Aquí va un nombre y hay «in».'],
    ['1 '.repeat(100), 'Es demasiado largo. Caben 160 letras.'],
    ['1 '.repeat(40), `Es demasiado largo para seguirlo paso a paso. Caben ${PIEZAS_COMO_MUCHO} piezas.`],
  ])('«%s» no se entiende', (programa, motivo) => {
    const { estado } = historia('1');
    expect(motor.reducir(estado, { tipo: 'escribe', programa })).toEqual({
      estado,
      sucesos: [{ tipo: 'no-se-entiende', motivo }],
    });
  });

  it.each([
    LA_CAJA,
    'fn x => x + (1 + x)',
    '(fn x => x) (fn y => y 1)',
    '(1 + 2, !(ref 3))',
    'fn c => !c + 1',
    'fn r => r := !r + 1',
    'fn r => (r := 1) + 2',
    'fn r => 1 + (r := 2)',
    'fn r => fn s => r := (s := 1)',
    '(!(ref (fn x => x))) 1',
  ])('%s se escribe igual', (programa) => {
    const lectura = leer(programa);
    expect(lectura.bien && escribir(lectura.arbol)).toBe(programa);
  });
});

describe('lo que se puede cambiar', () => {
  it('escribir otro empieza de nuevo', () => {
    const { estado } = historia('1');
    const otro = motor.reducir(estado, { tipo: 'escribe', programa: 'fn   x=>x' });
    expect(otro.estado).toEqual({ programa: 'fn   x=>x', restriccion: true, hechos: 0 });
    expect(otro.sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual(['Se empieza con `fn x => x`.']);
  });

  it('quitar la restricción repite el mismo programa', () => {
    const { estado } = historia(LA_CAJA);
    const sin = motor.reducir(estado, { tipo: 'cambia-la-restriccion' }).estado;
    expect(sin).toEqual({ programa: LA_CAJA, restriccion: false, hechos: 0 });
    expect(motor.reducir(sin, { tipo: 'cambia-la-restriccion' }).estado.restriccion).toBe(true);
  });

  it('acabado, no hace nada más', () => {
    const { estado } = historia('1');
    expect(motor.reducir(estado, { tipo: 'sigue' })).toEqual({ estado, sucesos: [{ tipo: 'ya-esta' }] });
  });
});

/** Programas al azar, casi todos sin tipo. */
const { programa: ALGUNO } = fc.letrec<{ programa: string }>((entre) => ({
  programa: fc.oneof(
    { maxDepth: 4, withCrossShrink: true },
    fc.constantFrom('1', 'true', 'x', 'f'),
    entre('programa').map((cuerpo) => `(fn x => ${cuerpo})`),
    entre('programa').map((cuerpo) => `(fn f => ${cuerpo})`),
    fc.tuple(entre('programa'), entre('programa')).map(([uno, otro]) => `(${uno} ${otro})`),
    fc.tuple(entre('programa'), entre('programa')).map(([uno, otro]) => `(${uno}, ${otro})`),
    fc.tuple(entre('programa'), entre('programa')).map(([uno, otro]) => `(${uno} + ${otro})`),
    fc.tuple(entre('programa'), entre('programa')).map(([uno, otro]) => `(let f = ${uno} in ${otro})`),
    fc.tuple(entre('programa'), entre('programa')).map(([uno, otro]) => `(let x = ref ${uno} in ${otro})`),
    fc.tuple(entre('programa'), entre('programa')).map(([uno, otro]) => `(${uno} := ${otro})`),
    entre('programa').map((dentro) => `(!${dentro})`),
  ),
}));

describe('lo que demostró Milner', () => {
  it('un programa con tipo no sale mal', () => {
    fc.assert(
      fc.property(ALGUNO, (cuerpo) => {
        const programa = `let f = fn x => x in let x = 1 in ${cuerpo}`;
        const lectura = leer(programa);
        if (!lectura.bien) return;
        const conTipo = recorrer(lectura.arbol, true).at(-1)?.tipo === 'acaba';
        if (conTipo) expect(ejecutar(lectura.arbol).clase).not.toBe('mal');
      }),
      { numRuns: 2000 },
    );
  });
});
