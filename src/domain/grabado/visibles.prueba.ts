import { describe, expect, it } from 'vitest';
import type { Solido } from '../montaje/montaje.ts';
import { sinLoTapado } from './visibles.ts';

/** Igual, salvo el redondeo. */
const casi = (n: number, decimales = 9): unknown => expect.closeTo(n, decimales);

const caja = (id: string, en: Solido['en'], mide: readonly [number, number, number], mas = {}): Solido => ({
  id,
  forma: 'caja',
  en,
  mide,
  material: 'resina',
  ...mas,
});
const ids = (solidos: readonly Solido[]): readonly string[] => solidos.map(({ id }) => id);

describe('sinLoTapado', () => {
  const capsula = caja('capsula', [0, 0, 0], [10, 2, 10]);

  it('quita lo que está dentro de otra caja, y todas sus copias', () => {
    const dado = caja('dado', [0, 0.5, 0], [6, 0.2, 6]);
    const teselas = caja('teselas', [-3, 0.6, -3], [0.1, 0.1, 0.1], {
      copias: { cuantas: [60, 1, 60], paso: [0.1, 0, 0.1] },
    });
    expect(ids(sinLoTapado([capsula, dado, teselas], () => 10))).toEqual(['capsula']);
  });

  it('deja lo que asoma, aunque sea un poco', () => {
    const asoma = caja('asoma', [0, 1, 0], [6, 1.2, 6]);
    expect(ids(sinLoTapado([capsula, asoma], () => 10))).toEqual(['capsula', 'asoma']);
  });

  it('no se tapa con vidrio, ni con algo girado, ni consigo mismo', () => {
    const dentro = caja('dentro', [0, 0.5, 0], [1, 1, 1]);
    const urna = caja('urna', [0, 0, 0], [10, 2, 10], { material: 'vidrio' });
    const girada = caja('girada', [0, 0, 0], [10, 2, 10], { giro: [0, 45, 0] });
    expect(ids(sinLoTapado([urna, girada, dentro], () => 10))).toEqual(['urna', 'girada', 'dentro']);
    const gemelas = [caja('a', [0, 0, 0], [1, 1, 1]), caja('b', [0, 0, 0], [1, 1, 1])];
    expect(sinLoTapado(gemelas, () => 10)).toHaveLength(1);
  });

  it('las copias que no se distinguirían se dibujan como la superficie que forman', () => {
    const menudas = caja('menudas', [0, 0, 0], [0.8, 0.1, 0.8], {
      copias: { cuantas: [100, 1, 50], paso: [1, 0, 1] },
    });
    const [junta] = sinLoTapado([menudas], () => 1);
    expect(junta).toMatchObject({
      en: [49.5, 0, 24.5],
      mide: [99.8, 0.1, 49.8].map((n) => casi(n, 9)),
    });
    expect(junta?.copias).toBeUndefined();
    expect(sinLoTapado([menudas], () => 8)[0]).toBe(menudas);
  });
});
