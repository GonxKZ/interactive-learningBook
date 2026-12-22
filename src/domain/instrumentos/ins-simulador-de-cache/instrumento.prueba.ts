import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { contarHistoria } from '#dominio/laboratorios/lab02/comun/_pruebas/transcribir.ts';
import type { ConfiguracionDeMesa } from '#dominio/laboratorios/lab02/cache/tipos.ts';
import { mesaDelSimulador } from './instrumento.ts';

const { motor, escenarios } = mesaDelSimulador;

const escena = (id: string): readonly ConfiguracionDeMesa[] => {
  const encontrada = escenarios.find((una) => una.id === id);
  if (encontrada?.comparar === undefined) throw new Error(`«${id}» no compara nada`);
  return [encontrada.configuracion, encontrada.comparar.configuracion];
};

/** La misma caché, leyendo los números de `a` que se digan. */
const leyendo = (
  configuracion: ConfiguracionDeMesa,
  elementos: number,
  indices: readonly number[],
): ConfiguracionDeMesa => ({
  ...configuracion,
  carriles: [{ ...configuracion.carriles[0], programa: { tipo: 'leer-estos', elementos, indices } }],
});

const cuentas = (configuracion: ConfiguracionDeMesa) => {
  const [carril] = contarHistoria(motor, configuracion, Infinity).final.estado.carriles;
  const marcas = carril?.marcas ?? [];
  return {
    fallos: marcas.filter((marca) => marca !== 'acierto').length,
    primeras: marcas.filter((marca) => marca === 'primera-vez').length,
    deMemoria: carril?.cache.cuentas.lineasDeMemoria ?? 0,
  };
};

probarMesa(mesaDelSimulador);

describe('las escenas', () => {
  it('son las que cita el capítulo', () => {
    expect(escenarios.map(({ id }) => id)).toEqual(['un-rincon-para-las-victimas', 'libre']);
  });

  it('con un rincón de una línea se va a la memoria una vez por línea, y sin él, en cada lectura', () => {
    expect(escena('un-rincon-para-las-victimas').map((una) => cuentas(una).deMemoria)).toEqual([32, 4]);
  });

  it('la lista del principio cabe igual con una vía que con dos', () => {
    expect(escena('libre').map((una) => cuentas(una).fallos)).toEqual([4, 4]);
  });
});

describe('la solución del ejercicio de las veinte lecturas', () => {
  const porTurnos = (...indices: readonly number[]): readonly number[] =>
    Array.from({ length: 20 }, (_, vez) => indices[vez % indices.length] ?? 0);

  it('dos direcciones separadas lo que mide la caché: una vía falla siempre, y dos, solo la primera vez', () => {
    const [una, dos] = escena('libre').map((config) => cuentas(leyendo(config, 128, porTurnos(0, 32))));
    expect(una).toMatchObject({ fallos: 20 });
    expect(dos).toMatchObject({ fallos: 2, primeras: 2 });
  });

  it('con una tercera a la misma distancia fallan siempre las dos', () => {
    for (const config of escena('libre'))
      expect(cuentas(leyendo(config, 128, porTurnos(0, 32, 64))).fallos).toBe(20);
  });
});

test.prop([fc.array(fc.nat({ max: 127 }), { minLength: 1, maxLength: 60 })], { numRuns: 60 })(
  'un rincón no hace ir más veces a la memoria con ninguna lista',
  (indices) => {
    const [sin = 0, con] = escena('un-rincon-para-las-victimas').map(
      (config) => cuentas(leyendo(config, 128, indices)).deMemoria,
    );
    expect(con).toBeLessThanOrEqual(sin);
  },
);
