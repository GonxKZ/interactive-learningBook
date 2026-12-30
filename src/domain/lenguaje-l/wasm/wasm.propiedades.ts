import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { instanciar } from '../../../ui/lenguaje-l/instanciar-wasm.ts';
import { comprobar } from '../_pruebas/implementaciones.ts';
import { programaDe } from '../_pruebas/programas-al-azar.ts';
import { moverParticulas, redondear, type Condiciones, type Particula } from '../anfitrion.ts';
import { interpretar } from '../interprete.ts';
import { abrirCaja, type Avance, type CajaEnMarcha } from './ejecutar-wasm.ts';
import { conSigno, sinSigno } from './ensamblador.ts';

/** Lee un número en LEB128 como dice la especificación de WebAssembly. */
function leer(bytes: readonly number[], conSuSigno: boolean): bigint {
  let numero = 0n;
  for (const [lugar, byte] of bytes.entries()) numero |= BigInt(byte & 0x7f) << BigInt(7 * lugar);
  return conSuSigno ? BigInt.asIntN(7 * bytes.length, numero) : numero;
}
const seguido = (bytes: readonly number[]): boolean =>
  bytes.every((byte, lugar) => byte >= 0x80 === lugar < bytes.length - 1);

describe('los números en LEB128', () => {
  test.prop([fc.nat()])('sin signo', (numero) => {
    const bytes = Array.from(sinSigno(numero));
    expect(leer(bytes, false)).toBe(BigInt(numero));
    expect(seguido(bytes)).toBe(true);
    expect(bytes).toHaveLength(Math.max(1, Math.ceil(numero.toString(2).length / 7)));
  });

  test.prop([fc.bigInt({ min: -(2n ** 63n), max: 2n ** 63n - 1n })])('con signo', (numero) => {
    const bytes = Array.from(conSigno(numero));
    expect(leer(bytes, true)).toBe(numero);
    expect(seguido(bytes)).toBe(true);
    const bits = (numero < 0n ? -numero - 1n : numero).toString(2).replace(/^0$/u, '').length + 1;
    expect(bytes).toHaveLength(Math.ceil(bits / 7));
  });
});

const cinta = fc.array(fc.nat({ max: 0xffff }), { minLength: 1, maxLength: 400, size: 'max' });
const condiciones: fc.Arbitrary<Condiciones> = fc.record({
  caja: fc.constant({ radio: 1.5, lado: 10 }),
  limites: fc.record({ presupuesto: fc.nat({ max: 400 }), niveles: fc.integer({ min: 20, max: 200 }) }),
});
const real = fc.float({ noDefaultInfinity: false });
const entero = fc.bigInt({ min: -(2n ** 63n), max: 2n ** 63n - 1n });
const particulas: fc.Arbitrary<readonly Particula[]> = fc.array(
  fc.record({ id: entero, x: real, y: real, vx: real, vy: real, edad: entero }).map(redondear),
  { maxLength: 5 },
);

/** Mueve todas una vez, en tantas llamadas como haga falta. */
function mover(caja: CajaEnMarcha, tope: number): Omit<Avance, 'acabado'> {
  const avances: Avance[] = [];
  do avances.push(caja.avanzar(0.25, tope));
  while (avances.at(-1)?.acabado === false);
  return {
    salida: avances.flatMap(({ salida }) => salida),
    fallos: avances.flatMap(({ fallos }) => fallos),
    gastado: avances.reduce((suma, { gastado }) => suma + gastado, 0),
  };
}

describe('una caja con muchas partículas', () => {
  test.prop([cinta, condiciones, particulas, fc.integer({ min: 1, max: 1000 })])(
    'las mueve igual que el intérprete, las pare donde las pare',
    (decisiones, limites, iniciales, tope) => {
      const comprobado = comprobar(programaDe(decisiones));
      const programa = interpretar(comprobado, limites);
      const caja = abrirCaja(instanciar, comprobado, iniciales, limites);
      expect(caja.inicio).toEqual(programa.inicio);
      let actuales = iniciales;
      for (let paso = 0; paso < 3; paso += 1) {
        const { particulas: movidas, ...resto } = moverParticulas(programa, actuales, 0.25);
        expect(mover(caja, tope)).toEqual(resto);
        expect(iniciales.map((_, cual) => caja.leer(cual))).toEqual(movidas);
        actuales = movidas;
      }
    },
  );
});
