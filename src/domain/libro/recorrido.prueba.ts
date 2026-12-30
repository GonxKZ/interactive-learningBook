import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Montaje, Pose } from '../montaje/montaje.ts';
import { aSuTamano, conPoses, entrePoses, impresa, loQueHayQueAndar, viajar, vistaDe } from './recorrido.ts';
import type { Parada, Vista } from './recorrido.ts';

/** Igual, salvo el redondeo. */
const casi = (n: number, decimales = 9): unknown => expect.closeTo(n, decimales);

const lejos: Pose = { mira: [0, 0, 0], distancia: 200, grados: -20, altura: 40 };
const cerca: Pose = { mira: [30, 5, -4], distancia: 12, grados: 10, altura: 30 };
const dentro: Pose = { mira: [1, 0, 2], distancia: 21, grados: -28, altura: 38 };
const hondo: Pose = { mira: [4, 1, 0], distancia: 90, grados: -10, altura: 30 };
const poses = [lejos, dentro, hondo];
const paradas: readonly Parada[] = [
  { pieza: 'modulo', nivel: 0 },
  { pieza: 'chip', nivel: 0, despiece: 0.4, pose: cerca },
  { pieza: 'banco', nivel: 0, despiece: 1, pose: cerca },
  { pieza: 'tesela', nivel: 1 },
  { pieza: 'celda', nivel: 2 },
];
const vista = (k: number): Vista => (k < 0 ? impresa(poses) : vistaDe(k, paradas, poses));

/** Lo que se ve de un viaje: la cámara del nivel en el que se está y cuánto falta para el siguiente. */
const salto = (a: Vista, b: Vista): number => {
  const enUso = [Math.floor(a.hondura), Math.ceil(a.hondura)];
  return Math.max(
    Math.abs(a.hondura - b.hondura),
    Math.abs(a.levanta - b.levanta),
    Math.abs(a.materia - b.materia),
    ...enUso.map((k) => Math.abs(Math.log((a.poses[k]?.distancia ?? 1) / (b.poses[k]?.distancia ?? 1)))),
    ...enUso.map((k) => Math.abs((a.despieces[k] ?? 0) - (b.despieces[k] ?? 0))),
  );
};

describe('vistaDe', () => {
  it('una parada hereda el despiece de las anteriores, y las de otro nivel no lo tocan', () => {
    expect(vista(1)).toMatchObject({ hondura: 0, despieces: [0.4, 0, 0] });
    expect(vista(3)).toMatchObject({ hondura: 1, despieces: [1, 0, 0] });
    expect(vista(3).poses[1]).toEqual(dentro);
  });
});

describe('conPoses', () => {
  const montaje = (pose: Pose, hijo?: Montaje): Montaje => ({
    metros: 1,
    solidos: [],
    pose,
    ...(hijo === undefined ? {} : { dentro: { pieza: 'chip', en: [1, 2, 3], montaje: hijo } }),
  });

  it('cambia la cámara de cada nivel, deja la suya al que no se le da y no toca los sólidos', () => {
    const original = montaje(lejos, montaje(dentro, montaje(hondo)));
    const visto = conPoses(original, [cerca, undefined, cerca]);
    expect(visto.pose).toBe(cerca);
    expect(visto.dentro?.montaje.pose).toBe(dentro);
    expect(visto.dentro?.montaje.dentro?.montaje.pose).toBe(cerca);
    expect(visto.dentro).toMatchObject({ pieza: 'chip', en: [1, 2, 3] });
    expect(visto.solidos).toBe(original.solidos);
    expect(conPoses(montaje(lejos), [])).toEqual(montaje(lejos));
  });
});

