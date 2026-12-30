import fc from 'fast-check';
import { expect, test } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { terminar } from '../../laboratorios/nucleo/_pruebas/terminar.ts';
import { comoAcaba, sobrecarga } from './instrumento.ts';
import type { Accion, Estado } from './instrumento.ts';

const { motor } = sobrecarga;
probarAccionesDelLector(
  sobrecarga,
  fc.oneof(
    fc.constant<Accion>({ tipo: 'seguir' }),
    fc.record({ tipo: fc.constant('quitar'), cual: fc.integer({ min: -1, max: 6 }) }),
  ),
);

const PARAMETROS = [
  'int',
  'long',
  'double',
  'bool',
  'const char*',
  'std::string',
  'int&',
  'const int&',
  'int&&',
  'Metros',
  'T',
  'T*',
  'T&',
  'const T&',
  'T&&',
  '...',
];
const ARGUMENTOS = ["'a'", '7', '2.5', '"hola"', 'n', 'c', '&n'];
const LO_DEMAS = 'struct Metros { Metros(int); };\nint n = 1;\nconst int c = 2;';
const declarar = (parametro: string): string =>
  `${/\bT\b/u.test(parametro) ? 'template <class T> ' : ''}void f(${parametro});`;

const programa = fc.record({
  parametros: fc.uniqueArray(fc.constantFrom(...PARAMETROS), { minLength: 1, maxLength: 5 }),
  argumento: fc.constantFrom(...ARGUMENTOS),
});
const acabar = (parametros: readonly string[], argumento: string): Estado =>
  terminar(
    motor,
    motor.iniciar({
      funciones: [LO_DEMAS, ...parametros.map(declarar)].join('\n'),
      llamada: `f(${argumento});`,
    }),
  );

test('la elegida es la que les gana a todas las demás, y si no hay ninguna así, no se elige', () => {
  fc.assert(
    fc.property(programa, ({ parametros, argumento }) => {
      const estado = acabar(parametros, argumento);
      const { duelos, funciones } = estado.programa;
      // De algunas parejas de tipos el laboratorio no sabe la respuesta, y entonces no hay nada que comprobar.
      fc.pre(funciones.length > 0);
      const valen = funciones.flatMap(({ fallo }, cual) => (fallo === null ? [cual] : []));
      const mejor = valen.find((una) =>
        duelos.filter((duelo) => duelo.una === una || duelo.otra === una).every(({ gana }) => gana === una),
      );
      const como = comoAcaba(estado);
      expect(como?.clase).toBe(valen.length === 0 ? 'ninguna' : mejor === undefined ? 'ambigua' : 'una');
      if (como?.clase === 'una') expect(como.cual).toBe(mejor);
    }),
  );
});

test('da lo mismo en qué orden se escriban', () => {
  fc.assert(
    fc.property(programa, ({ parametros, argumento }) => {
      const firmaDe = (orden: readonly string[]) => {
        const como = comoAcaba(acabar(orden, argumento));
        return como?.clase === 'una' ? como.firma : como?.clase;
      };
      expect(firmaDe(parametros.toReversed())).toBe(firmaDe(parametros));
    }),
  );
});
