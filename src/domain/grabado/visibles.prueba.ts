import { describe, expect, it } from 'vitest';
import { flecha } from '../montaje/formas.ts';
import type { Solido } from '../montaje/montaje.ts';
import { sinLoTapado, sinMotas } from './visibles.ts';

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

  it('asome por donde asome: por cada lado, por arriba o por abajo', () => {
    const entera = (en: Solido['en'], mide: readonly [number, number, number]): readonly string[] =>
      ids(sinLoTapado([capsula, caja('otra', en, mide)], () => 10));
    expect(entera([0, 0, 0], [10, 2, 10])).toEqual(['capsula']);
    expect(entera([-0.5, 0, 0], [10, 2, 10])).toEqual(['capsula', 'otra']);
    expect(entera([0.5, 0, 0], [10, 2, 10])).toEqual(['capsula', 'otra']);
    expect(entera([0, -0.5, 0], [10, 2, 10])).toEqual(['capsula', 'otra']);
    expect(entera([0, 0.5, 0], [10, 2, 10])).toEqual(['capsula', 'otra']);
    expect(entera([0, 0, -0.5], [10, 2, 10])).toEqual(['capsula', 'otra']);
    expect(entera([0, 0, 0.5], [10, 2, 10])).toEqual(['capsula', 'otra']);
  });

  it('cuenta hasta dónde llegan las copias, vayan hacia donde vayan', () => {
    const hilera = (en: Solido['en'], paso: readonly [number, number, number]): readonly string[] =>
      ids(
        sinLoTapado(
          [capsula, caja('hilera', en, [1, 0.2, 1], { copias: { cuantas: [3, 3, 3], paso } })],
          () => 99,
        ),
      );
    expect(hilera([-4, 0.1, -4], [4, 0.8, 4])).toEqual(['capsula']);
    expect(hilera([4, 1.7, 4], [-4, -0.8, -4])).toEqual(['capsula']);
    expect(hilera([-4, 0.1, -4], [4.6, 0.8, 4])).toEqual(['capsula', 'hilera']);
    expect(hilera([-4, 0.1, -4], [4, 0.95, 4])).toEqual(['capsula', 'hilera']);
    expect(hilera([-4, 0.1, -4], [4, 0.8, 4.6])).toEqual(['capsula', 'hilera']);
    expect(hilera([4, 1.7, 4], [-4.6, -0.8, -4])).toEqual(['capsula', 'hilera']);
    expect(hilera([4, 1.7, 4], [-4, -0.9, -4])).toEqual(['capsula', 'hilera']);
    expect(hilera([4, 1.7, 4], [-4, -0.8, -4.6])).toEqual(['capsula', 'hilera']);
  });

  it('solo tapa una caja maciza y sola', () => {
    const dentro = caja('dentro', [0, 0.5, 0], [0.2, 0.2, 0.2]);
    const bidon: Solido = {
      id: 'bidon',
      forma: 'cilindro',
      en: [0, 0, 0],
      mide: [10, 2, 10],
      material: 'resina',
    };
    const muchas = caja('muchas', [0, 0, 0], [10, 2, 10], {
      copias: { cuantas: [2, 1, 1], paso: [20, 1, 1] },
    });
    expect(ids(sinLoTapado([bidon, dentro], () => 99))).toEqual(['bidon', 'dentro']);
    expect(ids(sinLoTapado([muchas, dentro], () => 99))).toEqual(['muchas', 'dentro']);
  });

  it('de dos iguales queda la primera, y la de fuera aunque vaya después', () => {
    const [a, b] = [caja('a', [0, 0, 0], [1, 1, 1]), caja('b', [0, 0, 0], [1, 1, 1])];
    expect(ids(sinLoTapado([a, b], () => 10))).toEqual(['a']);
    expect(ids(sinLoTapado([a, capsula], () => 10))).toEqual(['capsula']);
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
    // En altura también cuentan, y basta con que se distingan a lo largo de un lado.
    const pila = caja('pila', [0, 1, 0], [2, 0.5, 2], { copias: { cuantas: [1, 4, 1], paso: [9, 1, 9] } });
    expect(sinLoTapado([pila], () => 1)[0]).toMatchObject({ en: [0, 1, 0], mide: [2, 3.5, 2] });
    const larga = caja('larga', [0, 0, 0], [1, 1, 1], { copias: { cuantas: [9, 1, 9], paso: [1, 1, 5] } });
    expect(sinLoTapado([larga], () => 1)[0]).toBe(larga);
    const justa = caja('justa', [0, 0, 0], [1, 1, 1], { copias: { cuantas: [9, 1, 1], paso: [2.2, 1, 1] } });
    expect(sinLoTapado([justa], () => 1)[0]).toBe(justa);
  });

  it('las que llevan cada una su dato, las redondas y las que son una sola se quedan como están', () => {
    const copias = { cuantas: [3, 1, 1], paso: [1, 1, 1] } as const;
    const conDato = caja('con-dato', [0, 0, 0], [1, 1, 1], {
      copias: { ...copias, luces: Uint8Array.of(1, 2, 3) },
    });
    const redondas: Solido = {
      id: 'r',
      forma: 'cilindro',
      en: [0, 0, 0],
      mide: [1, 1, 1],
      material: 'oro',
      copias,
    };
    const una = caja('una', [0, 0, 0], [1, 1, 1], { copias: { ...copias, cuantas: [1, 1, 1] } });
    const girada = caja('girada', [0, 0, 0], [1, 1, 1], { copias, giro: [0, 9, 0] });
    for (const solido of [conDato, redondas, una, girada])
      expect(sinLoTapado([solido], () => 1)[0]).toBe(solido);
  });
});

