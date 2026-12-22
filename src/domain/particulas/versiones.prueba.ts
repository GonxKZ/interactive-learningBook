import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { crearBufer, repartir, type Bufer } from './bufer.ts';
import { crearEstadoInicial } from './modelo.ts';
import { vecindarioDe } from './vecindario.ts';
import { calculadasALaVez, esVersion, tramoDelHilo, VERSIONES, type IdVersion } from './versiones.ts';

describe('las versiones', () => {
  it('van de P0 a P10, con la de punteros después de P1', () => {
    expect(Object.keys(VERSIONES)).toEqual([
      'P0',
      'P1',
      'P1p',
      'P2',
      'P3',
      'P4',
      'P5',
      'P6',
      'P7',
      'P8',
      'P9',
      'P10',
    ]);
  });

  it('distingue una versión de cualquier otro texto', () => {
    expect(esVersion('P1p')).toBe(true);
    expect(esVersion('P11')).toBe(false);
    expect(esVersion('toString')).toBe(false);
  });

  it('cada nombre empieza por la etiqueta de su lengüeta', () => {
    for (const [id, { nombre }] of Object.entries(VERSIONES)) {
      expect(nombre.split(' · ')[0]).toBe(id.replace('p', '′'));
    }
  });
});

/**
 * Lo que comparte registro con cada sitio, recorriendo las celdas como los programas: de dieciséis en dieciséis
 * desde donde empieza la celda, o desde donde empieza el bloque en que está.
 */
function comoLosProgramas({ cuantas, celdasPorLado, inicio }: Bufer, porBloques: boolean): readonly number[] {
  const juntas = Array.from({ length: cuantas }, () => 0);
  for (let c = 0; c < celdasPorLado ** 2; c += 1) {
    const [desde, hasta] = [inicio.getUint32(4 * c, true), inicio.getUint32(4 * c + 4, true)];
    for (let i = porBloques ? desde - (desde % 16) : desde; i < hasta; i += 16) {
      const [primera, ultima] = [Math.max(i, desde), Math.min(i + 16, hasta)];
      for (let k = primera; k < ultima; k += 1) juntas[k] = ultima - primera;
    }
  }
  return juntas;
}

describe('cuántas se calculan a la vez', () => {
  const deTodas = (version: IdVersion, bufer: Bufer) =>
    Array.from({ length: bufer.cuantas }, (_, i) =>
      calculadasALaVez(version, vecindarioDe(bufer, i, version !== 'P0')),
    );
  const caja = (cuantas: number, celdasPorLado?: number): Bufer => {
    const estado = crearEstadoInicial(cuantas, 2026);
    // Con menos celdas de las suyas, en cada una hay más de dieciséis.
    const bufer = crearBufer({ ...estado, celdasPorLado: celdasPorLado ?? estado.celdasPorLado });
    repartir(bufer);
    return bufer;
  };

  it('con AVX-512, las de su celda, de dieciséis en dieciséis', () => {
    for (const bufer of [caja(500), caja(300, 2)]) {
      expect(deTodas('P6', bufer)).toEqual(comoLosProgramas(bufer, false));
      expect(deTodas('P9', bufer)).toEqual(comoLosProgramas(bufer, false));
    }
    expect(Math.max(...comoLosProgramas(caja(300, 2), false))).toBe(16);
  });

  it('en bloques, una celda que cae en dos se calcula en dos veces', () => {
    for (const bufer of [caja(500), caja(300, 2)]) {
      expect(deTodas('P7', bufer)).toEqual(comoLosProgramas(bufer, true));
    }
    expect(deTodas('P7', caja(500))).not.toEqual(deTodas('P6', caja(500)));
  });

  it('sin SIMD, de una en una, y en P5 no se sabe: lo decide el compilador', () => {
    for (const version of ['P0', 'P1', 'P1p', 'P2', 'P3', 'P4', 'P8', 'P10'] as const) {
      expect(new Set(deTodas(version, caja(64)))).toEqual(new Set([1]));
    }
    expect(new Set(deTodas('P5', caja(64)))).toEqual(new Set([null]));
  });
});

describe('el reparto entre hilos', () => {
  it('con dieciséis celdas y tres hilos, tocan 5, 5 y 6', () => {
    expect([0, 1, 2].map((h) => tramoDelHilo(16, h, 3))).toEqual([
      [0, 5],
      [5, 10],
      [10, 16],
    ]);
  });

  test.prop([fc.integer({ min: 0, max: 10_000 }), fc.integer({ min: 1, max: 64 })])(
    'cada cosa le toca a un solo hilo, y a ninguno le tocan dos más que a otro',
    (total, hilos) => {
      const tramos = Array.from({ length: hilos }, (_, h) => tramoDelHilo(total, h, hilos));
      const largos = tramos.map(([desde, hasta]) => hasta - desde);
      expect(tramos[0]?.[0]).toBe(0);
      expect(tramos.at(-1)?.[1]).toBe(total);
      for (const [h, [desde]] of tramos.entries()) if (h > 0) expect(desde).toBe(tramos[h - 1]?.[1]);
      expect(Math.max(...largos) - Math.min(...largos)).toBeLessThanOrEqual(1);
    },
  );
});
