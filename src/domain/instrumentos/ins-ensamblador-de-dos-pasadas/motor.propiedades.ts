import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { ensamblarEntero, esFallo, recolocar } from './ensamblador.ts';
import { mesaDelEnsamblador } from './instrumento.ts';
import type { Accion } from './motor.ts';

const texto = fc.constantFrom('LOAD cero', 'cero: 0', 'HALT', 'JUMP nadie', 'x: ADD x', 'no vale', '');
const acciones: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 4, arbitrary: fc.constant<Accion>({ tipo: 'sigue' }) },
  fc.record({ tipo: fc.constant('inserta' as const), linea: fc.integer({ min: -1, max: 18 }), texto }),
  fc.record({ tipo: fc.constant('quita' as const), linea: fc.integer({ min: -1, max: 18 }) }),
);

probarAccionesDelLector(mesaDelEnsamblador, acciones);

/** Un programa en el que cada línea tiene su nombre y puede hablar de cualquier otra. */
const programas = fc
  .integer({ min: 1, max: 8 })
  .chain((cuantas) =>
    fc.array(
      fc.oneof(
        fc.integer({ min: 0, max: 255 }).map(String),
        fc
          .tuple(fc.constantFrom('LOAD', 'STORE', 'ADD', 'AND', 'JUMP', 'JZ'), fc.nat({ max: cuantas - 1 }))
          .map(([orden, cual]) => `${orden} ${'abcdefgh'.charAt(cual)}`),
      ),
      { minLength: cuantas, maxLength: cuantas },
    ),
  )
  .map((lineas) => lineas.map((linea, lugar) => `${'abcdefgh'.charAt(lugar)}: ${linea}`));

test.prop([programas, fc.integer({ min: 0, max: 8 })])(
  'cargarlo en otro sitio es lo mismo que ensamblarlo detrás de un hueco',
  (lineas, base) => {
    const suelto = ensamblarEntero(lineas);
    const trasElHueco = ensamblarEntero([...Array.from({ length: base }, () => '0'), ...lineas]);
    if (esFallo(suelto) || esFallo(trasElHueco)) throw new Error('El programa tenía que ensamblarse');
    expect(suelto.map((traducida) => recolocar(traducida, base))).toEqual(
      trasElHueco.slice(base).map(({ numero }) => numero),
    );
  },
);
