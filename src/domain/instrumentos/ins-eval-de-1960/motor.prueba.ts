import { describe, expect, it } from 'vitest';
import { DOS_EQUIS, FF, LLAMA, resultado } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';
import { recorrer } from './piezas.ts';

function historia(configuracion: Partial<Configuracion>) {
  let estado = motor.iniciar({ programa: 'NIL', definiciones: [], regla: 'quien-llama', ...configuracion });
  const textos: string[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    estado = paso.estado;
  }
  return { estado, textos, da: resultado(estado) };
}

describe('lo que da cada programa', () => {
  // Las salidas son las de ejemplos/lisp/eval-de-1960, donde el mismo evaluador está escrito en Python.
  it.each([
    ["'(A B C)", '(A B C)'],
    ["(CAR '(A B C))", 'A'],
    ["(CDR '(A B C))", '(B C)'],
    ["(CONS 'A '(B C))", '(A B C)'],
    ["((LAMBDA (X Y) (CONS (CAR X) Y)) '(A B) '(C D))", '(A C D)'],
    ["((LABEL FF (LAMBDA (X) (COND ((ATOM X) X) (T (FF (CAR X)))))) '((A . B) . C))", 'A'],
    [
      "((LABEL APPEND (LAMBDA (X Y) (COND ((EQ X NIL) Y) (T (CONS (CAR X) (APPEND (CDR X) Y)))))) '(A B) '(C D E))",
      '(A B C D E)',
    ],
    ["((LAMBDA (X) ((LAMBDA (F) ((LAMBDA (X) (F)) 'LLAMA)) '(LAMBDA () X))) 'ESCRIBE)", 'LLAMA'],
  ])('%s', (programa, da) => {
    expect(historia({ programa }).da).toBe(da);
  });

  it.each([
    ['X', 'Se busca `X` hasta el final de la lista, y no está. Aquí se para.'],
    ["(CAR 'B)", 'A `CAR` le llega `B`, que es un átomo y no tiene partes. Aquí se para.'],
    ['((LAMBDA (X) X))', 'La función pide un valor, y no le llega ninguno. Aquí se para.'],
    ["((A B) 'C)", 'Se quiere usar `(A B)` como función, y no lo es. Aquí se para.'],
    ['(QUOTE)', 'A `(QUOTE)` le falta algo dentro. Aquí se para.'],
    [
      "(COND ((EQ 'A 'B) 'C))",
      'No se cumple ninguna de las condiciones, y no hay nada que devolver. Aquí se para.',
    ],
    ['((LABEL F (LAMBDA () (F))))', 'Son demasiados pasos para verlos aquí, y puede que no acabe nunca.'],
    [
      "((LABEL F (LAMBDA (X) (F (CONS X X)))) 'A)",
      'El valor ha crecido tanto que ya no cabe en la página. Aquí se para.',
    ],
  ])('%s se para y dice por qué', (programa, porque) => {
    const { textos, da } = historia({ programa });
    expect(textos.at(-1)).toBe(porque);
    expect(da).toBeNull();
  });
});

it('lo que se cuenta de un paso no pasa de unas páginas, aunque el valor se doble en cada vuelta', () => {
  const { textos } = historia({ programa: "((LABEL F (LAMBDA (X) (F (CONS X X)))) 'A)" });
  expect(textos.length).toBeGreaterThan(20);
  expect(Math.max(...textos.map((texto) => texto.length))).toBeLessThan(3000);
});

describe('las dos listas', () => {
  const con = (regla: Configuracion['regla']) =>
    historia({ programa: DOS_EQUIS, definiciones: [LLAMA], regla });

  it('la función da la X de quien llama, o la de donde se escribió', () => {
    expect(con('quien-llama').da).toBe('DE-QUIEN-LLAMA');
    expect(con('donde-se-escribe').da).toBe('DE-DONDE-SE-ESCRIBE');
  });

  it('cuenta en qué pareja encuentra cada X', () => {
    expect(con('quien-llama').textos.at(-4)).toBe(
      'Se busca `X` y está en la pareja 4, a la primera. Vale `DE-QUIEN-LLAMA`.',
    );
    expect(con('donde-se-escribe').textos.at(-4)).toBe(
      'Se busca `X` y está en la pareja 2, a la primera. Vale `DE-DONDE-SE-ESCRIBE`.',
    );
  });

  it('la pareja que tapa a otra lo dice, y la que no se alcanza también', () => {
    const enElPaso = (regla: Configuracion['regla'], paso: number): Estado => ({
      ...con(regla).estado,
      paso,
    });
    expect(motor.examinar(enElPaso('quien-llama', 9), 'lista/pareja-4')?.explicacion).toBe(
      'Tapa a la 2, que también se llama `X`. Quien busque desde arriba da antes con esta.',
    );
    expect(motor.examinar(enElPaso('donde-se-escribe', 9), 'lista/pareja-4')?.explicacion).toBe(
      'Ahora no se llega a ella, porque se está usando otra lista.',
    );
  });
});

describe('las parejas', () => {
  it('cada llamada de FF añade la suya, y al volver se van', () => {
    const { estado } = historia({ programa: "(FF '((A . B) . C))", definiciones: [FF] });
    const largo = estado.historia.apuntes.map(
      ({ pila }) => [...recorrer(pila.at(-1)?.lista ?? estado.historia.alEmpezar)].length,
    );
    expect(Math.max(...largo)).toBe(5);
    expect(largo.at(-1)).toBe(2);
  });
});

describe('cambiar el programa', () => {
  const inicial = motor.iniciar({ programa: 'T', definiciones: [], regla: 'quien-llama' });

  it('un texto que no se puede leer no cambia nada', () => {
    const { estado, sucesos } = motor.reducir(inicial, { tipo: 'cambia-el-programa', programa: '(A' });
    expect(estado).toBe(inicial);
    expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
      'Se acaba el texto y falta algo. El programa se queda como estaba.',
    ]);
  });

  it('otro programa, u otra regla, empiezan desde el principio', () => {
    const otro = motor.reducir(inicial, { tipo: 'cambia-el-programa', programa: "(car '(a))" }).estado;
    expect([otro.programa, otro.paso]).toEqual(["(CAR '(A))", 0]);
    const otra = motor.reducir(otro, { tipo: 'cambia-la-regla', regla: 'donde-se-escribe' });
    expect(otra.estado.regla).toBe('donde-se-escribe');
    expect(otra.sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
      'Las funciones buscan ahora en la lista que había donde se escribieron. Se empieza otra vez.',
    ]);
  });
});
