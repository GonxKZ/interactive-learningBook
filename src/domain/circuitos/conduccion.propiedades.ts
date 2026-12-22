import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { casos } from '#dominio/compartido/_pruebas/casos.ts';
import { asentar, gastaEnReposo, sinTension, TENSIONES, type Lecturas } from './conduccion.ts';
import { aplanar, defectosDeTablero, terminalesDe, type Cable, type Tablero } from './red.ts';

const CONTRARIA: Readonly<Record<string, string>> = {
  nmos: 'pmos',
  pmos: 'nmos',
  trabajo: 'reposo',
  reposo: 'trabajo',
  vdd: 'gnd',
  gnd: 'vdd',
};
const contraria = (nombre: string): string => CONTRARIA[nombre] ?? nombre;

/** Tableros al azar, con sentido o sin él: hasta cinco interruptores y diez cables entre lo que haya. */
const circuitos: fc.Arbitrary<Tablero> = fc
  .array(fc.constantFrom('nmos', 'pmos', 'trabajo', 'reposo', 'resistencia'), { minLength: 1, maxLength: 5 })
  .chain((clases) => {
    const terminales = [
      'vdd',
      'gnd',
      'a',
      'b',
      's',
      ...clases.flatMap((clase, i) => terminalesDe(clase, {}).map((terminal) => `q${i}/${terminal}`)),
    ];
    const cable = fc.tuple(fc.constantFrom(...terminales), fc.constantFrom(...terminales));
    return fc.array(cable, { maxLength: 10 }).map((cables): Tablero => ({
      entradas: ['a', 'b'],
      salidas: ['s'],
      piezas: clases.map((clase, i) => ({ id: `q${i}`, clase, en: [i, 0] })),
      cables,
    }));
  })
  .filter((tablero) => defectosDeTablero(tablero, {}).length === 0);

const tension = fc.integer({ min: 0, max: TENSIONES.vdd });

/** El mismo circuito visto en un espejo: cada pieza por su contraria y la alimentación por tierra. */
const espejo = (tablero: Tablero): Tablero => ({
  ...tablero,
  piezas: tablero.piezas.map((pieza) => ({ ...pieza, clase: contraria(pieza.clase) })),
  cables: tablero.cables.map(([uno, otro]): Cable => [contraria(uno), contraria(otro)]),
});

const seguir = (tablero: Tablero, a: number, b: number): readonly [Lecturas, ReturnType<typeof aplanar>] => {
  const red = aplanar(tablero, {});
  return [asentar(red, { a, b }, sinTension(red, { a, b }), 12).lecturas, red];
};

describe('cualquier circuito de interruptores', () => {
  test.prop([circuitos, tension, tension])(
    'nunca pasa de la alimentación ni baja de tierra',
    (tablero, a, b) => {
      for (const { mv, estado } of Object.values(seguir(tablero, a, b)[0])) {
        if (mv !== null) {
          expect(mv).toBeGreaterThanOrEqual(0);
          expect(mv).toBeLessThanOrEqual(TENSIONES.vdd);
        }
        if (estado === 'en-corto') expect(mv).toBeNull();
      }
    },
  );

  test.prop([circuitos, tension, tension], { numRuns: casos(400) })(
    'en el espejo hace lo mismo con las tensiones al revés',
    (tablero, a, b) => {
      // Justo en medio de la alimentación, una entrada no está más cerca de un lado que del otro.
      fc.pre(a * 2 !== TENSIONES.vdd && b * 2 !== TENSIONES.vdd);
      const [lecturas, red] = seguir(tablero, a, b);
      const [reflejadas, redReflejada] = seguir(espejo(tablero), TENSIONES.vdd - a, TENSIONES.vdd - b);
      for (const terminal of Object.keys(red.nodoDe)) {
        const una = lecturas[red.nodoDe[terminal] ?? ''];
        const otra = reflejadas[redReflejada.nodoDe[contraria(terminal)] ?? ''];
        expect(otra).toEqual({
          mv: una?.mv === null || una === undefined ? null : TENSIONES.vdd - una.mv,
          estado: una?.estado,
        });
      }
    },
  );

  test.prop([circuitos, tension, tension])(
    'si en algún punto hay un corto, pasa corriente aunque nada cambie',
    (tablero, a, b) => {
      // Un mando puede ir unido a la alimentación o a tierra, pero no una entrada: ya sería otra pila.
      fc.pre(tablero.cables.every((cable) => !cable.some((extremo) => extremo === 'a' || extremo === 'b')));
      const [lecturas, red] = seguir(tablero, a, b);
      const enCorto = Object.values(lecturas).some(({ estado }) => estado === 'en-corto');
      if (enCorto) expect(gastaEnReposo(red, lecturas)).toBe(true);
    },
  );

  test.prop([circuitos, tension, tension])(
    'si se ha quedado quieto, otro paso no cambia nada',
    (tablero, a, b) => {
      const red = aplanar(tablero, {});
      const primero = asentar(red, { a, b }, sinTension(red, { a, b }), 12);
      fc.pre(primero.estable);
      expect(asentar(red, { a, b }, primero.lecturas, 1)).toEqual({ ...primero, pasos: 0 });
    },
  );
});
