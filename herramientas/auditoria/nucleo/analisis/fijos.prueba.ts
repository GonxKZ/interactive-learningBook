import { describe, expect, it } from 'vitest';
import { caja, elemento, instantanea, trozo } from '../_pruebas/fabrica.ts';
import { fijos } from './fijos.ts';

const elementos = [elemento('h1'), elemento('header.barra'), elemento('p.final'), elemento('nav.pie')];
// Ventana de 1000 × 800 sobre un documento de 3000 px de alto: se puede bajar hasta 2200.
const base = { elementos, documento: { ancho: 1000, alto: 3000 } };

describe('lo que nunca sale de debajo de una barra fija', () => {
  it('un título debajo de la barra superior al principio de la página', () => {
    const defectos = fijos(
      instantanea({
        ...base,
        textos: [trozo(0, caja(20, 20, 400, 30), { texto: 'Memoria virtual' })],
        fijos: [{ elemento: 1, zonas: [caja(0, 0, 1000, 52)], desde: 0, hasta: null }],
      }),
    );
    expect(defectos.map(({ clase, mensaje }) => [clase, mensaje])).toEqual([
      [
        'tapado',
        '«Memoria virtual» queda siempre debajo de header.barra: no hay desplazamiento que lo deje ver',
      ],
    ]);
  });

  it('un texto más abajo sale de la barra al desplazarse', () => {
    const textos = [trozo(0, caja(20, 900, 400, 30))];
    expect(
      fijos(
        instantanea({
          ...base,
          textos,
          fijos: [{ elemento: 1, zonas: [caja(0, 0, 1000, 52)], desde: 0, hasta: null }],
        }),
      ),
    ).toEqual([]);
  });

  it('el último párrafo debajo de una barra inferior, con el documento ya al final', () => {
    const fijosAbajo = [{ elemento: 3, zonas: [caja(0, 740, 1000, 60)], desde: 0, hasta: null }];
    const tapado = [trozo(2, caja(20, 2950, 400, 30))];
    const visible = [trozo(2, caja(20, 2900, 400, 30))];
    expect(fijos(instantanea({ ...base, textos: tapado, fijos: fijosAbajo }))).toHaveLength(1);
    expect(fijos(instantanea({ ...base, textos: visible, fijos: fijosAbajo }))).toEqual([]);
  });

  it('una barra pegajosa solo tapa mientras está pegada', () => {
    // Se pega al llegar su sección (desplazamiento 600) y se suelta al acabarse (1400).
    const pegajosa = [{ elemento: 1, zonas: [caja(0, 0, 1000, 52)], desde: 600, hasta: 1400 }];
    // A 620 px del principio: con el documento sin desplazar se ve entero, por encima de la barra.
    expect(
      fijos(instantanea({ ...base, textos: [trozo(0, caja(20, 620, 400, 30))], fijos: pegajosa })),
    ).toEqual([]);
    // Un texto que la barra cubre en todo el tramo en que podría verse.
    const fija = [{ elemento: 1, zonas: [caja(0, 0, 1000, 800)], desde: 0, hasta: null }];
    expect(
      fijos(instantanea({ ...base, textos: [trozo(0, caja(20, 620, 400, 30))], fijos: fija })),
    ).toHaveLength(1);
  });

  it('dentro de un contenedor con su propio desplazamiento no se puede saber', () => {
    const textos = [trozo(0, caja(20, 20, 400, 30), { enDesplazable: true })];
    const barra = [{ elemento: 1, zonas: [caja(0, 0, 1000, 52)], desde: 0, hasta: null }];
    expect(fijos(instantanea({ ...base, textos, fijos: barra }))).toEqual([]);
  });

  it('el texto de la propia barra, o de otra cosa fija, no cuenta', () => {
    const textos = [trozo(0, caja(20, 10, 400, 30), { fijo: true })];
    expect(
      fijos(
        instantanea({
          ...base,
          textos,
          fijos: [{ elemento: 1, zonas: [caja(0, 0, 1000, 52)], desde: 0, hasta: null }],
        }),
      ),
    ).toEqual([]);
  });
});
