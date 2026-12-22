import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { ampliar, contiene, cruzaElInterior, puntoDentro, seSolapan } from './geometria.ts';
import type { Caja, Punto } from './geometria.ts';
import { trazarCamino } from './trazado.ts';
import type { PeticionDeCamino } from './trazado.ts';

const LIENZO: Caja = { x: 0, y: 0, ancho: 400, alto: 300 };

/** Cajas que no se pisan, colocadas al azar dentro del lienzo. */
const cajasSueltas = fc
  .array(
    fc.record({
      x: fc.integer({ min: 0, max: 360 }),
      y: fc.integer({ min: 0, max: 270 }),
      ancho: fc.integer({ min: 4, max: 80 }),
      alto: fc.integer({ min: 4, max: 60 }),
    }),
    { minLength: 2, maxLength: 14 },
  )
  .map((candidatas) =>
    candidatas
      .map((caja) => ({
        ...caja,
        ancho: Math.min(caja.ancho, 400 - caja.x),
        alto: Math.min(caja.alto, 300 - caja.y),
      }))
      .reduce<Caja[]>(
        (puestas, caja) => (puestas.some((otra) => seSolapan(otra, caja)) ? puestas : [...puestas, caja]),
        [],
      ),
  )
  .filter((cajas) => cajas.length >= 2);

const peticiones = fc
  .tuple(cajasSueltas, fc.integer({ min: 0, max: 8 }))
  .map(([[desde, hacia, ...obstaculos], holgura]): PeticionDeCamino => ({
    desde: desde ?? LIENZO,
    hacia: hacia ?? LIENZO,
    obstaculos,
    lienzo: LIENZO,
    holgura,
  }));

const tramos = (camino: readonly Punto[]): readonly (readonly [Punto, Punto])[] =>
  camino.slice(1).map((b, i) => [camino[i] ?? b, b] as const);

const enElBorde = (p: Punto, caja: Caja): boolean =>
  puntoDentro(p, caja, 'con-borde') && !puntoDentro(p, caja, 'sin-borde');

describe('leyes del trazado', () => {
  test.prop([peticiones])('cada tramo es horizontal o vertical', (peticion) => {
    for (const [a, b] of tramos(trazarCamino(peticion) ?? [])) expect(a.x === b.x || a.y === b.y).toBe(true);
  });

  test.prop([peticiones])('empieza en el borde de una pieza y acaba en el de la otra', (peticion) => {
    const camino = trazarCamino(peticion);
    if (camino === null) return;
    expect(enElBorde(camino[0], peticion.desde)).toBe(true);
    expect(enElBorde(camino.at(-1) ?? camino[0], peticion.hacia)).toBe(true);
  });

  test.prop([peticiones])('nunca entra en un obstáculo ni se le acerca más que la holgura', (peticion) => {
    const muros = peticion.obstaculos.map((obstaculo) => ampliar(obstaculo, peticion.holgura - 1e-6));
    for (const [a, b] of tramos(trazarCamino(peticion) ?? [])) {
      for (const muro of muros) expect(cruzaElInterior(a, b, muro)).toBe(false);
    }
  });

  test.prop([peticiones])('nunca atraviesa las dos piezas que une', (peticion) => {
    for (const [a, b] of tramos(trazarCamino(peticion) ?? [])) {
      expect(cruzaElInterior(a, b, peticion.desde)).toBe(false);
      expect(cruzaElInterior(a, b, peticion.hacia)).toBe(false);
    }
  });

  test.prop([peticiones])('no sale del lienzo', (peticion) => {
    for (const p of trazarCamino(peticion) ?? []) expect(puntoDentro(p, LIENZO, 'con-borde')).toBe(true);
  });

  test.prop([peticiones])('no repite puntos ni deja codos de más', (peticion) => {
    const camino = trazarCamino(peticion) ?? [];
    if (camino.length <= 2) return;
    for (const [a, b] of tramos(camino)) expect(a.x !== b.x || a.y !== b.y).toBe(true);
    for (let i = 2; i < camino.length; i += 1) {
      const [p, q, r] = [camino[i - 2], camino[i - 1], camino[i]];
      if (p === undefined || q === undefined || r === undefined) continue;
      expect((p.x === q.x && q.x === r.x) || (p.y === q.y && q.y === r.y)).toBe(false);
    }
  });

  test.prop([peticiones])('la misma petición da el mismo camino', (peticion) => {
    expect(trazarCamino(peticion)).toEqual(
      trazarCamino({ ...peticion, obstaculos: [...peticion.obstaculos] }),
    );
  });

  test.prop([cajasSueltas.map((cajas) => cajas.slice(0, 2))])(
    'sin nada en medio, dos piezas sueltas siempre se pueden unir',
    ([desde, hacia]) => {
      if (desde === undefined || hacia === undefined) return;
      if (contiene(LIENZO, desde) && contiene(LIENZO, hacia)) {
        expect(trazarCamino({ desde, hacia, obstaculos: [], lienzo: LIENZO, holgura: 0 })).not.toBeNull();
      }
    },
  );
});
