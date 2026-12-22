import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { cruz, largo, punto, resta, suma } from '../montaje/algebra.ts';
import { anchoDeLetra } from '../montaje/camara.ts';
import type { Hoja, V3 } from '../montaje/montaje.ts';
import { doblar, triangular } from './doblar.ts';
import type { HojaDoblada, Pano, Plano } from './doblar.ts';

const [ANCHO, FONDO] = [6, 4];
const contorno: readonly Plano[] = [
  [0, 0],
  [ANCHO, 0],
  [ANCHO, FONDO],
  [0, FONDO],
];
const entre = (min: number, max: number): fc.Arbitrary<number> => fc.double({ min, max, noNaN: true });

/** Una ventana en cada casilla de tres por dos, sin tocarse, escrita en un sentido o en el otro. */
const ventanas = fc.array(
  fc.record({
    hay: fc.boolean(),
    x: entre(0.1, 0.8),
    z: entre(0.1, 0.8),
    ancho: entre(0.2, 1),
    fondo: entre(0.2, 1),
    alReves: fc.boolean(),
  }),
  { minLength: 6, maxLength: 6 },
);
const enSuCasilla = (
  casillas: readonly (typeof ventanas extends fc.Arbitrary<infer L> ? L : never)[number][],
) =>
  casillas.flatMap(({ hay, x, z, ancho, fondo, alReves }, i): (readonly Plano[])[] => {
    if (!hay) return [];
    const [x0, z0] = [(i % 3) * 2 + x, Math.floor(i / 3) * 2 + z];
    const lazo = [
      [x0, z0],
      [x0 + ancho, z0],
      [x0 + ancho, z0 + fondo],
      [x0, z0 + fondo],
    ] as const;
    return [alReves ? lazo.toReversed() : lazo];
  });

/** Una recta cualquiera que pasa cerca del centro de la hoja. */
const pliegue = fc
  .record({ x: entre(2, 4), z: entre(1.4, 2.6), hacia: entre(0, Math.PI * 2), grados: entre(-160, 160) })
  .map(({ x, z, hacia, grados }) => {
    const [dx, dz] = [Math.cos(hacia) * 3, Math.sin(hacia) * 3];
    return { de: [x - dx, z - dz], a: [x + dx, z + dz], grados } as const;
  });
type Pliegue = typeof pliegue extends fc.Arbitrary<infer P> ? P : never;

/** Lo que un punto queda a la izquierda de la recta: hacia arriba de la página si la recta va hacia la derecha. */
function aLaIzquierda({ de, a }: Pliegue, [x, z]: Plano): number {
  const [dx, dz] = [a[0] - de[0], a[1] - de[1]];
  return ((x - de[0]) * dz - (z - de[1]) * dx) / Math.hypot(dx, dz);
}

/** La fórmula de Rodrigues: girar un punto alrededor de la recta del pliegue, levantando lo de la izquierda. */
function girado({ de, a, grados }: Pliegue, p: V3, h: number): V3 {
  const [dx, dz] = [a[0] - de[0], a[1] - de[1]];
  const l = Math.hypot(dx, dz);
  const eje: V3 = [dx / l, 0, dz / l];
  const angulo = (grados * Math.PI) / 180;
  const v = resta(p, [de[0], h, de[1]]);
  const [c, s] = [Math.cos(angulo), Math.sin(angulo)];
  const alLado = cruz(eje, v);
  const aLoLargo = punto(eje, v) * (1 - c);
  return suma(
    [de[0], h, de[1]],
    [
      v[0] * c + alLado[0] * s + eje[0] * aLoLargo,
      v[1] * c + alLado[1] * s + eje[1] * aLoLargo,
      v[2] * c + alLado[2] * s + eje[2] * aLoLargo,
    ],
  );
}

/**
 * Los triángulos de toda la hoja, orientados hacia fuera por el orden en que se recorre su contorno. No vale mirar su
 * normal: pegado a un doblez, un triángulo de unas milésimas puede quedar vuelto sobre sí mismo.
 */
function triangulosDe({ haz, enves, canto }: HojaDoblada): readonly (readonly [V3, V3, V3])[] {
  const abanico =
    (vuelto: boolean) =>
    ({ esquinas }: Pano): readonly (readonly [V3, V3, V3])[] => {
      const [a, ...resto] = esquinas;
      return resto.slice(1).flatMap((c, i) => {
        const b = resto[i];
        if (a === undefined || b === undefined) return [];
        return [vuelto ? ([a, c, b] as const) : ([a, b, c] as const)];
      });
    };
  return [...haz.flatMap(abanico(true)), ...enves.flatMap(abanico(false)), ...canto.flatMap(abanico(true))];
}

