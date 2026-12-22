/** Esté donde esté el programa, el papelito se ve entero en la ventana y no tapa la pieza que explica. */
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { dondeCae } from './donde-cae.ts';

const situacion = fc
  .record({
    ancho: fc.integer({ min: 320, max: 1920 }),
    alto: fc.integer({ min: 400, max: 1200 }),
    arriba: fc.integer({ min: -300, max: 900 }),
    altoDelBloque: fc.integer({ min: 40, max: 900 }),
    enBloque: fc.double({ min: 0, max: 1, noNaN: true }),
    altoNatural: fc.integer({ min: 60, max: 700 }),
  })
  .map(({ ancho, alto, arriba, altoDelBloque, enBloque, altoNatural }) => {
    const bloque = { izquierda: 16, derecha: ancho - 16, arriba, abajo: arriba + altoDelBloque };
    const lugar = arriba + Math.floor(enBloque * (altoDelBloque - 20));
    return {
      donde: { bloque, pieza: { izquierda: 60, derecha: 90, arriba: lugar, abajo: lugar + 20 } },
      entorno: { ventana: { ancho, alto }, reservaArriba: 0, margen: 8, separacion: 6 },
      medidas: { anchoPreferido: Math.min(ancho - 32, 576), altoNatural, altoMinimo: 100 },
    };
  });

describe('dondeCae, en cualquier ventana', () => {
  test.prop([situacion])('no se sale de la ventana', ({ donde, entorno, medidas }) => {
    const sitio = dondeCae(donde, entorno, medidas, { desplazar: false });
    if (sitio.modo === 'desplazar') throw new Error('No se le ha dejado desplazar');
    expect(sitio.x).toBeGreaterThanOrEqual(8);
    expect(sitio.x + sitio.ancho).toBeLessThanOrEqual(entorno.ventana.ancho - 8);
    if (sitio.altoMaximo > 0)
      expect(sitio.y + sitio.altoMaximo).toBeLessThanOrEqual(entorno.ventana.alto - 8);
  });

  test.prop([situacion])('no tapa la pieza', ({ donde, entorno, medidas }) => {
    const sitio = dondeCae(donde, entorno, medidas, { desplazar: false });
    if (sitio.modo === 'desplazar') throw new Error('No se le ha dejado desplazar');
    const alto = Math.min(medidas.altoNatural, sitio.altoMaximo);
    const { arriba, abajo } = donde.pieza;
    expect(alto === 0 || sitio.y >= abajo || sitio.y + alto <= arriba).toBe(true);
  });
});
