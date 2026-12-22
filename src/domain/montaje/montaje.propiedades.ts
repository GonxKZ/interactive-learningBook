import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { alReves, cuaternion, encadenar, girar, largo, punto, resta, suma } from './algebra.ts';
import { camaraDe, ejesDe, enElMontaje, proyectar } from './camara.ts';
import { apartado, despiezar, turnosDe } from './despiece.ts';
import type { Solido, V3 } from './montaje.ts';

const numero = fc.double({ min: -40, max: 40, noNaN: true });
const vector: fc.Arbitrary<V3> = fc.tuple(numero, numero, numero);
const grados = fc.double({ min: -360, max: 360, noNaN: true });
const giro: fc.Arbitrary<V3> = fc.tuple(grados, grados, grados);
const altura = fc.double({ min: -85, max: 85, noNaN: true });
const marco = fc.record({
  ancho: fc.integer({ min: 120, max: 2400 }),
  alto: fc.integer({ min: 120, max: 1600 }),
});

const cerca = (a: V3, b: V3, cifras = 8): void => {
  a.forEach((x, i) => {
    expect(x).toBeCloseTo(b[i] ?? NaN, cifras);
  });
};

describe('giros', () => {
  it('no estiran: cada punto queda a la misma distancia y con el mismo ángulo entre sí', () => {
    fc.assert(
      fc.property(vector, vector, giro, (a, b, g) => {
        const q = cuaternion(g);
        expect(largo(girar(a, q))).toBeCloseTo(largo(a), 8);
        expect(punto(girar(a, q), girar(b, q))).toBeCloseTo(punto(a, b), 7);
      }),
    );
  });

  it('se encadenan en cualquier agrupación y cada uno tiene su vuelta', () => {
    fc.assert(
      fc.property(vector, giro, giro, giro, (p, x, y, z) => {
        const [a, b, c] = [cuaternion(x), cuaternion(y), cuaternion(z)];
        cerca(girar(p, encadenar(a, encadenar(b, c))), girar(p, encadenar(encadenar(a, b), c)));
        cerca(girar(p, encadenar(alReves(a), a)), p);
      }),
    );
  });
});

describe('la cámara', () => {
  it('pone lo que mira en el centro del marco y a su distancia, sea como sea el marco', () => {
    fc.assert(
      fc.property(
        vector,
        fc.double({ min: 0.5, max: 80, noNaN: true }),
        grados,
        altura,
        marco,
        (mira, distancia, g, h, m) => {
          const camara = camaraDe({ mira, distancia, grados: g, altura: h }, m);
          const { x, y, fondo } = proyectar(camara, mira);
          expect(x).toBeCloseTo(0.5, 9);
          expect(y).toBeCloseTo(0.5, 9);
          expect(fondo).toBeCloseTo(distancia, 9);
        },
      ),
    );
  });

  it('en cualquier marco cabe entera la caja de cuatro por tres que cabe en el suyo', () => {
    fc.assert(
      fc.property(marco, fc.constantFrom(-1, 1), fc.constantFrom(-1, 1), (m, i, j) => {
        const pose = { mira: [0, 0, 0], distancia: 10, grados: 0, altura: 0 } as const;
        const alto = 10 * Math.tan(0.23) * 0.999;
        const { x, y } = proyectar(camaraDe(pose, m), [(i * alto * 4) / 3, j * alto, 0]);
        for (const lado of [x, y]) {
          expect(lado).toBeGreaterThan(0);
          expect(lado).toBeLessThan(1);
        }
      }),
    );
  });

  it('acercarse agranda y alejarse encoge, sin cambiar de lado', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0.05, max: 1, noNaN: true }),
        fc.double({ min: 4, max: 20, noNaN: true }),
        fc.double({ min: 1.1, max: 4, noNaN: true }),
        (aUnLado, distancia, veces) => {
          const desde = (d: number): number =>
            proyectar(
              camaraDe({ mira: [0, 0, 0], distancia: d, grados: 0, altura: 0 }, { ancho: 400, alto: 300 }),
              [aUnLado, 0, 0],
            ).x - 0.5;
          expect(desde(distancia)).toBeGreaterThan(0);
          expect(desde(distancia) / desde(distancia * veces)).toBeCloseTo(veces, 8);
        },
      ),
    );
  });

  it('pasar de la página al montaje conserva las distancias', () => {
    fc.assert(
      fc.property(vector, vector, grados, altura, (a, b, g, h) => {
        const ejes = ejesDe(g, h);
        expect(largo(resta(enElMontaje(ejes, a), enElMontaje(ejes, b)))).toBeCloseTo(largo(resta(a, b)), 8);
        cerca(enElMontaje(ejes, suma(a, b)), suma(enElMontaje(ejes, a), enElMontaje(ejes, b)));
      }),
    );
  });
});

