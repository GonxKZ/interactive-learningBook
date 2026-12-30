import { describe, expect, it } from 'vitest';
import { avanzar, EN_LA_SALIDA } from './fisica.ts';
import type { Cuerpo, IdNivel } from './fisica.ts';

const seguir = (nivel: IdNivel, dt: number, pasos: number, salta = false): Cuerpo =>
  Array.from({ length: pasos }).reduce<Cuerpo>(
    (cuerpo, _, cual) => avanzar(cuerpo, nivel, dt, salta && cual === 0).cuerpo,
    EN_LA_SALIDA,
  );
const altura = (dt: number): number => {
  let cuerpo = avanzar(EN_LA_SALIDA, 'llano', dt, true).cuerpo;
  let mayor = cuerpo.y;
  while (!cuerpo.apoyado) {
    cuerpo = avanzar(cuerpo, 'llano', dt, false).cuerpo;
    mayor = Math.max(mayor, cuerpo.y);
  }
  return mayor;
};

describe('correr', () => {
  it('avanza cinco metros por segundo y no se hunde en el suelo', () => {
    expect(seguir('llano', 1 / 64, 64)).toEqual({ x: 5, y: 0, vy: 0, apoyado: true });
    expect(avanzar(EN_LA_SALIDA, 'llano', 1 / 64, false).contactos).toEqual([]);
  });

  it('un paso de cero segundos no mueve nada', () => {
    expect(avanzar(EN_LA_SALIDA, 'llano', 0, false).cuerpo).toEqual(EN_LA_SALIDA);
  });
});

describe('saltar', () => {
  it('sube menos cuanto más largo es el paso, y nunca llega a los 1,6 metros del salto perfecto', () => {
    // La velocidad de cada paso es la del final: se pierden v·dt/2 metros por el camino.
    expect(altura(1 / 1024)).toBeCloseTo(1.6 - 4 / 1024, 4);
    expect(altura(1 / 60)).toBeCloseTo(1.5333, 4);
    expect(altura(1 / 30)).toBeCloseTo(1.4667, 4);
    expect(altura(1 / 30)).toBeLessThan(1.5);
    expect(altura(1 / 60)).toBeGreaterThan(1.5);
  });

  it('en el aire no se puede', () => {
    const { cuerpo } = avanzar(EN_LA_SALIDA, 'llano', 0.01, true);
    expect(cuerpo).toMatchObject({ apoyado: false, vy: 8 - 0.2 });
    expect(avanzar(cuerpo, 'llano', 0.01, true)).toEqual(avanzar(cuerpo, 'llano', 0.01, false));
  });

  it('al caer, avisa una vez de que ha tocado el suelo', () => {
    const bajando: Cuerpo = { x: 0, y: 0.1, vy: -5, apoyado: false };
    const { cuerpo, contactos } = avanzar(bajando, 'llano', 0.1, false);
    expect(cuerpo).toMatchObject({ y: 0, vy: 0, apoyado: true });
    expect(contactos).toEqual([{ tipo: 'aterriza', en: 'suelo' }]);
    expect(avanzar(cuerpo, 'llano', 0.1, false).contactos).toEqual([]);
  });
});

describe('la cornisa', () => {
  it('desde abajo, no deja pasar', () => {
    const antes: Cuerpo = { x: 2.49, y: 0, vy: 0, apoyado: true };
    const { cuerpo, contactos } = avanzar(antes, 'cornisa', 0.01, false);
    expect(cuerpo).toMatchObject({ x: 2.5, y: 0, apoyado: true });
    expect(contactos).toEqual([{ tipo: 'choca', con: 'cornisa' }]);
    // Sigue empujando, pero el golpe ya se ha contado.
    expect(avanzar(cuerpo, 'cornisa', 0.01, false)).toEqual({ cuerpo, contactos: [] });
  });

  it('desde arriba, se cae de pie, y allí se puede correr y saltar', () => {
    const encima: Cuerpo = { x: 3, y: 1.55, vy: -3, apoyado: false };
    const { cuerpo, contactos } = avanzar(encima, 'cornisa', 0.05, false);
    expect(cuerpo).toEqual({ x: 3.25, y: 1.5, vy: 0, apoyado: true });
    expect(contactos).toEqual([{ tipo: 'aterriza', en: 'cornisa' }]);
    expect(avanzar(cuerpo, 'cornisa', 0.05, false)).toEqual({ cuerpo: { ...cuerpo, x: 3.5 }, contactos: [] });
    expect(avanzar(cuerpo, 'cornisa', 0.05, true).cuerpo.y).toBeGreaterThan(1.5);
  });

  it('sostiene también en un paso tan corto que la altura no cambia', () => {
    const encima: Cuerpo = { x: 3, y: 1.5, vy: 0, apoyado: true };
    // Los trozos que deja el semifijo al restar pueden durar esto.
    const trozo = avanzar(encima, 'cornisa', 1e-18, false);
    expect(trozo).toEqual({ cuerpo: encima, contactos: [] });
    // Y un salto que empieza en uno de ellos no se pierde.
    const salto = avanzar(encima, 'cornisa', 1e-18, true).cuerpo;
    expect(salto).toMatchObject({ vy: 8, apoyado: false });
    expect(avanzar(salto, 'cornisa', 1 / 64, false).cuerpo.y).toBeGreaterThan(1.6);
  });

  it('al acabarse, se cae al suelo', () => {
    const borde: Cuerpo = { x: 5.49, y: 1.5, vy: 0, apoyado: true };
    const { cuerpo } = avanzar(borde, 'cornisa', 0.01, false);
    expect(cuerpo.apoyado).toBe(false);
    expect(cuerpo.x).toBeGreaterThan(5.5);
    expect(cuerpo.y).toBeLessThan(1.5);
  });
});

describe('el muro', () => {
  it('para al que llega con pasos cortos', () => {
    expect(seguir('muro', 0.01, 60).x).toBe(1.5);
  });

  it('un paso más largo que él lo atraviesa, y lo cuenta', () => {
    const antes: Cuerpo = { x: 1.25, y: 0, vy: 0, apoyado: true };
    const { cuerpo, contactos } = avanzar(antes, 'muro', 0.2, false);
    expect(cuerpo).toMatchObject({ x: 2.25, y: 0 });
    expect(contactos).toEqual([
      { tipo: 'atraviesa', que: { id: 'muro', desde: 1.5, hasta: 1.8, alto: 3 }, recorrido: 1 },
    ]);
    // Quien ya lo ha dejado atrás no lo vuelve a atravesar, y quien todavía no llega, tampoco.
    expect(avanzar(cuerpo, 'muro', 0.2, false).contactos).toEqual([]);
    expect(avanzar({ ...antes, x: 0 }, 'muro', 0.2, false).contactos).toEqual([]);
  });

  it('por encima no se atraviesa nada: se salta', () => {
    const alto: Cuerpo = { x: 1.25, y: 4, vy: 0, apoyado: false };
    expect(avanzar(alto, 'muro', 0.2, false).contactos).toEqual([]);
  });
});
