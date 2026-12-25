/** Lo que se pinta, lo que se salta y dónde cae cada píxel, mirado en los sólidos y no en la foto. */
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-sprite-con-mascara/lamina.ts';
import {
  DE_LA_NAVE,
  estadoDelPaso,
  montaje,
  NAVE,
  REPOSO,
  silueta,
} from '#contenido/laminas/lam-sprite-con-mascara/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-sprite-con-mascara/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const LADO = 16;
const buscar = (estado: Estado, cual: string): Solido => {
  const solido = montaje(estado).solidos.find(({ id }) => id === cual);
  if (solido === undefined) throw new Error(`no hay ningún «${cual}»`);
  return solido;
};
const loQueDice = (estado: Estado, cual: string): string =>
  (buscar(estado, cual).impresos ?? []).map(({ texto }) => texto).join(' ');
/** El hueco que tiene un recorte, si lo tiene. */
const huecoDe = (estado: Estado, cual: string) => {
  const solido = buscar(estado, cual);
  return solido.forma === 'hoja' ? (solido.hoja.huecos?.[0] ?? []) : [];
};
/** Si un punto cae dentro de un borde cerrado. */
const dentro = (borde: ReturnType<typeof silueta>, x: number, z: number): boolean =>
  borde.reduce((si, [ax, az], i) => {
    const [bx, bz] = borde[(i + 1) % borde.length] ?? [ax, az];
    return az > z !== bz > z && x < ax + ((z - az) * (bx - ax)) / (bz - az) ? !si : si;
  }, false);

describe('la nave', () => {
  it('es un rectángulo de 16 × 16 números de color', () => {
    expect(NAVE).toHaveLength(LADO);
    for (const renglon of NAVE) expect(renglon).toMatch(/^[.\dA-F]{16}$/u);
  });

  it('el píxel que se sigue es un 14, y el de la esquina no es de la nave', () => {
    expect(Number.parseInt(NAVE[DE_LA_NAVE.fila][DE_LA_NAVE.columna] ?? '', 16)).toBe(14);
    expect(NAVE[0][0]).toBe('.');
  });

  test.prop([fc.integer({ min: 0, max: LADO * LADO })])(
    'su borde deja dentro los píxeles que ya se han pintado, y ninguno más',
    (mirados) => {
      const borde = silueta(mirados);
      const pintados = NAVE.map((renglon, fila) =>
        Array.from(renglon, (cual, columna) => cual !== '.' && fila * LADO + columna < mirados),
      );
      const quedanDentro = NAVE.map((renglon, fila) =>
        Array.from(renglon, (_, columna) => dentro(borde, columna + 0.5, fila + 0.5)),
      );
      expect(quedanDentro).toEqual(pintados);
    },
  );
});

describe('la máscara y la imagen', () => {
  it('el hueco de la plantilla y el del cielo tienen la misma forma', () => {
    const desdeSuEsquina = (cual: string): readonly string[] => {
      const hueco = huecoDe(REPOSO, cual);
      const [x0, z0] = [Math.min(...hueco.map(([x]) => x)), Math.min(...hueco.map(([, z]) => z))];
      return hueco.map(([x, z]) => `${(x - x0).toFixed(3)} ${(z - z0).toFixed(3)}`);
    };
    expect(desdeSuEsquina('plantilla')).toHaveLength(silueta(LADO * LADO).length);
    expect(desdeSuEsquina('cielo')).toEqual(desdeSuEsquina('plantilla'));
  });

  it('con la esquina en (40, 24), el píxel (8, 5) cae en el (48, 29)', () => {
    const [x, , z] = buscar(REPOSO, 'donde-cae').en;
    const [ex, , ez] = buscar(REPOSO, 'respetado').en;
    const pixel = 0.55;
    const [columna, fila] = [
      Number(loQueDice(REPOSO, 'posicion-columna')),
      Number(loQueDice(REPOSO, 'posicion-fila')),
    ];
    expect([columna, fila]).toEqual([40, 24]);
    expect(
      [columna + (x - ex) / pixel, fila + (z - ez) / pixel].map((n) => Math.round(n * 100) / 100),
    ).toEqual([48, 29]);
  });

  it('antes de pintarlo hay cielo, y después, un 14', () => {
    const pasos = lamina.recorridos.find(({ id }) => id === 'uno-que-se-pinta')?.pasos ?? [];
    const dicen = pasos.map((_, i) => loQueDice(estadoDelPaso('uno-que-se-pinta', i), 'pintado-numero'));
    const cielo = loQueDice(REPOSO, 'respetado-numero');
    expect(dicen).toEqual([cielo, cielo, cielo, '14', '14']);
  });

  it('el de la esquina se queda como estaba', () => {
    expect(loQueDice(REPOSO, 'hueco-numero')).toBe('0');
    expect(loQueDice(REPOSO, 'cero-numero')).toBe('0');
    expect(loQueDice(REPOSO, 'respetado-numero')).not.toBe('0');
  });
});
