import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { casos } from '#dominio/compartido/_pruebas/casos.ts';
import { sortear, sortearEntero } from './sorteo.ts';

const semillas = fc.integer({ min: 0, max: 2 ** 32 - 1 });

describe('leyes del sorteo por clave', () => {
  test.prop([semillas, fc.string()])('todo sorteo cae en [0, 1)', (semilla, clave) => {
    const valor = sortear(semilla, clave);
    expect(valor).toBeGreaterThanOrEqual(0);
    expect(valor).toBeLessThan(1);
  });

  test.prop([semillas, fc.string(), fc.integer({ min: -500, max: 500 }), fc.nat(500)])(
    'todo entero respeta su intervalo cerrado',
    (semilla, clave, minimo, amplitud) => {
      const valor = sortearEntero(semilla, clave, minimo, minimo + amplitud);
      expect(Number.isInteger(valor)).toBe(true);
      expect(valor).toBeGreaterThanOrEqual(minimo);
      expect(valor).toBeLessThanOrEqual(minimo + amplitud);
    },
  );

  // Ji cuadrado con 9 grados de libertad. Un sorteo uniforme pasa de 27,88 una vez de cada mil, y con 25
  // muestras por ejecución la prueba fallaría sola cada cuarenta. De 60 no pasa ni una de cada mil millones,
  // y un sorteo sesgado, que deja cajones vacíos o dobles, lo supera por cientos.
  test.prop([semillas, fc.constantFrom('mensaje-', 's', 'clave/', '')], { numRuns: casos(25) })(
    'reparte claves consecutivas por igual entre diez cajones',
    (semilla, prefijo) => {
      const muestras = 5000;
      const cajones = Array.from({ length: 10 }, () => 0);
      for (let numero = 0; numero < muestras; numero += 1) {
        const cajon = Math.floor(sortear(semilla, `${prefijo}${numero}`) * 10);
        cajones[cajon] = (cajones[cajon] ?? 0) + 1;
      }
      const esperado = muestras / 10;
      const ji = cajones.reduce((suma, cuenta) => suma + (cuenta - esperado) ** 2 / esperado, 0);
      expect(ji).toBeLessThan(60);
    },
  );
});
