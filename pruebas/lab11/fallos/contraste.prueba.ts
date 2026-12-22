/**
 * El motor frente a la teoría de colas. Los resultados guardados salen de `generar.ts`; aquí se comprueba que
 * concuerdan con las fórmulas y se repite una versión corta, por si el motor cambia y nadie vuelve a medir.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { COLAS, SEMILLA, exacto, medirCola } from './colas.ts';
import type { Medida } from './colas.ts';
import { LECCIONES, hacerBalance } from './lecciones.ts';

const medida = z.object({ media: z.number(), error: z.number() });
const resultados = z
  .object({
    semilla: z.literal(SEMILLA),
    repeticiones: z.number().min(100),
    medir: z.number().min(20_000),
    colas: z.array(
      z.object({
        nombre: z.string(),
        medido: z.object({ dentro: medida, rechazados: medida, peorLittle: z.number() }),
      }),
    ),
    semillasPorLeccion: z.number().min(500),
    lecciones: z.array(
      z.object({ escena: z.string(), dice: z.string(), seCumple: z.number(), alReves: z.number() }),
    ),
  })
  .parse(JSON.parse(readFileSync(new URL('resultados.json', import.meta.url), 'utf8')));

/** Un intervalo de confianza del 99,9 %: con muchas repeticiones, 3,29 errores típicos a cada lado. */
const AL_999 = 3.29;
const dentroDelIntervalo = ({ media, error }: Medida, valor: number): boolean =>
  Math.abs(media - valor) <= AL_999 * error;

describe('la longitud de la cola frente a la teoría', () => {
  it('están todas las colas que se miden', () => {
    expect(resultados.colas.map(({ nombre }) => nombre)).toEqual(COLAS.map(({ nombre }) => nombre));
  });

  it.each(COLAS)('$nombre: los que hay dentro y los que se quedan fuera', (cola) => {
    const suya = resultados.colas.find(({ nombre }) => nombre === cola.nombre);
    const teoria = exacto(cola);
    expect(suya).toBeDefined();
    if (suya === undefined) return;
    expect(dentroDelIntervalo(suya.medido.dentro, teoria.dentro)).toBe(true);
    expect(dentroDelIntervalo(suya.medido.rechazados, teoria.rechazados)).toBe(true);
    // Un intervalo enorme lo cumple cualquiera: la medida tiene que ser además precisa.
    expect(suya.medido.dentro.error / teoria.dentro).toBeLessThan(0.02);
    expect(suya.medido.peorLittle).toBe(0);
  });

  it('las desviaciones no van todas hacia el mismo lado, como harían si el motor tuviera un sesgo', () => {
    const lados = COLAS.map((cola) => {
      const suya = resultados.colas.find(({ nombre }) => nombre === cola.nombre);
      return Math.sign((suya?.medido.dentro.media ?? 0) - exacto(cola).dentro);
    });
    expect(lados).toContain(1);
    expect(lados).toContain(-1);
  });
});

describe('la versión corta, con el motor de ahora', () => {
  it.each(COLAS.filter(({ ocupacion, esperan }) => ocupacion <= 0.5 || esperan !== null))(
    '$nombre sigue concordando',
    { timeout: 60_000 },
    (cola) => {
      const medido = medirCola(cola, { repeticiones: 40, calentar: 300, medir: 2500 });
      const teoria = exacto(cola);
      expect(dentroDelIntervalo(medido.dentro, teoria.dentro)).toBe(true);
      expect(dentroDelIntervalo(medido.rechazados, teoria.rechazados)).toBe(true);
      expect(medido.peorLittle).toBe(0);
    },
  );
});

describe('lo que enseña cada escena no depende de la semilla', () => {
  it.each(LECCIONES)('$escena: $dice', { timeout: 60_000 }, (leccion) => {
    const guardada = resultados.lecciones.find(({ dice }) => dice === leccion.dice);
    expect(guardada?.seCumple).toBeGreaterThan(60);
    expect(guardada?.alReves).toBeLessThan(20);
    const { medias, seCumple, alReves } = hacerBalance(leccion, 60);
    expect(seCumple).toBeGreaterThan(2 * alReves);
    expect(medias[0] > medias[1]).toBe(leccion.laPrimeraDa === 'más');
  });
});

describe('las fórmulas', () => {
  it('coinciden con casos que se pueden hacer a mano', () => {
    const cola = (cambios: object): (typeof COLAS)[number] => ({
      nombre: 'a mano',
      ocupacion: 0.5,
      puestos: 1,
      esperan: null,
      servicio: 'exponencial',
      ...cambios,
    });
    // M/M/1: rho / (1 - rho).
    expect(exacto(cola({})).dentro).toBeCloseTo(1, 12);
    // M/M/2 al 50 %: espera un tercio, y dentro hay 4/3.
    expect(exacto(cola({ puestos: 2 })).dentro).toBeCloseTo(4 / 3, 12);
    // M/D/1: la cola es la mitad que en M/M/1.
    expect(exacto(cola({ servicio: 'fijo' })).dentro).toBeCloseTo(0.75, 12);
    // M/M/1 sin sitio para esperar: rechaza rho / (1 + rho).
    expect(exacto(cola({ esperan: 0 })).rechazados).toBeCloseTo(1 / 3, 12);
  });
});
