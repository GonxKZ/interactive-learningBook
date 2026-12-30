import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { comprobar } from '../_pruebas/implementaciones.ts';
import { programaDe } from '../_pruebas/programas-al-azar.ts';
import { indexarArbol } from '../arbol.ts';
import { hijosDe } from '../ast.ts';
import { recortarArbol } from './arbol-recortado.ts';

const cinta = fc.array(fc.nat({ max: 0xffff }), { minLength: 1, maxLength: 200, size: 'max' });
const medidas = fc.record({ letras: fc.integer({ min: 1, max: 90 }), pisos: fc.integer({ min: 1, max: 6 }) });

describe('el árbol recortado', () => {
  test.prop([cinta, fc.nat(), medidas])(
    'cabe, no se pisa y lo que falta está plegado',
    (decisiones, azar, { letras, pisos }) => {
      const fuente = programaDe(decisiones);
      const arbol = indexarArbol(comprobar(fuente).programa);
      const nodos = Array.from(arbol.keys());
      const raiz = nodos[azar % nodos.length] ?? 0;
      const piezas = recortarArbol(fuente, arbol, raiz, { letras, pisos });
      expect(piezas[0]).toMatchObject({ nodo: raiz, padre: null, piso: 0 });
      expect(Math.max(...piezas.map(({ piso }) => piso))).toBeLessThan(pisos);
      const total = piezas[0]?.ancho ?? 0;
      if (piezas.length > 1) expect(total).toBeLessThanOrEqual(letras);
      // En cada piso van de izquierda a derecha, y entre los rótulos de dos seguidas queda aire.
      for (let cual = 0; cual < pisos; cual += 1) {
        const enFila = piezas.filter(({ piso }) => piso === cual);
        for (const [lugar, { x, texto }] of enFila.entries()) {
          const anterior = enFila[lugar - 1];
          const medio = Array.from(texto).length / 2;
          expect(x - medio).toBeGreaterThan(0);
          expect(x + medio).toBeLessThan(total);
          if (anterior !== undefined)
            expect(x - medio).toBeGreaterThan(anterior.x + Array.from(anterior.texto).length / 2);
        }
      }
      for (const { nodo, plegada, padre, piso } of piezas) {
        const partes = hijosDe(arbol.get(nodo)?.nodo ?? comprobar(fuente).programa).filter(
          (parte) => !parte.nodo.clase.startsWith('tipo-'),
        );
        const suyas = piezas.filter((pieza) => pieza.padre === nodo);
        expect(suyas.map((pieza) => pieza.nodo)).toEqual(plegada ? [] : partes.map((parte) => parte.nodo.id));
        expect(plegada).toBe(partes.length > 0 && suyas.length === 0);
        for (const suya of suyas) expect(suya.piso).toBe(piso + 1);
        expect(padre === null).toBe(nodo === raiz);
      }
    },
  );
});
