import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { avanceDe } from './palabras.ts';
import { cuantasAtraviesan, deDondeSale, mirar, siguienteSitio, sinMirar } from './trayecto.ts';
import type { Configuracion, Remedio } from './trayecto.ts';

const BOLA: Configuracion = {
  pared: 'dos-caras',
  grosor: 16,
  radio: 6,
  avance: 20,
  remedio: 'ninguno',
  salida: 0,
};
const PELOTA: Configuracion = {
  pared: 'maciza',
  grosor: 10,
  radio: 10,
  avance: avanceDe(20),
  remedio: 'ninguno',
  salida: 0,
};

/** Las filas de números que imprimió el programa del capítulo. */
function tabla(ejemplo: string): readonly (readonly number[])[] {
  const grabado = readFileSync(
    new URL(`../../../../ejemplos/deteccion-de-colisiones/${ejemplo}/resultados.json`, import.meta.url),
    'utf8',
  );
  const { pasos }: { pasos: readonly { id: string; salida: string }[] } = JSON.parse(grabado);
  const salida = pasos.find(({ id }) => id === 'ejecutar')?.salida ?? '';
  return salida
    .split('\n')
    .filter((linea) => /^\s*\d[\s\d]*$/u.test(linea))
    .map((linea) => linea.trim().split(/\s+/u).map(Number));
}

describe('las cuentas son las de los programas del capítulo', () => {
  it('la bola de fuego, hacia los dos lados', () => {
    const filas = tabla('bola');
    expect(filas).toHaveLength(5);
    for (const [grosor = 0, este, oeste] of filas) {
      expect(cuantasAtraviesan({ ...BOLA, grosor, remedio: 'medios-pasos' })).toBe(este);
      expect(cuantasAtraviesan({ ...BOLA, grosor })).toBe(oeste);
    }
  });

  it('la pelota y el suelo, con cada remedio', () => {
    const filas = tabla('atravesar');
    expect(filas).toHaveLength(7);
    for (const [velocidad = 0, talCual = 0, deUnMetro = 0, cuatroTrozos = 0, especulando = 0] of filas) {
      const con = (grosor: number, remedio: Remedio): number =>
        cuantasAtraviesan({ ...PELOTA, avance: avanceDe(velocidad), grosor, remedio });
      // El programa sale de diez mil sitios, y aquí son cien. A cuatro trozos hay cuatro rachas, con media de duda cada una.
      expect(Math.abs(con(10, 'ninguno') - talCual)).toBeLessThanOrEqual(1);
      expect(Math.abs(con(100, 'ninguno') - deUnMetro)).toBeLessThanOrEqual(1);
      expect(Math.abs(con(10, 'cuatro-trozos') - cuatroTrozos)).toBeLessThanOrEqual(2);
      expect(con(10, 'especulativo')).toBe(especulando);
    }
  });
});

describe('mirar', () => {
  it('en una pared de dos caras solo cuentan las caras', () => {
    expect(mirar(BOLA, -6)).toEqual({ tipo: 'nada' });
    expect(mirar(BOLA, -5.9)).toEqual({ tipo: 'cara', cual: 1 });
    expect(mirar(BOLA, 8)).toEqual({ tipo: 'nada' });
    expect(mirar(BOLA, 21.9)).toEqual({ tipo: 'cara', cual: 2 });
    expect(mirar(BOLA, 22)).toEqual({ tipo: 'pasado' });
  });

  it('en un suelo macizo dice cuánto falta por cada lado', () => {
    expect(mirar(PELOTA, 4)).toEqual({ tipo: 'dentro', porDelante: 14, porDetras: 16 });
    expect(mirar(PELOTA, -10)).toEqual({ tipo: 'nada' });
    expect(mirar(PELOTA, 20)).toEqual({ tipo: 'pasado' });
  });
});

describe('avanzar', () => {
  it('sale a más de un paso de la pared y a menos de dos', () => {
    expect(deDondeSale({ ...BOLA, salida: 0 })).toBeCloseTo(-26.1);
    expect(deDondeSale({ ...BOLA, salida: 99 })).toBeCloseTo(-45.9);
  });

  it('va de un salto, a trozos o hasta donde haya hueco', () => {
    expect(siguienteSitio(BOLA, -30)).toBe(-10);
    expect(siguienteSitio({ ...BOLA, remedio: 'medios-pasos' }, -30)).toBe(-20);
    expect(siguienteSitio({ ...BOLA, remedio: 'cuatro-trozos' }, -30)).toBe(-25);
    expect(siguienteSitio({ ...BOLA, remedio: 'especulativo' }, -30)).toBe(-10);
    expect(siguienteSitio({ ...BOLA, remedio: 'especulativo' }, -20)).toBe(-6);
  });

  it('se queda sin mirar lo que avanza de más sobre lo que mide', () => {
    expect(sinMirar(BOLA, 20)).toBe(8);
    expect(sinMirar(BOLA, 10)).toBe(0);
    expect(sinMirar({ ...BOLA, remedio: 'especulativo' }, 20)).toBe(0);
  });
});