describe('aSuTamano', () => {
  const deCerca: Parada = {
    pieza: 'chip',
    nivel: 0,
    pose: lejos,
    acercarse: { pose: { ...lejos, distancia: 50 }, letra: [3, 12] },
    acercarseEnEstrecho: { pose: { ...lejos, distancia: 20 }, letra: [3, 30] },
  };

  it('en una página estrecha cambia solo la cámara de las paradas que lo piden', () => {
    const [ancha, igual] = [
      { pieza: 'chip', nivel: 0, pose: cerca, poseEstrecha: lejos },
      { pieza: 'banco', nivel: 0 },
    ];
    expect(aSuTamano([ancha, igual], 'estrecho', 1)).toEqual([{ ...ancha, pose: lejos }, igual]);
    expect(aSuTamano([ancha, igual], 'ancho', 1)).toEqual([ancha, igual]);
  });

  it('cuanto más pequeña sale la lámina, más se acerca, y solo hasta donde se lee', () => {
    const lejosA = (tamano: 'ancho' | 'estrecho', punto: number) =>
      aSuTamano([deCerca], tamano, punto)[0]?.pose?.distancia;
    expect(lejosA('ancho', 3)).toBe(200);
    // Con una letra al doble de tamaño se está a la mitad de lejos.
    expect(lejosA('ancho', 1.5)).toBeCloseTo(100, 6);
    expect(lejosA('ancho', 0.75)).toBe(50);
    expect(lejosA('ancho', 0.3)).toBe(50);
    expect(lejosA('estrecho', 0.45)).toBeCloseTo(30, 6);
  });
});

describe('viajar', () => {
  it('tarda según lo que hay que recorrer, y nunca menos de lo que se tarda en salir del papel', () => {
    const cuanto = (a: number, b: number, alMenos?: number): number =>
      viajar(vista(a), vista(b), alMenos).duracion;
    expect(cuanto(-1, 0)).toBe(1100);
    // La pieza está lejos de donde se miraba: el viaje se alarga.
    const deMas = 260 * (loQueHayQueAndar(lejos, cerca) - 2);
    expect(deMas).toBeGreaterThan(0);
    expect(cuanto(-1, 1)).toBeCloseTo(260 + 900 + deMas, 6);
    expect(cuanto(1, 2)).toBe(900);
    expect(cuanto(2, 3)).toBe(900 + 1250);
    expect(cuanto(2, 4)).toBe(3300);
    expect(cuanto(0, -1)).toBe(760);
    expect(cuanto(1, -1)).toBeCloseTo(900 + deMas - 240 + 760, 6);
    expect(cuanto(1, 2, 2000)).toBe(2000);
  });

  it('si solo cambia lo separadas que están las piezas, también es un viaje', () => {
    const [juntas, separadas] = [vista(1), { ...vista(1), despieces: [0.9, 0, 0] }];
    const { duracion, en } = viajar(juntas, separadas);
    expect(duracion).toBe(900);
    expect(en(450).despieces).toEqual([casi(0.65, 9), 0, 0]);
  });

  it('al bajar, la cámara de fuera espera quieta; al subir, la de dentro', () => {
    const baja = viajar(vista(2), vista(3)).en(1075);
    expect(baja.hondura).toBeCloseTo(0.5, 9);
    expect(baja.poses[0]).toBe(cerca);
    expect(baja.poses[1]).toBe(dentro);
    const sube = viajar(vista(4), vista(3)).en(1075);
    expect(sube.hondura).toBeCloseTo(1.5, 9);
    expect(sube.poses[2]).toBe(hondo);
  });

  const extremos = fc
    .tuple(fc.integer({ min: -1, max: 4 }), fc.integer({ min: -1, max: 4 }))
    .filter(([a, b]) => a !== b);

  it('sale de donde está y llega exactamente a donde va, desde cualquier parada a cualquier otra', () => {
    fc.assert(
      fc.property(extremos, ([a, b]) => {
        const { duracion, en } = viajar(vista(a), vista(b));
        expect(salto(vista(a), en(0))).toBeLessThan(1e-9);
        expect(en(duracion)).toEqual(vista(b));
        expect(en(duracion * 3)).toEqual(vista(b));
        expect(duracion).toBeGreaterThan(300);
        expect(duracion).toBeLessThan(4200);
      }),
    );
  });

  it('no da saltos: entre dos imágenes seguidas cambia poco', () => {
    fc.assert(
      fc.property(extremos, fc.double({ min: 0, max: 1, noNaN: true }), ([a, b], t) => {
        const { duracion, en } = viajar(vista(a), vista(b));
        expect(salto(en(t * duracion), en(t * duracion + 4))).toBeLessThan(0.06);
      }),
    );
  });

  it('si cambias de idea a mitad de camino, sigue desde lo que se está viendo', () => {
    fc.assert(
      fc.property(
        extremos,
        fc.integer({ min: -1, max: 4 }),
        fc.double({ min: 0, max: 1, noNaN: true }),
        ([a, b], c, t) => {
          const primero = viajar(vista(a), vista(b));
          const aMedias = primero.en(t * primero.duracion);
          expect(salto(aMedias, viajar(aMedias, vista(c)).en(0))).toBeLessThan(1e-7);
        },
      ),
    );
  });

  it('si solo cambia lo que ocurre dentro, dura lo que se le pida y la cámara no se mueve', () => {
    const { duracion, en, parte } = viajar(vista(4), vista(4), 800);
    expect(duracion).toBe(800);
    expect(en(400)).toEqual(vista(4));
    expect([parte(0), parte(400), parte(800)]).toEqual([0, 0.5, 1]);
    expect(viajar(vista(4), vista(4)).duracion).toBe(0);
  });

  it('se despega antes de volverse materia, y vuelve a ser tinta antes de posarse', () => {
    const { en: sube } = viajar(vista(-1), vista(0));
    expect(sube(200).levanta).toBeGreaterThan(0.5);
    expect(sube(200).materia).toBe(0);
    const { en: baja, duracion } = viajar(vista(0), vista(-1));
    expect(baja(duracion - 250).levanta).toBeGreaterThan(0.3);
    expect(baja(duracion - 250).materia).toBeLessThan(0.05);
  });
});

