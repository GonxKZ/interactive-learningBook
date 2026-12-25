import { describe, expect, it } from 'vitest';
import { motor, redDe } from '#dominio/instrumentos/ins-biestable-paso-a-paso/motor.ts';
import type { IdCircuito } from '#dominio/instrumentos/ins-biestable-paso-a-paso/motor.ts';
import { ANCHO, MANDO, planoDe, saleDe, TUBO } from './geometria.ts';
import type { PuertaPuesta, Punto } from './geometria.ts';

const lejosDe = ([x, y]: Punto, [otraX, otraY]: Punto): number => Math.hypot(x - otraX, y - otraY);

/** Los puntos de un cable, uno por unidad del dibujo. */
const recorrer = (puntos: readonly Punto[]): readonly Punto[] =>
  puntos.slice(1).flatMap((hasta, i) => {
    const desde = puntos[i] ?? hasta;
    const pasos = Math.max(1, Math.round(lejosDe(desde, hasta)));
    return Array.from({ length: pasos }, (_, k): Punto => {
      const parte = k / pasos;
      return [desde[0] + (hasta[0] - desde[0]) * parte, desde[1] + (hasta[1] - desde[1]) * parte];
    });
  });

/** Si un punto cae sobre el cuerpo de una puerta, que puede estar girada. */
function estaEncima([x, y]: Punto, { en, gira, medio }: PuertaPuesta): boolean {
  const angulo = (-gira * Math.PI) / 180;
  const [dx, dy] = [x - en[0], y - en[1]];
  const alLargo = dx * Math.cos(angulo) - dy * Math.sin(angulo);
  const alTraves = dx * Math.sin(angulo) + dy * Math.cos(angulo);
  return Math.max(Math.abs(alLargo), Math.abs(alTraves)) < medio - 1;
}

/** Lo que deja a un dibujo la mitad de una página del libro, en píxeles. */
const MEDIA_PAGINA = 215;

const CIRCUITOS: readonly (readonly [circuito: IdCircuito, inversores: number])[] = [
  ['anillo', 2],
  ['anillo', 3],
  ['anillo', 5],
  ['sr', 2],
  ['latch', 2],
  ['flanco', 2],
];

describe.each(CIRCUITOS)('el plano de %s, con %i', (circuito, inversores) => {
  const red = redDe({ circuito, inversores });
  const plano = planoDe({ circuito, inversores });
  const puerta = (id: string) => plano.puertas.find((una) => una.id === id);

  it('tiene cada puerta en un sitio, y ninguna de más', () => {
    expect(plano.puertas.map(({ id }) => id).toSorted()).toEqual(red.map(({ salida }) => salida).toSorted());
  });

  it('dibuja todo lo que se puede señalar', () => {
    const estado = motor.iniciar({ circuito, inversores, guarda: 0, entradas: {}, guion: [] });
    const dibujadas = [...plano.mandos, ...plano.puertas, ...plano.cajas].flatMap(({ id }) => id ?? []);
    const partes = motor.piezas(estado).flatMap((id) => [id, ...(motor.examinar(estado, id)?.partes ?? [])]);
    expect(dibujadas.toSorted()).toEqual(partes.toSorted());
  });

  it('lleva un cable a cada entrada, desde quien la da', () => {
    const uniones = red.flatMap(({ salida, entradas }) =>
      [...new Set(entradas)].map((entrada) => `${entrada} ${salida}`),
    );
    expect(plano.cables.map(({ desde, hacia }) => `${desde} ${hacia}`).toSorted()).toEqual(
      uniones.toSorted(),
    );
    for (const { desde, hacia, puntos } of plano.cables) {
      const [primero, ultimo] = [puntos[0], puntos.at(-1)];
      const [origen, destino] = [puerta(desde), puerta(hacia)];
      const mando = plano.mandos.find(({ id }) => id === desde);
      if (primero === undefined || ultimo === undefined || destino === undefined)
        throw new Error(`Al cable de ${desde} a ${hacia} le falta algo`);
      if (origen !== undefined) expect(lejosDe(primero, saleDe(origen))).toBeLessThan(0.01);
      if (mando !== undefined) {
        expect(primero[0]).toBeCloseTo(mando.en[0] + MANDO.ancho / 2);
        expect(Math.abs(primero[1] - mando.en[1])).toBeLessThan(MANDO.alto / 2);
      }
      // Las entradas están en el lomo, a los dos lados del centro.
      const lejos = lejosDe(ultimo, destino.en);
      expect(lejos).toBeGreaterThan(destino.medio - 0.01);
      expect(lejos).toBeLessThan(destino.medio * 1.12);
    }
  });

  it('no pasa ningún cable por encima de una puerta', () => {
    for (const { desde, hacia, puntos } of plano.cables)
      for (const punto of recorrer(puntos).slice(3, -3))
        for (const una of plano.puertas)
          expect(estaEncima(punto, una) ? `${desde} ${hacia} pisa ${una.id}` : null).toBeNull();
  });

  it('dos cables que llevan cosas distintas solo se tocan al cruzarse', () => {
    const recorridos = plano.cables.map(({ desde, hacia, puntos }) => ({
      desde,
      nombre: `${desde} ${hacia}`,
      puntos: recorrer(puntos),
    }));
    for (const [i, uno] of recorridos.entries())
      for (const otro of recorridos.slice(i + 1)) {
        if (uno.desde === otro.desde) continue;
        const juntos = uno.puntos.filter((punto) =>
          otro.puntos.some((ajeno) => lejosDe(punto, ajeno) < TUBO),
        ).length;
        // Lo que se tocan dos tubos que se cruzan a treinta grados. Más tumbados, no se sabe cuál sigue por dónde.
        expect(juntos > 4 * TUBO ? `${uno.nombre} va montado en ${otro.nombre}` : null).toBeNull();
      }
  });

  it('no se sale del dibujo', () => {
    const cosas = [
      ...plano.puertas.map(({ en, medio }) => ({ en, mitad: [medio, medio] as const })),
      ...plano.mandos.map(({ en }) => ({ en, mitad: [MANDO.ancho / 2, MANDO.alto / 2] as const })),
      ...plano.cables.flatMap(({ puntos }) => puntos.map((en) => ({ en, mitad: [2, 2] as const }))),
      ...plano.rotulos.map(({ en, texto }) => ({ en, mitad: [texto.length * 3.6, 7] as const })),
    ];
    for (const { en, mitad } of cosas) {
      expect(en[0] - mitad[0]).toBeGreaterThanOrEqual(0);
      expect(en[0] + mitad[0]).toBeLessThanOrEqual(ANCHO);
      expect(en[1] - mitad[1]).toBeGreaterThanOrEqual(0);
      expect(en[1] + mitad[1]).toBeLessThanOrEqual(plano.alto);
    }
  });

  it('se acierta con el dedo en media página', () => {
    const escala = MEDIA_PAGINA / ANCHO;
    for (const { medio } of plano.puertas) expect(2 * medio * escala).toBeGreaterThanOrEqual(24);
    expect(MANDO.ancho * escala).toBeGreaterThanOrEqual(24);
    for (const [i, una] of plano.puertas.entries())
      for (const otra of plano.puertas.slice(i + 1))
        expect(lejosDe(una.en, otra.en)).toBeGreaterThan(una.medio + otra.medio);
  });
});