describe('sinMotas', () => {
  const quedan = (solido: Solido, puntos = 10): boolean => sinMotas([solido], () => puntos).length === 1;

  it('una flecha recogida no deja nada en el papel, y tendida se graba entera', () => {
    const [de, a] = [
      [1, 2, 3],
      [5, 2, 3],
    ] as const;
    expect(sinMotas(flecha('f', null, de, a, { tendida: false }), () => 40)).toEqual([]);
    expect(ids(sinMotas(flecha('f', null, de, a), () => 40))).toEqual(['f', 'f/punta']);
  });

  it('lo que no llega a medio punto por ningún lado no se imprime', () => {
    expect(quedan(caja('a', [0, 0, 0], [0.049, 0.049, 0.049]))).toBe(false);
    expect(quedan(caja('a', [0, 0, 0], [0.05, 0.01, 0.01]))).toBe(true);
    expect(quedan(caja('a', [0, 0, 0], [0.01, 0.05, 0.01]))).toBe(true);
    expect(quedan(caja('a', [0, 0, 0], [0.01, 0.01, 0.05]))).toBe(true);
    // Más cerca, la misma caja sí se ve.
    expect(quedan(caja('a', [0, 0, 0], [0.049, 0.049, 0.049]), 11)).toBe(true);
  });

  it('mira los puntos que hay donde está cada uno', () => {
    const [cerca, lejos] = [
      caja('cerca', [0, 0, 5], [0.1, 0.1, 0.1]),
      caja('lejos', [0, 0, -5], [0.1, 0.1, 0.1]),
    ];
    expect(ids(sinMotas([cerca, lejos], ([, , z]) => (z > 0 ? 5 : 4)))).toEqual(['cerca']);
  });

  it('de un hilo cuentan lo que corre, lo que sube o baja y lo gordo que es', () => {
    const hilo = (hasta: Solido['en'], radio: number, arco?: number): Solido => ({
      id: 'h',
      forma: 'hilo',
      en: [1, 1, 1],
      hasta,
      radio,
      material: 'cobre',
      ...(arco !== undefined && { arco }),
    });
    expect(quedan(hilo([1, 1.01, 1], 0.001))).toBe(false);
    expect(quedan(hilo([1.03, 1, 1.04], 0.001))).toBe(true);
    expect(quedan(hilo([1, 1, 1], 0.024))).toBe(false);
    expect(quedan(hilo([1, 1, 1], 0.025))).toBe(true);
    expect(quedan(hilo([1, 1, 1], 0.001, 0.05))).toBe(true);
    // Los hay que cuelgan en vez de subir.
    expect(quedan(hilo([1, 1, 1], 0.001, -0.05))).toBe(true);
  });

  it('lo que está hecho de muchas cosas pequeñas se queda', () => {
    const polvo = caja('polvo', [0, 0, 0], [0.01, 0.01, 0.01], {
      copias: { cuantas: [9, 1, 9], paso: [0.02, 0, 0.02] },
    });
    const nube: Solido = {
      id: 'n',
      forma: 'nube',
      en: [0, 0, 0],
      puntos: Float32Array.of(0, 0, 0, 1),
      diametro: 0.01,
      material: 'oro',
    };
    expect(quedan(polvo)).toBe(true);
    expect(quedan(nube)).toBe(true);
  });
});