const solido = (id: string, y: number, pieza?: string): Solido => ({
  id,
  forma: 'caja',
  mide: [1, 1, 1],
  material: 'resina',
  en: [0, y, 0],
  ...(pieza === undefined ? {} : { pieza }),
});
const pila = fc
  .array(fc.integer({ min: -20, max: 20 }), { minLength: 1, maxLength: 12 })
  .map((alturas) => alturas.map((y, i) => solido(`s${String(i)}`, y)));

describe('despiece', () => {
  it('lo apartado va de 0 a 1 sin volver atrás, y nunca salen dos turnos a la vez', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 9 }),
        fc.double({ min: 0, max: 1, noNaN: true }),
        fc.double({ min: 0, max: 1, noNaN: true }),
        (cuantos, x, y) => {
          const [antes, despues] = [Math.min(x, y), Math.max(x, y)];
          const turnos = Array.from({ length: cuantos }, (_, k) => k);
          for (const k of turnos) {
            const [a, b] = [apartado(antes, k, cuantos), apartado(despues, k, cuantos)];
            expect(a).toBeGreaterThanOrEqual(0);
            expect(b).toBeLessThanOrEqual(1);
            expect(b).toBeGreaterThanOrEqual(a);
          }
          const enCamino = turnos.filter((k) => {
            const cuanto = apartado(antes, k, cuantos);
            return cuanto > 0 && cuanto < 1;
          });
          expect(enCamino.length).toBeLessThanOrEqual(1);
        },
      ),
    );
  });

  it('despiezar conserva el orden de la pila y deja el mismo aire de más entre cada dos capas', () => {
    fc.assert(
      fc.property(pila, fc.double({ min: 0.1, max: 10, noNaN: true }), (solidos, hueco) => {
        const fuera = despiezar(solidos, { hueco }).map((s) => ({
          antes: s.en[1],
          sube: s.aparte?.[1] ?? 0,
          turno: s.turno,
        }));
        const capas = [...new Set(fuera.map((s) => s.antes))].sort((a, b) => a - b);
        for (const { antes, sube, turno } of fuera) {
          const puesto = capas.indexOf(antes);
          expect(sube).toBeCloseTo(puesto * hueco, 9);
          // La de arriba sale la primera, con turno 0, y la base no sale.
          if (puesto > 0) expect(turno).toBeCloseTo(1 - puesto / (capas.length - 1), 12);
          else expect(turno).toBeUndefined();
        }
      }),
    );
  });

  it('despiezar no mueve la capa de abajo y ninguna adelanta a la que tenía debajo', () => {
    fc.assert(
      fc.property(pila, fc.double({ min: 0, max: 10, noNaN: true }), (solidos, hueco) => {
        const suelo = Math.min(...solidos.map((s) => s.en[1]));
        const fuera = despiezar(solidos, { hueco });
        fuera.forEach((s, i) => {
          expect(s.en).toBe(solidos[i]?.en);
          if (s.en[1] === suelo) expect(s.aparte).toBeUndefined();
          for (const otro of fuera) {
            if (otro.en[1] <= s.en[1]) continue;
            expect(otro.en[1] + (otro.aparte?.[1] ?? 0)).toBeGreaterThan(s.en[1] + (s.aparte?.[1] ?? 0));
          }
        });
      }),
    );
  });

  it('despiezar dos veces es despiezar una', () => {
    fc.assert(
      fc.property(pila, (solidos) => {
        const una = despiezar(solidos, { hueco: 2 });
        const dos = despiezar(una, { hueco: 2 });
        expect(dos.map((s) => s.aparte)).toEqual(una.map((s) => s.aparte));
      }),
    );
  });

  it('los turnos salen sin repetir y de menor a mayor', () => {
    fc.assert(
      fc.property(fc.array(fc.integer({ min: 0, max: 120 }), { maxLength: 20 }), (cuales) => {
        const turnos = turnosDe(
          cuales.map((turno, i) => ({ ...solido(String(i), 0), aparte: [0, 1, 0], turno })),
        );
        expect(turnos).toEqual([...new Set(cuales)].toSorted((a, b) => a - b));
      }),
    );
  });
});
