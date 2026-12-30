import fc from 'fast-check';
import { expect, test } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { terminar } from '../../laboratorios/nucleo/_pruebas/terminar.ts';
import { candidatosReescritos, laRespuesta } from './instrumento.ts';
import type { Accion } from './instrumento.ts';
import { ALTURAS, FUNCIONES, OPERADORES, responder } from './reescribir.ts';
import type { Pregunta } from './reescribir.ts';

const { motor } = candidatosReescritos;
const cambiar = fc.record({ tipo: fc.constant('cambiar'), funcion: fc.constantFrom(...FUNCIONES) });
probarAccionesDelLector(candidatosReescritos, fc.oneof(fc.constant<Accion>({ tipo: 'seguir' }), cambiar));

const lados = fc.constantFrom(['a', 'b'], ['b', 'a'], ['15', 'b'], ['a', '15'], ['15', 'a']);
const pregunta: fc.Arbitrary<Pregunta> = fc
  .record({ tiene: fc.subarray([...FUNCIONES]), operador: fc.constantFrom(...OPERADORES), lados })
  .map(({ tiene, operador, lados: [izquierda = 'a', derecha = 'b'] }) => ({
    tiene,
    operador,
    izquierda: izquierda === '15' ? '15' : izquierda === 'b' ? 'b' : 'a',
    derecha: derecha === '15' ? '15' : derecha === 'a' ? 'a' : 'b',
  }));

const CUENTAS: Readonly<Record<Pregunta['operador'], (uno: number, otro: number) => boolean>> = {
  '==': (uno, otro) => uno === otro,
  '!=': (uno, otro) => uno !== otro,
  '<': (uno, otro) => uno < otro,
  '<=': (uno, otro) => uno <= otro,
  '>': (uno, otro) => uno > otro,
  '>=': (uno, otro) => uno >= otro,
};

test('la respuesta es la de los números, se escriba como se escriba', () => {
  fc.assert(
    fc.property(pregunta, (una) => {
      const dice = laRespuesta(terminar(motor, motor.iniciar(una)));
      if (dice === null) expect(responder(una)).toBeNull();
      else expect(dice).toBe(CUENTAS[una.operador](ALTURAS[una.izquierda], ALTURAS[una.derecha]));
    }),
  );
});

test('tocar la clase en cualquier momento da lo mismo que haberla escrito así', () => {
  fc.assert(
    fc.property(pregunta, fc.array(cambiar, { maxLength: 5 }), fc.nat(7), (inicial, toques, cuando) => {
      let estado = motor.iniciar(inicial);
      for (let paso = 0; paso < cuando; paso += 1) estado = motor.reducir(estado, { tipo: 'seguir' }).estado;
      for (const toque of toques) estado = motor.reducir(estado, toque).estado;
      expect(laRespuesta(terminar(motor, estado))).toBe(responder(estado.pregunta)?.respuesta ?? null);
    }),
  );
});