describe('entrePoses', () => {
  const en = (x: number, distancia: number): Pose => ({ ...lejos, mira: [x, 0, 0], distancia });

  it('al acercarse, lo que se busca cruza la pantalla en línea recta', () => {
    const mitad = entrePoses(lejos, cerca, 0.5);
    const cuanto = mitad.mira[0] / 30;
    expect(mitad.mira[1] / 5).toBeCloseTo(cuanto, 9);
    expect(mitad.mira[2] / -4).toBeCloseTo(cuanto, 9);
    expect(cuanto).toBeGreaterThan(0.75);
  });

  it('sin moverse de sitio, se acerca siempre al mismo ritmo', () => {
    expect(entrePoses(en(4, 200), en(4, 12), 0.5).distancia).toBeCloseTo(Math.sqrt(200 * 12), 6);
  });

  it('para ir de una punta a la otra se aleja hasta ver las dos; a lo de al lado va sin alejarse', () => {
    const alto = (x: number): number => entrePoses(en(-x, 12), en(x, 12), 0.5).distancia;
    expect(alto(30)).toBeGreaterThan(60);
    expect(alto(30)).toBeGreaterThan(alto(15));
    expect(alto(2)).toBeLessThan(12 * 1.2);
  });

  const pose = fc
    .record({
      x: fc.double({ min: -60, max: 60, noNaN: true }),
      z: fc.double({ min: -60, max: 60, noNaN: true }),
      distancia: fc.double({ min: 4, max: 200, noNaN: true }),
      grados: fc.integer({ min: -60, max: 60 }),
      altura: fc.integer({ min: 10, max: 80 }),
    })
    .map(({ x, z, ...resto }): Pose => ({ mira: [x, 0, z], ...resto }));

  it('de vuelta se pasa por donde se ha ido', () => {
    fc.assert(
      fc.property(pose, pose, fc.double({ min: 0, max: 1, noNaN: true }), (a, b, t) => {
        const [ida, vuelta] = [entrePoses(a, b, t), entrePoses(b, a, 1 - t)];
        expect(ida.distancia / vuelta.distancia).toBeCloseTo(1, 5);
        ida.mira.forEach((x, i) => {
          expect(Math.abs(x - (vuelta.mira[i] ?? NaN)) / ida.distancia).toBeLessThan(1e-5);
        });
        expect(ida.grados).toBeCloseTo(vuelta.grados, 6);
      }),
    );
  });

  it('en ningún momento se queda más cerca que en los extremos, ni se sale del camino', () => {
    fc.assert(
      fc.property(pose, pose, fc.double({ min: 0, max: 1, noNaN: true }), (a, b, t) => {
        const { mira, distancia } = entrePoses(a, b, t);
        expect(distancia).toBeGreaterThan(Math.min(a.distancia, b.distancia) * (1 - 1e-6));
        const [de, hasta] = [Math.min(a.mira[0], b.mira[0]), Math.max(a.mira[0], b.mira[0])];
        expect(mira[0]).toBeGreaterThan(de - 1e-6);
        expect(mira[0]).toBeLessThan(hasta + 1e-6);
      }),
    );
  });

  it('entre dos poses a la misma distancia se desplaza sin dividir por cero', () => {
    expect(entrePoses(lejos, { ...lejos, mira: [10, 0, 0] }, 0.5).mira[0]).toBeCloseTo(5, 6);
  });
});
