import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { programaDe } from '../_pruebas/programas-al-azar.ts';
import { analizar } from '../analisis.ts';
import { extraer, haciaFuera, nodoEn, ponerEnHojas, type ProgramaEnHojas } from './hojas.ts';
import { HOJAS } from './nombres-de-hojas.ts';

const cinta = fc.array(fc.nat({ max: 0xffff }), { minLength: 1, maxLength: 150, size: 'max' });
function enHojas(decisiones: readonly number[]): ProgramaEnHojas {
  const { texto, comprobado, fichas } = analizar(programaDe(decisiones));
  if (comprobado === null) throw new TypeError('El programa tenía que estar bien escrito');
  return ponerEnHojas(texto, comprobado, fichas);
}

describe('un programa en hojas', () => {
  test.prop([cinta], { numRuns: 40 })(
    'cada línea sale de un trozo del programa y dice qué hace',
    (decisiones) => {
      const programa = enHojas(decisiones);
      for (const cual of HOJAS) {
        const renglones = programa.hoja(cual).flatMap((trozo) => trozo.renglones);
        expect(new Set(renglones.map(({ id }) => id)).size).toBe(renglones.length);
        for (const { nodo, texto, glosa } of renglones) {
          expect(programa.arbol.has(nodo)).toBe(true);
          expect(texto.trim()).not.toBe('');
          expect(glosa).toMatch(/^[`\p{Lu}].*[.]$/u);
        }
      }
    },
  );

  test.prop([cinta], { numRuns: 40 })('cada ficha es del trozo más pequeño que la abarca', (decisiones) => {
    const programa = enHojas(decisiones);
    const [trozo] = programa.hoja('fichas');
    expect(trozo?.renglones.map(({ nodo }) => nodo)).toEqual(
      programa.fichas.filter(({ clase }) => clase !== 'fin').map(({ tramo }) => nodoEn(programa, tramo)),
    );
  });

  test.prop([cinta, fc.nat()], { numRuns: 40 })(
    'lo que se saca de un trozo es suyo, o de lo que lo contiene',
    (decisiones, azar) => {
      const programa = enHojas(decisiones);
      const { arbol } = programa;
      const nodos = Array.from(arbol.keys());
      const nodo = nodos[azar % nodos.length] ?? 0;
      const deFuera = Array.from(haciaFuera(arbol, nodo), (lugar) => lugar.nodo.id);
      for (const cual of HOJAS) {
        const { renglones, dentroDe } = extraer(programa, cual, nodo);
        expect(dentroDe === null || deFuera.slice(1).includes(dentroDe)).toBe(true);
        const dueno = dentroDe ?? nodo;
        for (const { nodo: de } of renglones)
          expect(Array.from(haciaFuera(arbol, de), (lugar) => lugar.nodo.id)).toContain(dueno);
      }
      // El trozo más pequeño que abarca un nodo es él mismo, o uno suyo escrito en el mismo sitio.
      const { tramo } = arbol.get(nodo)?.nodo ?? {};
      if (tramo !== undefined)
        expect(Array.from(haciaFuera(arbol, nodoEn(programa, tramo)), (uno) => uno.nodo.id)).toContain(nodo);
    },
  );
});
