import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { colocar } from './colocar.ts';
import type { Caja, Entorno } from './colocar.ts';

const MARGEN = 8;

const caso = fc
  .record({
    ancho: fc.integer({ min: 280, max: 2560 }),
    alto: fc.integer({ min: 280, max: 1600 }),
    reservaArriba: fc.constantFrom(0, 52, 64),
    conColumna: fc.boolean(),
    anchoPreferido: fc.integer({ min: 200, max: 520 }),
    altoNatural: fc.integer({ min: 40, max: 2000 }),
    altoMinimo: fc.integer({ min: 80, max: 220 }),
    // Posición de la palabra relativa a la ventana: puede estar fuera, por encima o por debajo.
    fila: fc.double({ min: -0.5, max: 1.5, noNaN: true }),
    columnaRelativa: fc.double({ min: 0, max: 1, noNaN: true }),
    anchoPalabra: fc.integer({ min: 8, max: 240 }),
    altoPalabra: fc.integer({ min: 16, max: 60 }),
  })
  .map((datos) => {
    const anchoColumna = Math.min(datos.ancho - 2 * MARGEN, 720);
    const izquierdaColumna = Math.max(MARGEN, Math.round((datos.ancho - anchoColumna) / 2.6));
    const columna = { izquierda: izquierdaColumna, derecha: izquierdaColumna + anchoColumna };
    const anchoPalabra = Math.min(datos.anchoPalabra, anchoColumna);
    const izquierda = columna.izquierda + Math.round((anchoColumna - anchoPalabra) * datos.columnaRelativa);
    const arriba = Math.round(datos.alto * datos.fila);
    const ancla: Caja = {
      izquierda,
      derecha: izquierda + anchoPalabra,
      arriba,
      abajo: arriba + datos.altoPalabra,
    };
    const entorno: Entorno = {
      ventana: { ancho: datos.ancho, alto: datos.alto },
      reservaArriba: datos.reservaArriba,
      margen: MARGEN,
      separacion: 6,
      columna: datos.conColumna ? columna : null,
    };
    const medidas = {
      anchoPreferido: datos.anchoPreferido,
      altoNatural: datos.altoNatural,
      altoMinimo: datos.altoMinimo,
    };
    return { ancla, entorno, medidas };
  });

const visible = (ancla: Caja, { ventana }: Entorno) => ancla.abajo > 0 && ancla.arriba < ventana.alto;
const seCruzan = (a: Caja, b: Caja) =>
  a.izquierda < b.derecha && b.izquierda < a.derecha && a.arriba < b.abajo && b.arriba < a.abajo;

describe('una ficha abierta', () => {
  it('nunca se sale de la ventana ni se mete bajo la barra fija', () => {
    fc.assert(
      fc.property(caso, fc.boolean(), ({ ancla, entorno, medidas }, sinAncla) => {
        const sitio = colocar(sinAncla ? null : ancla, entorno, medidas, { desplazar: false });
        if (sitio.modo === 'desplazar') throw new Error('No debía pedir desplazar');
        const { ancho, alto } = entorno.ventana;
        expect(sitio.x).toBeGreaterThanOrEqual(MARGEN);
        expect(sitio.x + sitio.ancho).toBeLessThanOrEqual(ancho - MARGEN);
        expect(sitio.y).toBeGreaterThanOrEqual(Math.max(MARGEN, entorno.reservaArriba + MARGEN));
        expect(sitio.y + sitio.altoMaximo).toBeLessThanOrEqual(alto - MARGEN);
        expect(sitio.altoMaximo).toBeGreaterThanOrEqual(0);
      }),
    );
  });

  it('nunca tapa la palabra que explica', () => {
    fc.assert(
      fc.property(caso, ({ ancla, entorno, medidas }) => {
        const sitio = colocar(ancla, entorno, medidas, { desplazar: false });
        if (sitio.modo === 'desplazar' || !visible(ancla, entorno)) return;
        const ficha: Caja = {
          izquierda: sitio.x,
          derecha: sitio.x + sitio.ancho,
          arriba: sitio.y,
          abajo: sitio.y + Math.min(medidas.altoNatural, sitio.altoMaximo),
        };
        expect(seCruzan(ficha, ancla)).toBe(false);
      }),
    );
  });

  it('si pide desplazar, después cabe con el alto mínimo o con todo el que hay', () => {
    fc.assert(
      fc.property(caso, ({ ancla, entorno, medidas }) => {
        const primero = colocar(ancla, entorno, medidas);
        if (primero.modo !== 'desplazar') return;
        expect(primero.delta).toBeGreaterThan(0);
        const movida = { ...ancla, arriba: ancla.arriba - primero.delta, abajo: ancla.abajo - primero.delta };
        const despues = colocar(movida, entorno, medidas, { desplazar: false });
        if (despues.modo === 'desplazar') throw new Error('No debía pedir desplazar otra vez');
        const arriba = Math.max(MARGEN, entorno.reservaArriba + MARGEN);
        const todo =
          entorno.ventana.alto - MARGEN - (arriba + (ancla.abajo - ancla.arriba) + entorno.separacion);
        expect(despues.altoMaximo).toBeGreaterThanOrEqual(
          Math.min(medidas.altoMinimo, medidas.altoNatural, todo),
        );
      }),
    );
  });
});
