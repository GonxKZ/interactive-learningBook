import { describe, expect, it } from 'vitest';
import type { Trozo } from '#dominio/anatomia/trocear.ts';
import type { LineaColoreada } from '../evidencia/codigo/colorear.ts';
import { listadoHtml } from './listado.ts';

/** `int a;` y, en la línea de abajo, `a < 1`. */
const LINEAS: readonly LineaColoreada[] = [
  [
    { texto: 'int', clase: 'clave' },
    { texto: ' a;', clase: null },
  ],
  [
    { texto: 'a < ', clase: null },
    { texto: '1', clase: 'constante' },
  ],
];
const texto = (desde: number, hasta: number): Trozo => ({ clase: 'texto', desde, hasta });
const pieza = (id: string, desde: number, hasta: number, extra: object = {}): Trozo => ({
  clase: 'pieza',
  id,
  desde,
  hasta,
  repetida: false,
  renglones: null,
  dentro: [texto(desde, hasta)],
  ...extra,
});

describe('listadoHtml', () => {
  it('pinta el texto con sus colores y escapa lo que HTML entendería', () => {
    expect(listadoHtml([texto(0, 12)], LINEAS)).toBe(
      '<span class="tk-clave">int</span> a;\na &lt; <span class="tk-constante">1</span>',
    );
  });

  it('parte una mancha de color por donde empieza y acaba una pieza', () => {
    expect(listadoHtml([texto(0, 1), pieza('nt', 1, 3), texto(3, 4)], LINEAS)).toBe(
      '<span class="tk-clave">i</span>' +
        '<span class="trozo" data-pieza="nt"><span><span class="tk-clave">nt</span></span></span> ',
    );
  });

  it('dice qué piezas se repiten, cuáles ocupan líneas enteras y cuáles tienen partes', () => {
    const hija = pieza('todo/a', 4, 5, { repetida: true });
    const todo = pieza('todo', 0, 12, { renglones: { desde: 1, hasta: 2 }, dentro: [hija] });
    expect(listadoHtml([todo], LINEAS)).toBe(
      '<span class="trozo" data-pieza="todo" data-renglones data-con-partes><span>' +
        '<span class="trozo" data-pieza="todo/a" data-repetida><span>a</span></span>' +
        '</span></span>',
    );
  });
});
