import { describe, expect, it } from 'vitest';
import { caja, control, elemento, instantanea } from '../_pruebas/fabrica.ts';
import { blancos } from './blancos.ts';

const elementos = ['button.a', 'button.b', 'a.c', 'a.d', 'g[data-pieza="l1d"]'].map((selector) =>
  elemento(selector),
);
const mensajes = (defectos: readonly { clase: string; mensaje: string }[]) =>
  defectos.map(({ clase, mensaje }) => [clase, mensaje]);

describe('tamaño del blanco táctil', () => {
  it('un botón cuya zona sensible es menor de 44 × 44', () => {
    const controles = [control(0, caja(0, 0, 32, 20), { alcance: caja(0, 0, 32, 20) })];
    expect(mensajes(blancos(instantanea({ elementos, controles })))).toEqual([
      ['blanco-pequeno', 'button.a responde en 32 × 20 px (mínimo 44 × 44)'],
    ]);
  });

  it('cuenta la zona que responde, aunque el dibujo sea más pequeño', () => {
    const controles = [control(0, caja(10, 10, 20, 20), { alcance: caja(-2, -2, 44, 44) })];
    expect(blancos(instantanea({ elementos, controles }))).toEqual([]);
  });

  it('a una pieza de un dibujo le bastan 24 × 24', () => {
    const controles = [
      control(4, caja(0, 0, 24, 24), { pieza: true, enSvg: true }),
      control(0, caja(500, 0, 30, 30), { alcance: caja(500, 0, 30, 30) }),
    ];
    expect(mensajes(blancos(instantanea({ elementos, controles })))).toEqual([
      ['blanco-pequeno', 'button.a responde en 30 × 30 px (mínimo 44 × 44)'],
    ]);
  });

  it('un enlace dentro de una frase está exento del tamaño', () => {
    const controles = [control(2, caja(0, 0, 30, 16), { enLinea: true })];
    expect(blancos(instantanea({ elementos, controles }))).toEqual([]);
  });

  it('un control deshabilitado o tapado no se mide aquí', () => {
    const controles = [
      control(0, caja(0, 0, 10, 10), { deshabilitado: true }),
      control(1, caja(100, 0, 10, 10), { alcance: null, tapadoPor: 3 }),
    ];
    expect(blancos(instantanea({ elementos, controles }))).toEqual([]);
  });
});

describe('blancos demasiado juntos', () => {
  it('dos llamadas pequeñas casi pegadas en una frase', () => {
    const controles = [
      control(2, caja(100, 0, 8, 14), { enLinea: true }),
      control(3, caja(110, 0, 8, 14), { enLinea: true }),
    ];
    expect(mensajes(blancos(instantanea({ elementos, controles })))).toEqual([
      ['blancos-juntos', 'a.c y a.d están demasiado juntos: 10 px entre sus centros (mínimo 24)'],
    ]);
  });

  it('separados por unas palabras ya no lo están', () => {
    const controles = [
      control(2, caja(100, 0, 8, 14), { enLinea: true }),
      control(3, caja(140, 0, 8, 14), { enLinea: true }),
    ];
    expect(blancos(instantanea({ elementos, controles }))).toEqual([]);
  });

  it('entre enlaces de una frase en líneas distintas manda el interlineado, como en WCAG', () => {
    const controles = [
      // Letra de 14 px con interlineado de 1,5: 21 px de una línea a la siguiente.
      control(2, caja(100, 0, 60, 17), { enLinea: true }),
      control(3, caja(100, 21, 60, 17), { enLinea: true }),
    ];
    expect(blancos(instantanea({ elementos, controles }))).toEqual([]);
  });

  it('un blanco pequeño pegado a uno grande', () => {
    // El círculo de 24 px del pequeño (centro en 4, 7) llega a 16 y el grande empieza en 14.
    const controles = [
      control(2, caja(0, 0, 8, 14), { enLinea: true }),
      control(0, caja(14, 0, 44, 44), { alcance: caja(14, 0, 44, 44) }),
    ];
    expect(mensajes(blancos(instantanea({ elementos, controles })))).toEqual([
      [
        'blancos-juntos',
        'a.c y button.a están demasiado juntos: 10 px del centro de a.c al borde de button.a (mínimo 12)',
      ],
    ]);
  });

  it('uno que ha quedado arriba en algo que se desplaza no está al lado de lo de fuera, y sí de los suyos', () => {
    const rollo = { elemento: 4, caja: caja(0, 100, 200, 50) };
    const pequeno = (elemento: number, x: number) =>
      control(elemento, caja(x, 40, 10, 14), { enLinea: true, desplazables: [rollo] });
    const fuera = control(0, caja(14, 40, 44, 44));
    expect(blancos(instantanea({ elementos, controles: [pequeno(2, 0), fuera] }))).toEqual([]);
    expect(blancos(instantanea({ elementos, controles: [pequeno(2, 0), pequeno(3, 12)] }))).toHaveLength(1);
  });

  it('dos blancos grandes pueden tocarse', () => {
    const controles = [
      control(0, caja(0, 0, 44, 44), { alcance: caja(0, 0, 44, 44) }),
      control(1, caja(44, 0, 44, 44), { alcance: caja(44, 0, 44, 44) }),
    ];
    expect(blancos(instantanea({ elementos, controles }))).toEqual([]);
  });
});
