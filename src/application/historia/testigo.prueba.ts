import { describe, expect, it } from 'vitest';
import { capitulo } from '#dominio/curriculo/_pruebas/plan.ts';
import type { PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';
import { HISTORIA } from '#dominio/hipergrafo/_pruebas/historia.ts';
import { indexarHistoria } from '#dominio/hipergrafo/consultas.ts';
import { prepararCorte } from './corte.ts';
import { prepararTestigo } from './testigo.ts';
import { vinculosContados } from './uniones.ts';

const volumen = (numero: PlanDeVolumen['numero'], hitos: readonly `ms-${string}`[]): PlanDeVolumen => ({
  numero,
  nombre: `V${numero}`,
  titulo: '',
  resumen: '',
  carpetas: [],
  capitulos: [capitulo(`capitulo-${numero}`, { hitos })],
});
const plan = [
  volumen(1, ['ms-1950-a', 'ms-1960-b', 'ms-1970-c', 'ms-1955-d']),
  volumen(2, ['ms-1965-e', 'ms-1980-f', 'ms-1990-g', 'ms-1990-h']),
];
const eras = HISTORIA.hitos.map((uno) => ({
  ...uno,
  era: uno.anio < 1970 ? '1940-1969: Primera' : '1970-1995: Segunda',
}));
const hipergrafo = { ...HISTORIA, hitos: eras };
const vista = prepararCorte({ hipergrafo, plan }, { separacion: 1 });
const testigo = prepararTestigo(vista, vinculosContados(indexarHistoria(hipergrafo)));

describe('el testigo de la historia', () => {
  it('tiene una veta por volumen y un año de alto por cada año', () => {
    expect(testigo.vetas).toHaveLength(8);
    expect(testigo.vetas.slice(0, 3)).toEqual([
      { volumen: 1, nombre: 'V1' },
      { volumen: 2, nombre: 'V2' },
      { volumen: 3, nombre: 'Volumen III' },
    ]);
    expect(testigo.alto).toBe(41);
    expect(testigo.decadas).toEqual(
      [1950, 1960, 1970, 1980, 1990].map((anio) => ({ anio, y: 1990.5 - anio })),
    );
  });

  it('cada punto cae dentro de la veta de su volumen, con lo más antiguo abajo', () => {
    expect(testigo.puntos.map(({ id }) => id)).toEqual(vista.hitos.map(({ id }) => id));
    expect(testigo.puntos[0]).toMatchObject({ id: 'ms-1950-a', y: 40.5, volumen: 1 });
    expect(testigo.puntos.at(-1)).toMatchObject({ anio: 1990, y: 0.5, volumen: 2 });
    for (const { volumen: suyo, x } of testigo.puntos) {
      expect(x).toBeGreaterThan(suyo - 1);
      expect(x).toBeLessThan(suyo);
    }
  });

  it('dos del mismo año y del mismo volumen no caen en el mismo sitio', () => {
    const sitios = testigo.puntos.map(({ x, y }) => `${x} ${y}`);
    expect(new Set(sitios).size).toBe(sitios.length);
  });

  it('los hilos unen dos puntos y dicen si uno llevó al otro', () => {
    const contados = testigo.hilos.map(({ desde, hacia, causa }) => [
      testigo.puntos[desde]?.id,
      testigo.puntos[hacia]?.id,
      causa,
    ]);
    expect(contados).toContainEqual(['ms-1950-a', 'ms-1960-b', true]);
    expect(contados).toContainEqual(['ms-1970-c', 'ms-1965-e', false]);
    expect(contados).toHaveLength(6);
  });

  it('las épocas se cortan por donde empieza y acaba la historia, y la llenan entera', () => {
    expect(testigo.eras.map(({ nombre, y, alto }) => [nombre, y, alto])).toEqual([
      ['Primera', 21, 20],
      ['Segunda', 0, 21],
    ]);
  });
});
