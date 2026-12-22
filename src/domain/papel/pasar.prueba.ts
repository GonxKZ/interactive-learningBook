import { describe, expect, it } from 'vitest';
import { hojaAlPasar, llevar, PERSPECTIVA } from './pasar.ts';
import type { Franja, Plano } from './pasar.ts';

const pagina = { ancho: 620, alto: 860 };
const { ancho, alto } = pagina;
const franjasDe = (avance: number, agarre: number, n = 12): readonly Franja[] =>
  hojaAlPasar(avance, agarre, pagina).franjas(n);
const momentos = [0.08, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95];

/** Lo que ha girado una franja, en radianes. Solo vale si se coge por el medio, que es cuando gira sin torcerse. */
const giroDe = ({ matriz }: Franja): number => Math.atan2(matriz[2] ?? NaN, matriz[0] ?? NaN);

/** Por dónde va un degradado de CSS en un punto de la página: 0 en su primer tope posible, 1 en el último. */
function enElDegradado({ grados }: Franja['degradado'], [x, y]: Plano): number {
  const a = (grados * Math.PI) / 180;
  const largo = Math.abs(ancho * Math.sin(a)) + Math.abs(alto * Math.cos(a));
  return ((x * ancho - ancho / 2) * Math.sin(a) - (y * alto - alto / 2) * Math.cos(a)) / largo + 0.5;
}

describe('cómo se levanta', () => {
  it('cogida por el medio gira alrededor del lomo, y el borde va por delante', () => {
    for (const avance of momentos) {
      const giros = franjasDe(avance, 0.5).map(giroDe);
      giros.forEach((giro, i) => {
        expect(giro).toBeGreaterThanOrEqual((giros[i - 1] ?? 0) - 1e-9);
        expect(giro).toBeLessThanOrEqual(Math.PI + 1e-9);
      });
      expect(giros.at(-1) ?? 0).toBeGreaterThan(giros[0] ?? 0);
    }
  });

  it('a mitad del paso el borde ha girado casi del todo y el lomo apenas ha empezado', () => {
    const franjas = franjasDe(0.5, 0.5, 40);
    const [lomo, borde] = [franjas[0], franjas.at(-1)];
    if (lomo === undefined || borde === undefined) throw new Error('No hay franjas');
    // 0,925 y 0,075 de camino, que con la entrada y la salida suaves son 0,984 y 0,016 de vuelta.
    expect(giroDe(borde) / Math.PI).toBeCloseTo(0.984, 1);
    expect(giroDe(lomo) / Math.PI).toBeCloseTo(0.016, 1);
  });

  it('nunca se pasa de los extremos aunque se le pida', () => {
    expect(franjasDe(-3, 0.5)).toEqual(franjasDe(0, 0.5));
    expect(franjasDe(7, 0.5)).toEqual(franjasDe(1, 0.5));
    expect(franjasDe(0.4, 9)).toEqual(franjasDe(0.4, 1));
    expect(franjasDe(0.4, -9)).toEqual(franjasDe(0.4, 0));
  });

  it('coger por arriba es el reflejo de coger por abajo', () => {
    for (const avance of momentos) {
      const [arriba, abajo] = [franjasDe(avance, 0), franjasDe(avance, 1)];
      expect(arriba).toHaveLength(abajo.length);
      arriba.forEach((franja, i) => {
        const otra = abajo[i]?.matriz ?? [];
        for (const y of [0, 0.3, 1]) {
          const p = llevar(franja.matriz, [ancho, y * alto]);
          const q = llevar(otra, [ancho, (1 - y) * alto]);
          expect(p[0]).toBeCloseTo(q[0], 6);
          expect(p[1]).toBeCloseTo(alto - q[1], 6);
          expect(p[2]).toBeCloseTo(q[2], 6);
        }
      });
    }
  });

  it('el lector ve el anverso hasta que la franja le da la espalda', () => {
    for (const avance of momentos) {
      for (const agarre of [0, 0.5, 1]) {
        for (const { recorte, matriz, cara } of franjasDe(avance, agarre)) {
          const medio = recorte.reduce<Plano>(
            (t, [x, y]) => [t[0] + (x * ancho) / recorte.length, t[1] + (y * alto) / recorte.length],
            [0, 0],
          );
          const [x, y, z] = llevar(matriz, medio);
          const [ux, uy, uz] = llevar(matriz, [medio[0] + 1, medio[1]]);
          const [vx, vy, vz] = llevar(matriz, [medio[0], medio[1] + 1]);
          const [a, b, c] = [ux - x, uy - y, uz - z];
          const [d, e, f] = [vx - x, vy - y, vz - z];
          const haciaElOjo =
            -x * (b * f - c * e) +
            (alto / 2 - y) * (c * d - a * f) +
            (PERSPECTIVA * alto - z) * (a * e - b * d);
          expect(cara).toBe(haciaElOjo >= 0 ? 'anverso' : 'reverso');
        }
      }
    }
  });
});

