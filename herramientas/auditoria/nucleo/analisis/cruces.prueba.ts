import { describe, expect, it } from 'vitest';
import { caja, elemento, instantanea, trozo } from '../_pruebas/fabrica.ts';
import { cruces } from './cruces.ts';

const elementos = [
  elemento('text'),
  elemento('path.flecha', { descripcion: 'path.flecha' }),
  elemento('rect.caja'),
];
const textos = [trozo(0, caja(10, 10, 40, 10), { texto: 'L2', enSvg: true })];

describe('trazos que atraviesan rótulos', () => {
  it('explica cada forma de cruce', () => {
    const defectos = cruces(
      instantanea({
        elementos,
        textos,
        cruces: [
          { trozo: 0, dibujo: 1, posicion: 'debajo', parte: 'trazo', muestras: 6 },
          { trozo: 0, dibujo: 1, posicion: 'encima', parte: 'trazo', muestras: 3 },
          { trozo: 0, dibujo: 2, posicion: 'debajo', parte: 'relleno', muestras: 9 },
          { trozo: 0, dibujo: 2, posicion: 'encima', parte: 'relleno', muestras: 4 },
          { trozo: 0, dibujo: 1, posicion: 'debajo', parte: 'marcador', muestras: 2 },
        ],
      }),
    );
    expect(defectos.map(({ clase, mensaje }) => [clase, mensaje])).toEqual([
      ['cruce', 'El trazo de path.flecha atraviesa «L2»'],
      ['cruce', 'El trazo de path.flecha pasa por encima de «L2»'],
      ['cruce', '«L2» se sale del relleno de rect.caja: el borde lo cruza'],
      ['cruce', 'rect.caja tapa parte de «L2»'],
      ['cruce', 'La punta de flecha de path.flecha toca «L2»'],
    ]);
  });

  it('una sola muestra puede ser el redondeo de un borde', () => {
    const lista = [
      { trozo: 0, dibujo: 1, posicion: 'debajo' as const, parte: 'trazo' as const, muestras: 1 },
    ];
    expect(cruces(instantanea({ elementos, textos, cruces: lista }))).toEqual([]);
  });
});
