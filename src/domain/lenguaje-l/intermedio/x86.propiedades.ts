import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { comprobar } from '../_pruebas/implementaciones.ts';
import { programaDe } from '../_pruebas/programas-al-azar.ts';
import { bajar } from './bajar.ts';
import { glosarX86 } from './glosas-x86.ts';
import { NOMBRES_DE_PASES, enSsa, optimizar } from './pases.ts';
import { generarX86, type FuncionX86 } from './x86.ts';

/** Lo que un procesador haría mal con esa función y se puede ver sin ejecutarla. */
function defectosDe({ bloques }: FuncionX86): readonly string[] {
  const etiquetas = bloques.map(({ etiqueta }) => etiqueta);
  const defectos = etiquetas.length === new Set(etiquetas).size ? [] : ['repite una etiqueta'];
  for (const { instrucciones } of bloques) {
    for (const { texto } of instrucciones) {
      const [mnemonico = '', a = ''] = texto.split(' ');
      const salta = mnemonico.startsWith('j');
      if (salta && !etiquetas.includes(a)) defectos.push(`${texto} no lleva a ningún sitio`);
      const [, ...operandos] = texto.replace(/ptr|qword|dword/gu, '').split(/ |, /u);
      if (operandos.filter((operando) => operando.includes('[')).length > 1)
        defectos.push(`${texto} lee dos veces de memoria`);
      if (/undefined|NaN/u.test(texto)) defectos.push(`${texto} no se puede ensamblar`);
    }
  }
  const ultima = bloques.at(-1)?.instrucciones.at(-1)?.texto ?? '';
  if (!/^(?:ret|jmp .*|call l_error)$/u.test(ultima)) defectos.push(`acaba en ${ultima} y seguiría de largo`);
  return defectos;
}

const cinta = fc.array(fc.nat({ max: 0xffff }), { minLength: 1, maxLength: 250, size: 'max' });

describe('el código de x86-64', () => {
  test.prop([cinta, fc.subarray([...NOMBRES_DE_PASES])], { numRuns: 60 })(
    'está bien formado y cada instrucción tiene su explicación',
    (decisiones, pases) => {
      const comprobado = comprobar(programaDe(decisiones));
      const { funciones } = generarX86(comprobado, optimizar(enSsa(bajar(comprobado)), pases));
      for (const funcion of funciones) {
        expect(defectosDe(funcion)).toEqual([]);
        for (const { instrucciones } of funcion.bloques)
          for (const glosa of glosarX86(instrucciones.map(({ texto }) => texto)))
            expect(glosa).toMatch(/^\p{Lu}.*\.$/u);
      }
    },
  );
});
