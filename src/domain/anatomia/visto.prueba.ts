import { describe, expect, it } from 'vitest';
import { NUCLEO } from './_pruebas/nucleo.ts';
import { indexarAnatomia } from './anatomia.ts';
import type { Caja } from './geometria.ts';
import { defectosALaVista } from './visto.ts';
import type { LoQueSeVe, RotuloVisto } from './visto.ts';

const indice = indexarAnatomia(NUCLEO);
const caja = (x: number, y: number, ancho: number, alto: number): Caja => ({ x, y, ancho, alto });
const rotulo = (pieza: string | null, donde: Caja, extra: Partial<RotuloVisto> = {}): RotuloVisto => ({
  texto: pieza ?? 'nota',
  pieza,
  caja: donde,
  cuerpo: 12,
  ...extra,
});
const defectos = (visto: Partial<LoQueSeVe>): readonly string[] =>
  defectosALaVista(
    { marco: caja(0, 0, 400, 200), piezas: [], rotulos: [], elegida: null, tapas: [], ...visto },
    indice,
  );

describe('lo que está mal en lo que se ve', () => {
  it('nada, si todo se lee en su sitio', () => {
    expect(
      defectos({
        piezas: [
          { id: 'nucleo', caja: caja(0, 0, 300, 200) },
          { id: 'memoria', caja: caja(20, 40, 200, 100) },
        ],
        rotulos: [
          rotulo('nucleo', caja(5, 5, 60, 14)),
          rotulo('memoria', caja(25, 45, 60, 14)),
          rotulo(null, caja(230, 45, 60, 14)),
        ],
      }),
    ).toEqual([]);
  });

  it('una letra de menos de 11 píxeles', () => {
    expect(defectos({ rotulos: [rotulo('l2', caja(0, 0, 9, 9), { cuerpo: 9.26 })] })).toEqual([
      '«l2» mide 9,3 píxeles y no se lee',
    ]);
    // El navegador redondea: 10,96 se ve igual que 11.
    expect(defectos({ rotulos: [rotulo('l2', caja(0, 0, 9, 9), { cuerpo: 10.96 })] })).toEqual([]);
  });

  it('un nombre cortado por el borde', () => {
    expect(defectos({ rotulos: [rotulo('l2', caja(380, 0, 30, 14))] })).toEqual(['«l2» se sale del dibujo']);
    expect(defectos({ rotulos: [rotulo('l2', caja(371, 0, 30, 14))] })).toEqual([]);
  });

  it('dos que se pisan, también si uno es una nota', () => {
    expect(
      defectos({ rotulos: [rotulo('l2', caja(0, 0, 50, 14)), rotulo(null, caja(40, 0, 50, 14))] }),
    ).toEqual(['«l2» y «nota» se pisan']);
    expect(
      defectos({ rotulos: [rotulo('l2', caja(0, 0, 50, 14)), rotulo(null, caja(49.5, 0, 50, 14))] }),
    ).toEqual([]);
  });

  it('un nombre encima de una pieza que no es la suya ni la contiene', () => {
    const piezas = [
      { id: 'memoria', caja: caja(0, 0, 200, 100) },
      { id: 'l1d', caja: caja(10, 30, 100, 50) },
    ];
    expect(defectos({ piezas, rotulos: [rotulo('l1d', caja(15, 35, 40, 14))] })).toEqual([]);
    expect(defectos({ piezas, rotulos: [rotulo('memoria', caja(15, 35, 40, 14))] })).toEqual([
      '«memoria» está escrito encima de la pieza «l1d»',
    ]);
  });

  it('la ficha encima del nombre de la pieza elegida, y solo de ella', () => {
    const visto = {
      rotulos: [rotulo('l2', caja(0, 150, 50, 14)), rotulo('nucleo', caja(100, 150, 50, 14))],
      tapas: [caja(0, 140, 400, 60)],
    };
    expect(defectos({ ...visto, elegida: 'l2' })).toEqual([
      'La ficha tapa el nombre de la pieza elegida, «l2»',
    ]);
    expect(defectos({ ...visto, elegida: null })).toEqual([]);
    expect(defectos({ ...visto, elegida: 'l2', tapas: [caja(0, 180, 400, 20)] })).toEqual([]);
  });
});