const areaDe = (p: readonly Plano[]): number =>
  Math.abs(
    p.reduce(
      (t, [x, z], i) => t + x * (p[(i + 1) % p.length]?.[1] ?? 0) - z * (p[(i + 1) % p.length]?.[0] ?? 0),
      0,
    ),
  ) / 2;

describe('triangular', () => {
  it('con las ventanas que sean, cada punto del papel cae en un solo triángulo, y los de las ventanas, en ninguno', () => {
    fc.assert(
      fc.property(
        ventanas,
        fc.boolean(),
        fc.array(fc.tuple(entre(0.001, ANCHO - 0.001), entre(0.001, FONDO - 0.001)), {
          minLength: 30,
          maxLength: 30,
        }),
        (casillas, alReves, sitios) => {
          const huecos = enSuCasilla(casillas);
          const trozos = triangular(alReves ? contorno.toReversed() : contorno, huecos);
          const total = ANCHO * FONDO - huecos.reduce((t, hueco) => t + areaDe(hueco), 0);
          expect(trozos.reduce((t, trozo) => t + areaDe(trozo), 0)).toBeCloseTo(total, 8);
          for (const trozo of trozos) expect(trozo).toHaveLength(3);
          for (const [x, z] of sitios) {
            const enVentana = huecos.some((hueco) => {
              const [xs, zs] = [hueco.map((p) => p[0]), hueco.map((p) => p[1])];
              return x > Math.min(...xs) && x < Math.max(...xs) && z > Math.min(...zs) && z < Math.max(...zs);
            });
            const lados = trozos.map((trozo) =>
              trozo.map((a, i) => {
                const b = trozo[(i + 1) % 3] ?? a;
                return (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]);
              }),
            );
            // Lo que cae justo en una arista es de los dos: no cuenta.
            if (lados.some((suyos) => suyos.some((v) => Math.abs(v) < 1e-9))) continue;
            const veces = lados.filter(
              (suyos) => suyos.every((v) => v > 0) || suyos.every((v) => v < 0),
            ).length;
            expect(veces).toBe(enVentana ? 0 : 1);
          }
        },
      ),
    );
  });
});

describe('doblar por una recta cualquiera', () => {
  it('no deja rendijas y no gana ni pierde papel', () => {
    fc.assert(
      fc.property(pliegue, ventanas, entre(0.01, 0.05), (suyo, casillas, grosor) => {
        const huecos = enSuCasilla(casillas);
        const doblada = doblar({ contorno, huecos, pliegues: [suyo] }, grosor);
        let [fuera, volumen]: [V3, number] = [[0, 0, 0], 0];
        for (const [a, b, c] of triangulosDe(doblada)) {
          const n = cruz(resta(b, a), resta(c, a));
          fuera = suma(fuera, n);
          volumen += punto(a, n) / 6;
        }
        // En un cuerpo cerrado, lo que mira hacia un lado se compensa con lo que mira hacia el contrario.
        expect(largo(fuera)).toBeLessThan(1e-9);
        const papel = ANCHO * FONDO - huecos.reduce((t, hueco) => t + areaDe(hueco), 0);
        expect(Math.abs(volumen - papel * grosor)).toBeLessThan(papel * grosor * 0.01);
      }),
    );
  });

  it('lo de la derecha no se mueve, y lo de la izquierda gira entero alrededor de la recta', () => {
    const grosor = 1e-5;
    fc.assert(
      fc.property(pliegue, (suyo) => {
        const { haz } = doblar({ contorno, pliegues: [suyo] }, grosor);
        for (const { plano, esquinas } of haz) {
          plano.forEach((p, i) => {
            const lejos = aLaIzquierda(suyo, p);
            if (Math.abs(lejos) < grosor * 3) return;
            const tumbado: V3 = [p[0], grosor, p[1]];
            const donde = lejos < 0 ? tumbado : girado(suyo, tumbado, grosor / 2);
            expect(largo(resta(esquinas[i] ?? [NaN, NaN, NaN], donde))).toBeLessThan(grosor * 5);
          });
        }
      }),
    );
  });

  it('el segundo pliegue levanta lo suyo, y el primero se lo lleva todo', () => {
    const grosor = 1e-5;
    fc.assert(
      fc.property(entre(-150, 150), entre(-150, 150), entre(-0.5, 0.5), (uno, otro, tuerce) => {
        // Dos rectas de arriba abajo que no se cruzan dentro de la hoja: a la izquierda queda la x menor.
        const primero = { de: [4, FONDO], a: [4 + tuerce, 0], grados: uno } as const;
        const segundo = { de: [2, FONDO], a: [2 - tuerce, 0], grados: otro } as const;
        const { haz } = doblar({ contorno, pliegues: [primero, segundo] }, grosor);
        for (const { plano, esquinas } of haz) {
          plano.forEach((p, i) => {
            const [a, b] = [aLaIzquierda(primero, p), aLaIzquierda(segundo, p)];
            if (Math.min(Math.abs(a), Math.abs(b)) < grosor * 3) return;
            let donde: V3 = [p[0], grosor, p[1]];
            if (b > 0) donde = girado(segundo, donde, grosor / 2);
            if (a > 0) donde = girado(primero, donde, grosor / 2);
            expect(largo(resta(esquinas[i] ?? [NaN, NaN, NaN], donde))).toBeLessThan(grosor * 12);
          });
        }
      }),
    );
  });

  it('las dos caras van paralelas, separadas por el grosor, y el canto mira hacia fuera en perpendicular', () => {
    fc.assert(
      fc.property(pliegue, ventanas, (suyo, casillas) => {
        const grosor = 0.04;
        const { haz, enves, canto } = doblar(
          { contorno, huecos: enSuCasilla(casillas), pliegues: [suyo] },
          grosor,
        );
        expect(enves).toHaveLength(haz.length);
        haz.forEach((arriba, i) => {
          const abajo = enves[i];
          expect(largo(arriba.normal)).toBeCloseTo(1, 9);
          expect(punto(arriba.normal, abajo?.normal ?? [0, 0, 0])).toBeCloseTo(-1, 9);
          arriba.esquinas.forEach((p, k) => {
            const cruza = resta(p, abajo?.esquinas[k] ?? [NaN, NaN, NaN]);
            expect(punto(cruza, arriba.normal)).toBeCloseTo(grosor, 9);
          });
          // Cada cara es plana: todas sus esquinas están a la misma altura de su normal.
          const [primera = [0, 0, 0]] = arriba.esquinas;
          for (const p of arriba.esquinas) expect(punto(resta(p, primera), arriba.normal)).toBeCloseTo(0, 9);
        });
        for (const { esquinas, normal } of canto) {
          const [a, b] = esquinas;
          expect(largo(normal)).toBeCloseTo(1, 9);
          if (a !== undefined && b !== undefined) expect(punto(resta(b, a), normal)).toBeCloseTo(0, 1);
        }
      }),
    );
  });
});

