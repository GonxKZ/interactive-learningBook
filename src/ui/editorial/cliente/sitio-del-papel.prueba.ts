import { describe, expect, it } from 'vitest';
import { sitioDelPapel } from './sitio-del-papel.ts';
import type { Escena } from './sitio-del-papel.ts';

const caja = (arriba: number, abajo: number) => ({ izquierda: 0, derecha: 600, arriba, abajo });
/** Una tabla de seis filas de 40 px, de 200 a 440, en una hoja de 900. Se toca la tercera. */
const fila = (numero: number) => caja(200 + 40 * numero, 240 + 40 * numero);
const escena: Escena = {
  hoja: { ancho: 600, alto: 900 },
  fila: fila(2),
  tabla: caja(200, 440),
  vecinas: [],
  alto: 150,
  margen: 8,
  separacion: 2,
};

describe('dónde sale el papel de una tabla', () => {
  it('si nada lo impide, justo debajo de su fila', () => {
    expect(sitioDelPapel(escena)).toEqual({ sitio: 'debajo', arriba: 322, altoMaximo: 570 });
  });

  it('por encima, si por debajo taparía la que se enciende con él', () => {
    expect(sitioDelPapel({ ...escena, vecinas: [fila(4)] })).toEqual({
      sitio: 'encima',
      arriba: 128,
      altoMaximo: 150,
    });
  });

  it('al pie de la tabla, si las hay a los dos lados', () => {
    expect(sitioDelPapel({ ...escena, vecinas: [fila(1), fila(4)] })).toMatchObject({
      sitio: 'al-pie',
      arriba: 442,
    });
  });

  it('en la cabeza, si al pie no cabe', () => {
    const baja = { ...escena, hoja: { ancho: 600, alto: 560 }, vecinas: [fila(1), fila(4)] };
    expect(sitioDelPapel(baja)).toEqual({ sitio: 'a-la-cabeza', arriba: 48, altoMaximo: 150 });
  });

  it('si en todos tapa alguna, donde tape menos', () => {
    const justa = { ...escena, hoja: { ancho: 600, alto: 560 }, tabla: caja(20, 540) };
    expect(sitioDelPapel({ ...justa, vecinas: [fila(1), fila(3), fila(4)] }).sitio).toBe('encima');
    expect(sitioDelPapel({ ...justa, vecinas: [fila(0), fila(1), fila(4)] }).sitio).toBe('debajo');
  });

  it('las que solo se tocan por el borde no están tapadas', () => {
    expect(sitioDelPapel({ ...escena, vecinas: [caja(472, 500)] }).sitio).toBe('debajo');
    expect(sitioDelPapel({ ...escena, vecinas: [caja(471, 500)] }).sitio).toBe('encima');
    expect(sitioDelPapel({ ...escena, vecinas: [caja(300, 322)] }).sitio).toBe('debajo');
  });

  it('si no cabe entero en ninguno, donde se vea más', () => {
    expect(sitioDelPapel({ ...escena, alto: 2000 })).toEqual({
      sitio: 'debajo',
      arriba: 322,
      altoMaximo: 570,
    });
    expect(sitioDelPapel({ ...escena, hoja: { ancho: 600, alto: 460 }, alto: 2000 })).toEqual({
      sitio: 'encima',
      arriba: 8,
      altoMaximo: 270,
    });
  });

  it('se queda donde estaba mientras quepa', () => {
    expect(sitioDelPapel(escena, 'encima').sitio).toBe('encima');
    expect(sitioDelPapel({ ...escena, alto: 300 }, 'encima').sitio).toBe('debajo');
  });

  it('con la fila fuera de la hoja, el papel no se sale con ella', () => {
    const { arriba, altoMaximo } = sitioDelPapel({ ...escena, fila: caja(1200, 1240) });
    expect(arriba).toBeGreaterThanOrEqual(8);
    expect(arriba + altoMaximo).toBeLessThanOrEqual(892);
  });
});
