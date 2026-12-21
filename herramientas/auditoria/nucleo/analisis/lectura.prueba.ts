import { describe, expect, it } from 'vitest';
import { caja, elemento, instantanea, trozo } from '../_pruebas/fabrica.ts';
import { letraPequena, lineasLargas } from './lectura.ts';

describe('letra pequeña', () => {
  it('un rótulo reducido por debajo de 11 px, una vez por elemento', () => {
    const defectos = letraPequena(
      instantanea({
        elementos: [elemento('text.cota'), elemento('p')],
        textos: [
          trozo(0, caja(0, 0, 30, 8), { texto: '64 B', tamano: 9.6 }),
          trozo(0, caja(0, 20, 30, 8), { texto: '64 B', tamano: 8.2 }),
          trozo(1, caja(0, 40, 300, 14), { tamano: 11 }),
        ],
      }),
    );
    expect(defectos.map(({ clase, mensaje }) => [clase, mensaje])).toEqual([
      ['letra-pequena', '«64 B» mide 8,2 px en pantalla (mínimo 11)'],
    ]);
    expect(defectos[0]?.implicados[0]?.caja).toEqual(caja(0, 0, 30, 28));
  });
});

describe('líneas largas', () => {
  it('un párrafo con líneas de más de 80 caracteres', () => {
    const defectos = lineasLargas(
      instantanea({
        elementos: [elemento('p:nth-of-type(3)'), elemento('p:nth-of-type(4)')],
        lineas: [
          { elemento: 0, lineas: 6, maximo: 93 },
          { elemento: 1, lineas: 6, maximo: 80 },
        ],
      }),
    );
    expect(defectos.map(({ clase, mensaje }) => [clase, mensaje])).toEqual([
      ['linea-larga', 'p:nth-of-type(3) tiene líneas de hasta 93 caracteres (máximo 80)'],
    ]);
  });
});