describe('la luz de la hoja', () => {
  it('es la de una página girada bajo el flexo, comparada con la página plana', () => {
    for (const avance of momentos) {
      for (const franja of franjasDe(avance, 0.5, 60)) {
        const giro = giroDe(franja);
        const recibe = 0.6 * Math.cos(giro) + 0.62 * Math.sin(giro);
        const luz = (franja.cara === 'anverso' ? recibe : -recibe) - 0.6;
        // Cada franja gira tres grados como mucho: en sus bordes la luz no se aparta más que eso.
        for (const suya of franja.luz) expect(Math.abs(suya - Math.max(-1, luz))).toBeLessThan(0.05);
      }
    }
  });

  it('el degradado va de un borde al otro de la franja, perpendicular a la recta por la que se dobla', () => {
    for (const avance of momentos) {
      for (const agarre of [0, 0.3, 0.5, 0.8, 1]) {
        franjasDe(avance, agarre).forEach(({ recorte, degradado }, i, todas) => {
          expect(degradado.a).toBeGreaterThan(degradado.de);
          const sitios = recorte.map((p) => enElDegradado(degradado, p));
          if (i === 0 || i === todas.length - 1) return;
          // Las rectas salen en abanico y el degradado sigue la de en medio: en las esquinas se aparta un poco.
          const holgura = agarre === 0.5 ? 1e-9 : 0.03;
          const enEl = (tope: number, margen: number): number =>
            sitios.filter((t) => Math.abs(t - tope) < margen).length;
          expect(enEl(degradado.de, holgura)).toBeGreaterThanOrEqual(2);
          expect(enEl(degradado.a, holgura + 1 / ancho)).toBeGreaterThanOrEqual(2);
        });
      }
    }
  });
});

describe('la sombra', () => {
  it('llega hasta donde la proyecta la luz desde cada punto de la hoja', () => {
    for (const avance of momentos) {
      let [derecha, izquierda] = [0, 0];
      for (const { recorte, matriz } of franjasDe(avance, 0.5, 60)) {
        for (const [px, py] of recorte) {
          const [x, , z] = llevar(matriz, [px * ancho, py * alto]);
          if (z < 0.5) continue;
          derecha = Math.max(derecha, (x + (z * 0.62) / 0.6) / ancho);
          izquierda = Math.max(izquierda, -x / ancho);
        }
      }
      const { sombra } = hojaAlPasar(avance, 0.5, pagina);
      const cae = (cual: 'derecha' | 'izquierda'): number =>
        sombra.find((s) => s.pagina === cual)?.hasta[0] ?? 0;
      expect(Math.abs(cae('derecha') - Math.min(1, derecha))).toBeLessThan(0.03);
      // A la izquierda se suma la penumbra del borde: como mucho, seis centésimas.
      expect(cae('izquierda')).toBeGreaterThanOrEqual(Math.min(1, izquierda) - 0.03);
      expect(cae('izquierda')).toBeLessThan(izquierda + 0.09);
    }
  });

  it('sale del lomo, cabe en la página y cogida por el medio es igual arriba que abajo', () => {
    for (const avance of momentos) {
      for (const agarre of [0, 0.5, 1]) {
        for (const { desde, hasta, fuerza, difumina } of hojaAlPasar(avance, agarre, pagina).sombra) {
          expect(desde).toEqual([0, 0]);
          for (const lejos of hasta) {
            expect(lejos).toBeGreaterThanOrEqual(0);
            expect(lejos).toBeLessThanOrEqual(1);
          }
          if (agarre === 0.5) expect(hasta[0]).toBeCloseTo(hasta[1], 12);
          expect(fuerza).toBeGreaterThan(0);
          expect(fuerza).toBeLessThanOrEqual(1);
          expect(difumina).toBeGreaterThan(0);
        }
      }
    }
  });

  it('cuanto más alta la hoja, más floja y más difuminada', () => {
    const derecha = (avance: number): { fuerza: number; difumina: number } => {
      const suya = hojaAlPasar(avance, 0.5, pagina).sombra.find((s) => s.pagina === 'derecha');
      if (suya === undefined) throw new Error('No hay sombra a la derecha');
      return suya;
    };
    const [baja, alta] = [derecha(0.25), derecha(0.55)];
    expect(alta.difumina).toBeGreaterThan(baja.difumina);
    expect(alta.fuerza).toBeLessThan(baja.fuerza);
    // Recién cogida, la sombra acaba de nacer.
    expect(derecha(0.08).fuerza).toBeLessThan(baja.fuerza / 2);
    expect(hojaAlPasar(0.02, 0.5, pagina).sombra).toEqual([]);
  });

  it('al cogerla por la otra esquina, la sombra es la misma del revés', () => {
    for (const avance of momentos) {
      const [abajo, arriba] = [1, 0].map((agarre) => hojaAlPasar(avance, agarre, pagina).sombra);
      expect(arriba?.map(({ hasta: [a, b], ...resto }) => ({ ...resto, hasta: [b, a] }))).toEqual(abajo);
    }
    const { sombra } = hojaAlPasar(0.7, 1, pagina);
    const [deArriba, deAbajo] = sombra.find((s) => s.pagina === 'izquierda')?.hasta ?? [0, 0];
    expect(deAbajo).not.toBeCloseTo(deArriba, 3);
  });

  it('no hay sombra con la hoja posada, ni antes de cogerla ni después de soltarla', () => {
    expect(hojaAlPasar(0, 0.5, pagina).sombra).toEqual([]);
    expect(hojaAlPasar(1, 0.5, pagina).sombra).toEqual([]);
  });
});
