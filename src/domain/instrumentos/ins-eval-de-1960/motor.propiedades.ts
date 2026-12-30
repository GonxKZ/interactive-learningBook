import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { calcular, comoExpresion } from './evaluador.ts';
import type { Historia } from './evaluador.ts';
import { cons, escribir, iguales, leer, lista, seLee } from './expresion.ts';
import type { Expresion } from './expresion.ts';
import { mesaDelEval } from './instrumento.ts';
import type { Accion } from './motor.ts';

const programa = fc.constantFrom(
  "(CAR '(A B))",
  '(FF X',
  "((LAMBDA (X) (EQ X 'A)) 'A)",
  "((LAMBDA (F) (F)) (FUNCTION (LAMBDA () 'A)))",
  '((LABEL F (LAMBDA () (F))))',
  'NADIE',
  '',
);
const acciones: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 6, arbitrary: fc.constant<Accion>({ tipo: 'sigue' }) },
  fc.record({ tipo: fc.constant('cambia-el-programa' as const), programa }),
  fc.record({
    tipo: fc.constant('cambia-la-regla' as const),
    regla: fc.constantFrom('quien-llama' as const, 'donde-se-escribe' as const),
  }),
);

probarAccionesDelLector(mesaDelEval, acciones);

const atomo = fc.constantFrom('A', 'B', 'X', 'NIL', 'QUOTE', '7');
const { expresion } = fc.letrec<{ expresion: Expresion }>((atar) => ({
  expresion: fc.oneof(
    { maxDepth: 5 },
    atomo,
    fc.tuple(atar('expresion'), atar('expresion')).map(([car, cdr]) => cons(car, cdr)),
  ),
}));

test.prop([expresion])('lo que se escribe se vuelve a leer igual', (e) => {
  const otra = leer(escribir(e));
  expect(seLee(otra) && iguales(otra, e)).toBe(true);
});

const da = ({ apuntes }: Historia): string => {
  const final = apuntes.at(-1);
  if (final?.hecho.tipo === 'falla') return final.hecho.fallo.tipo;
  const valor = final?.ultimo ?? null;
  return valor === null ? '' : escribir(comoExpresion(valor));
};

test.prop([expresion, expresion])('CAR y CDR deshacen un CONS', (a, d) => {
  const par = lista('CONS', lista('QUOTE', a), lista('QUOTE', d));
  const con = (orden: string): string => da(calcular(lista(orden, par), [], 'quien-llama', ''));
  expect([con('CAR'), con('CDR')]).toEqual([escribir(a), escribir(d)]);
});

test.prop([fc.constantFrom('X', 'Y'), fc.constantFrom('X', 'Y'), fc.constantFrom('X', 'Y')])(
  'si ningún nombre se repite, da igual en qué lista se busque',
  (deFuera, deLlama, libre) => {
    fc.pre(libre === deFuera);
    const programaDe = `((LAMBDA (${deFuera}) (LLAMA (FUNCTION (LAMBDA () ${libre})) 'DENTRO)) 'FUERA)`;
    const leido = leer(programaDe);
    if (!seLee(leido)) throw new Error(leido.porque);
    const definiciones = [{ nombre: 'LLAMA', funcion: `(LAMBDA (F ${deLlama}) (F))` }];
    const [una, otra] = (['quien-llama', 'donde-se-escribe'] as const).map((regla) =>
      da(calcular(leido, definiciones, regla, programaDe)),
    );
    expect(otra).toBe('FUERA');
    expect(una === otra).toBe(deLlama !== deFuera);
  },
);
