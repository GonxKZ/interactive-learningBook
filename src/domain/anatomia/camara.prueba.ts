import { describe, expect, it } from 'vitest';
import { NUCLEO } from './_pruebas/nucleo.ts';
import { indexarAnatomia } from './anatomia.ts';
import { detalleDe, encuadrar, piezaEnLaQueSeEsta } from './camara.ts';
import type { PiezaEnPantalla } from './camara.ts';
import type { Caja } from './geometria.ts';

const caja = (x: number, y: number, ancho: number, alto: number): Caja => ({ x, y, ancho, alto });

describe('encuadrar una pieza', () => {
  const lienzo = { ancho: 1000, alto: 500 };

  it('la deja en medio, con un poco de aire a los lados', () => {
    // 100 de ancho con un 6 % a cada lado son 112; de alto, 50 son 56: las dos piden la misma escala.
    const { x, y, escala } = encuadrar(caja(450, 225, 100, 50), lienzo);
    expect(escala).toBeCloseTo(1000 / 112);
    expect(x + escala * 500).toBeCloseTo(500);
    expect(y + escala * 250).toBeCloseTo(250);
  });

  it('manda el lado que antes se acaba', () => {
    expect(encuadrar(caja(0, 0, 100, 10), lienzo).escala).toBeCloseTo(1000 / 112);
    expect(encuadrar(caja(0, 0, 10, 100), lienzo).escala).toBeCloseTo(500 / 112);
  });

  it('en una esquina no enseña lo que hay fuera del dibujo', () => {
    expect(encuadrar(caja(0, 0, 100, 50), lienzo)).toMatchObject({ x: 0, y: 0 });
    const { x, y, escala } = encuadrar(caja(900, 450, 100, 50), lienzo);
    expect(x + escala * 1000).toBeCloseTo(1000);
    expect(y + escala * 500).toBeCloseTo(500);
  });

  it('una pieza más grande que el lienzo no aleja el dibujo', () => {
    expect(encuadrar(caja(0, 0, 1000, 500), lienzo)).toEqual({ x: 0, y: 0, escala: 1 });
  });
});

describe('qué se enseña según lo que mide en la pantalla', () => {
  const de = (ancho: number, alto: number, letras = 40): PiezaEnPantalla => ({
    ancho,
    alto,
    nombre: { ancho: letras, alto: 13 },
  });

  it('por debajo de cuatro píxeles es textura', () => {
    expect(detalleDe(de(3.9, 3.9), [])).toBe('textura');
    expect(detalleDe(de(4, 1), [])).toBe('forma');
    expect(detalleDe(de(1, 4), [])).toBe('forma');
  });

  it('el nombre tiene que caber a lo ancho y a lo alto', () => {
    expect(detalleDe(de(39, 13), [])).toBe('forma');
    expect(detalleDe(de(40, 12), [])).toBe('forma');
    expect(detalleDe(de(40, 13), [])).toBe('nombre');
  });

  it('deja sitio a sus partes en cuanto cabe el nombre de una', () => {
    expect(detalleDe(de(400, 100), [de(30, 20), de(20, 20)])).toBe('nombre');
    expect(detalleDe(de(400, 100), [de(30, 20), de(50, 20)])).toBe('partes');
  });
});

describe('en qué pieza está el lector cuando mueve él la cámara', () => {
  const indice = indexarAnatomia(NUCLEO);
  const ventana = caja(0, 0, 1000, 1000);
  const donde = (cajas: Readonly<Record<string, Caja>>, actual: string | null = null): string | null =>
    piezaEnLaQueSeEsta(ventana, (id) => cajas[id] ?? null, indice, actual);

  it('en ninguna mientras ninguna llene la ventana', () => {
    expect(donde({ nucleo: caja(300, 300, 400, 400) })).toBeNull();
    expect(donde({})).toBeNull();
  });

  it('en la más honda que la llena y está en su centro', () => {
    const nucleo = caja(-500, -500, 3000, 3000);
    expect(donde({ nucleo })).toBe('nucleo');
    expect(donde({ nucleo, memoria: caja(200, 200, 600, 400) })).toBe('memoria');
    expect(donde({ nucleo, memoria: caja(600, 200, 900, 400) })).toBe('nucleo');
  });

  it('basta con llenarla a lo ancho o a lo alto', () => {
    expect(donde({ nucleo: caja(200, 480, 600, 40) })).toBe('nucleo');
    expect(donde({ nucleo: caja(480, 200, 40, 600) })).toBe('nucleo');
    expect(donde({ nucleo: caja(205, 480, 590, 40) })).toBeNull();
  });

  it('no se entra en una pieza que no tiene partes', () => {
    expect(donde({ nucleo: ventana, memoria: ventana, l1d: ventana })).toBe('memoria');
  });

  it('cuesta más entrar que salir, y así no parpadea en el límite', () => {
    const casi = { nucleo: caja(250, 250, 500, 500) };
    expect(donde(casi)).toBeNull();
    expect(donde(casi, 'nucleo')).toBe('nucleo');
    // Quien está en una parte también está en las que la contienen.
    expect(donde(casi, 'memoria')).toBe('nucleo');
    expect(donde({ nucleo: caja(280, 280, 440, 440) }, 'nucleo')).toBeNull();
  });
});
