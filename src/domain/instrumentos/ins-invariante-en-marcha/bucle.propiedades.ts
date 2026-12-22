import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import type { Configuracion, Ejecucion, IdCuerpo, IdGuarda } from './bucle.ts';
import { darVuelta, empezar, TOPE_DE_VUELTAS } from './bucle.ts';

/** El máximo común divisor por la definición, probando todos los números. */
function mayorDivisorComun(a: number, b: number): number {
  for (let d = Math.max(a, b); d > 1; d -= 1) if (a % d === 0 && b % d === 0) return d;
  return 1;
}

function hastaElFinal(configuracion: Configuracion): Ejecucion {
  let ejecucion = empezar(configuracion);
  while (ejecucion.fin === null) ejecucion = darVuelta(ejecucion);
  return ejecucion;
}

const entre = (minimo: number, maximo: number): fc.Arbitrary<number> =>
  fc.integer({ min: minimo, max: maximo });
const cuerpos = fc.constantFrom<IdCuerpo>(
  'resto',
  'restas',
  'intercambio',
  'igual',
  'suma',
  'resta-uno',
  'cociente',
);
const guardas = fc.constantFrom<IdGuarda>('b-distinto-de-cero', 'a-distinto-de-b');
const configuraciones: fc.Arbitrary<Configuracion> = fc.record({
  a: entre(0, 300),
  b: entre(0, 300),
  cuerpo: cuerpos,
  guarda: guardas,
});

describe('leyes del bucle', () => {
  test.prop([entre(1, 2000), entre(0, 2000)])('con restos da el máximo común divisor', (a, b) => {
    expect(hastaElFinal({ a, b, cuerpo: 'resto', guarda: 'b-distinto-de-cero' }).fin).toEqual({
      tipo: 'sale',
      respuesta: mayorDivisorComun(a, b),
      veredicto: 'buena',
    });
  });

  test.prop([entre(1, 60), entre(1, 60)])('con restas y números positivos, también', (a, b) => {
    expect(hastaElFinal({ a, b, cuerpo: 'restas', guarda: 'a-distinto-de-b' }).fin).toMatchObject({
      respuesta: mayorDivisorComun(a, b),
      veredicto: 'buena',
    });
  });

  test.prop([configuraciones])('acaba siempre de decir algo antes del tope', (configuracion) => {
    const { vueltas, fin } = hastaElFinal(configuracion);
    expect(vueltas.length).toBeLessThanOrEqual(TOPE_DE_VUELTAS);
    if (fin?.tipo === 'tope') expect(vueltas).toHaveLength(TOPE_DE_VUELTAS);
  });

  test.prop([configuraciones])(
    'si el invariante aguanta todas las vueltas, no contesta mal',
    (configuracion) => {
      const { vueltas, fin } = hastaElFinal(configuracion);
      fc.pre(vueltas.every(({ invariante }) => invariante) && fin?.tipo === 'sale');
      expect(fin).not.toMatchObject({ veredicto: 'mala' });
    },
  );

  test.prop([configuraciones])(
    'si la variante baja en todas las vueltas, no repite ningún estado',
    (configuracion) => {
      const { vueltas, fin } = hastaElFinal(configuracion);
      fc.pre(vueltas.every(({ variante }) => variante.baja));
      expect(fin?.tipo).not.toBe('se-repite');
    },
  );

  test.prop([configuraciones])('cada vuelta empieza donde acabó la anterior', (configuracion) => {
    const { inicial, vueltas, actual } = hastaElFinal(configuracion);
    const llegadas = [inicial, ...vueltas.map(({ despues }) => despues)];
    expect(vueltas.map(({ antes }) => antes)).toEqual(llegadas.slice(0, -1));
    expect(actual).toEqual(llegadas.at(-1));
  });
});
