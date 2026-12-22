import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { IMPLEMENTACIONES, comprobar } from './_pruebas/implementaciones.ts';
import { programaDe } from './_pruebas/programas-al-azar.ts';
import {
  ejecutar,
  moverParticulas,
  type Condiciones,
  type Implementacion,
  type Particula,
} from './anfitrion.ts';

const cinta = fc.array(fc.nat({ max: 0xffff }), { minLength: 1, maxLength: 400, size: 'max' });
/** Límites pequeños, para que muchos programas los alcancen, y cada uno en un sitio distinto. */
const condiciones: fc.Arbitrary<Condiciones> = fc.record({
  caja: fc.constant({ radio: 1.5, lado: 10 }),
  limites: fc.record({ presupuesto: fc.nat({ max: 400 }), niveles: fc.integer({ min: 20, max: 200 }) }),
});
const real = fc.float({ noDefaultInfinity: false });
const entero = fc.bigInt({ min: -(2n ** 63n), max: 2n ** 63n - 1n });
const particula: fc.Arbitrary<Particula> = fc.record({
  id: entero,
  x: real,
  y: real,
  vx: real,
  vy: real,
  edad: entero,
});

/** Todo lo que se puede observar de un programa: lo que escribe, cómo acaba, lo que gasta y lo que mueve. */
function observar(
  implementacion: Implementacion,
  fuente: string,
  limites: Condiciones,
  p: Particula,
): unknown {
  const comprobado = comprobar(fuente);
  return {
    principal: ejecutar(implementacion, comprobado, limites),
    reglas: moverParticulas(implementacion(comprobado, limites), [p, p], 0.25),
  };
}

describe('todas las maneras de ejecutar L dan lo mismo', () => {
  test.prop([cinta, condiciones, particula])('con programas escritos al azar', (decisiones, limites, p) => {
    const fuente = programaDe(decisiones);
    const [esperado, ...demas] = IMPLEMENTACIONES.map(([, implementacion]) =>
      observar(implementacion, fuente, limites, p),
    );
    for (const otro of demas) expect(otro).toEqual(esperado);
  });
});