describe('el doblez', () => {
  it('no es una arista viva: seis quiebros iguales repartidos en cinco gruesos de papel', () => {
    const grosor = 0.03;
    const suyo = { de: [3, FONDO], a: [3, 0], grados: 90 } as const;
    const { haz } = doblar({ contorno, pliegues: [suyo] }, grosor);
    const equis = new Set(haz.flatMap(({ plano }) => plano.map(([x]) => Math.round(x * 1e6) / 1e6)));
    const cortes = [...equis].filter((x) => x > 0 && x < ANCHO).sort((a, b) => a - b);
    expect(cortes).toHaveLength(6);
    cortes.forEach((x, i) => {
      expect(x).toBeCloseTo(3 + ((i + 0.5) / 6 - 0.5) * grosor * 5, 6);
    });
    const alturas = new Set(haz.map(({ normal }) => Math.round((Math.acos(normal[1]) * 180) / Math.PI)));
    expect([...alturas].sort((a, b) => a - b)).toEqual([0, 15, 30, 45, 60, 75, 90]);
  });

  it('un punto repetido en el contorno no deja un canto sin dirección', () => {
    const repetido: Hoja = {
      contorno: [
        [0, 0],
        [ANCHO, 0],
        [ANCHO, 0],
        [ANCHO, FONDO],
        [0, FONDO],
      ],
    };
    const { canto } = doblar(repetido, 0.1);
    expect(canto).toHaveLength(4);
    for (const { normal } of canto) expect(largo(normal)).toBeCloseTo(1, 12);
  });

  it('la letra sin doblar queda centrada en su sitio, con sus cuatro esquinas por orden', () => {
    const impreso = { texto: 'columna', en: [2, 1.5], cuerpo: 0.5 } as const;
    const [letrero] = doblar({ contorno, impresos: [impreso] }, 0.1).letreros;
    const medio = anchoDeLetra('columna', 0.5) / 2;
    const esperado = [
      [2 - medio, 0.1, 1.75],
      [2 + medio, 0.1, 1.75],
      [2 + medio, 0.1, 1.25],
      [2 - medio, 0.1, 1.25],
    ];
    esperado.forEach((donde, i) => {
      donde.forEach((x, eje) => {
        expect(letrero?.esquinas[i]?.[eje]).toBeCloseTo(x, 12);
      });
    });
    expect(letrero?.impreso).toBe(impreso);
    expect(letrero?.normal).toEqual([0, 1, 0]);
  });
});
