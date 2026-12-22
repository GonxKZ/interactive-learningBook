import { describe, expect, it } from 'vitest';
import type { Caja } from '../editorial/cliente/colocar.ts';
import { dondeCae } from './donde-cae.ts';

const entorno = { ventana: { ancho: 800, alto: 1000 }, reservaArriba: 0, margen: 8, separacion: 6 };
const medidas = { anchoPreferido: 500, altoNatural: 200, altoMinimo: 150 };
const bloque = (arriba: number, abajo: number): Caja => ({ izquierda: 100, derecha: 700, arriba, abajo });
const pieza = (arriba: number): Caja => ({ izquierda: 300, derecha: 340, arriba, abajo: arriba + 20 });
const quieto = { desplazar: false };

describe('dondeCae', () => {
  it('debajo del programa si cabe entero, alineado con él', () => {
    const sitio = dondeCae({ bloque: bloque(100, 400), pieza: pieza(150) }, entorno, medidas, quieto);
    expect(sitio).toEqual({ modo: 'debajo', x: 100, y: 406, ancho: 500, altoMaximo: 586 });
  });

  it('encima si debajo no cabe', () => {
    const sitio = dondeCae({ bloque: bloque(400, 900), pieza: pieza(450) }, entorno, medidas, quieto);
    expect(sitio).toEqual({ modo: 'encima', x: 100, y: 194, ancho: 500, altoMaximo: 200 });
  });

  it('si el programa llena la ventana, junto a la pieza y alineado con el programa', () => {
    const sitio = dondeCae({ bloque: bloque(50, 950), pieza: pieza(300) }, entorno, medidas, quieto);
    expect(sitio).toEqual({ modo: 'debajo', x: 100, y: 326, ancho: 500, altoMaximo: 666 });
  });

  it('justo cuando cabe entero no se arrima a la pieza', () => {
    const justo = dondeCae({ bloque: bloque(50, 786), pieza: pieza(300) }, entorno, medidas, quieto);
    expect(justo).toMatchObject({ y: 792, altoMaximo: 200 });
    const porPoco = dondeCae({ bloque: bloque(50, 787), pieza: pieza(300) }, entorno, medidas, quieto);
    expect(porPoco).toMatchObject({ y: 326 });
  });

  it('pide desplazar la página solo si se le deja', () => {
    const bajo = { ...entorno, ventana: { ancho: 800, alto: 300 } };
    const donde = { bloque: bloque(20, 280), pieza: pieza(150) };
    expect(dondeCae(donde, bajo, medidas, { desplazar: true })).toEqual({ modo: 'desplazar', delta: 142 });
    expect(dondeCae(donde, bajo, medidas, quieto).modo).toBe('encima');
  });
});
