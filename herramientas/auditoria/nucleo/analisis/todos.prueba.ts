import { describe, expect, it } from 'vitest';
import { caja, control, elemento, instantanea, trozo } from '../_pruebas/fabrica.ts';
import { analizar } from './todos.ts';

describe('todos los análisis geométricos juntos', () => {
  it('reúne lo que encuentra cada uno', () => {
    const foto = instantanea({
      documento: { ancho: 1100, alto: 800 },
      elementos: ['#a', '#b', 'p', 'button', 'figure', 'pre'].map((s) => elemento(s)),
      textos: [
        trozo(0, caja(0, 0, 50, 10)),
        trozo(1, caja(40, 4, 50, 10)),
        trozo(2, caja(0, 100, 30, 8), { tamano: 9 }),
      ],
      controles: [control(3, caja(300, 300, 20, 20))],
      lineas: [{ elemento: 2, lineas: 3, maximo: 95 }],
      vacios: [4],
      desbordan: [{ elemento: 5, izquierda: 0, derecha: 100, pinta: true }],
    });
    expect(new Set(analizar(foto).map(({ clase }) => clase))).toEqual(
      new Set(['solape', 'letra-pequena', 'linea-larga', 'blanco-pequeno', 'vacio', 'desborde']),
    );
  });

  it('una página sin nada raro no da ningún defecto', () => {
    const foto = instantanea({
      elementos: [elemento('h1'), elemento('p'), elemento('a')],
      textos: [trozo(0, caja(20, 20, 300, 30), { tamano: 32 }), trozo(1, caja(20, 80, 600, 14))],
      controles: [control(2, caja(20, 120, 120, 44))],
      lineas: [{ elemento: 1, lineas: 1, maximo: 70 }],
    });
    expect(analizar(foto)).toEqual([]);
  });
});
