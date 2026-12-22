import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { comprobar } from '../_pruebas/implementaciones.ts';
import { programaDe } from '../_pruebas/programas-al-azar.ts';
import { indexarArbol } from '../arbol.ts';
import { hijosDe } from '../ast.ts';
import { recortarArbol } from './arbol-recortado.ts';

const cinta = fc.array(fc.nat({ max: 0xffff }), { minLength: 1, maxLength: 200, size: 'max' });
const medidas = fc.record({ hojas: fc.integer({ min: 1, max: 12 }), pisos: fc.integer({ min: 1, max: 6 }) });

describe('el árbol recortado', () => {
  test.prop([cinta, fc.nat(), medidas])(
    'cabe, no se pisa y lo que falta está plegado',
    (decisiones, azar, { hojas, pisos }) => {
      const fuente = programaDe(decisiones);
      const arbol = indexarArbol(comprobar(fuente).programa);
      const nodos = Array.from(arbol.keys());
      const raiz = nodos[azar % nodos.length] ?? 0;
      const piezas = recortarArbol(fuente, arbol, raiz, { hojas, pisos });
      expect(piezas[0]).toMatchObject({ nodo: raiz, padre: null, piso: 0 });
      expect(Math.max(...piezas.map(({ piso }) => piso))).toBeLessThan(pisos);
      const deAbajo = piezas.filter(({ nodo }) => !piezas.some(({ padre }) => padre === nodo));
      expect(deAbajo.length).toBeLessThanOrEqual(hojas);
      // Las de abajo se reparten el ancho entero sin pisarse, de izquierda a derecha.
      for (const [lugar, { x, ancho }] of deAbajo.entries()) {
        expect(ancho).toBeCloseTo(1 / deAbajo.length);
        expect(x).toBeCloseTo((lugar + 0.5) / deAbajo.length);
      }
      for (const { nodo, plegada, padre, piso, x } of piezas) {
        const partes = hijosDe(arbol.get(nodo)?.nodo ?? comprobar(fuente).programa).filter(
          (parte) => !parte.nodo.clase.startsWith('tipo-'),
        );
        const suyas = piezas.filter((pieza) => pieza.padre === nodo);
        expect(suyas.map((pieza) => pieza.nodo)).toEqual(plegada ? [] : partes.map((parte) => parte.nodo.id));
        expect(plegada).toBe(partes.length > 0 && suyas.length === 0);
        for (const suya of suyas) expect(suya.piso).toBe(piso + 1);
        expect(x).toBeGreaterThan(0);
        expect(x).toBeLessThan(1);
        expect(padre === null).toBe(nodo === raiz);
      }
    },
  );
});
