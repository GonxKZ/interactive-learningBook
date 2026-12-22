/**
 * El análisis entero de cada texto del catálogo: árbol, pasos, tipos, frases y errores. Que cada uno valga o
 * no lo han dicho antes Clang y GCC (`contrastar-catalogo.ts`).
 */
import { describe, expect, it } from 'vitest';
import { analizar } from '#dominio/laboratorios/lab05/comun/analizador.ts';
import { tokenizar } from '#dominio/laboratorios/lab05/comun/lexico.ts';
import { entender } from '#dominio/laboratorios/lab05/comun/significado.ts';
import { CATALOGO, NUMEROS } from './catalogo.ts';
import { volcar } from './volcar.ts';

describe('el catálogo', () => {
  it.each(CATALOGO.map((ejemplo) => [`${ejemplo.espera}: ${ejemplo.que}`, ejemplo] as const))(
    '%s',
    (_, { texto, lenguaje, espera }) => {
      const { errores } = entender(analizar(texto, lenguaje));
      expect(errores.length === 0).toBe(espera === 'bien');
      expect(volcar(texto, lenguaje)).toMatchSnapshot();
    },
  );

  it('no repite ningún nombre', () => {
    const nombres = CATALOGO.map(({ que }) => que);
    expect(new Set(nombres).size).toBe(nombres.length);
  });

  it.each(['c', 'cpp'] as const)('distingue los números bien escritos de los que no, en %s', (lenguaje) => {
    const { siempre, nunca, c, cpp } = NUMEROS;
    const aceptados = [...siempre, ...nunca, ...c, ...cpp].filter(
      (numero) => tokenizar(numero, lenguaje).errores.length === 0,
    );
    expect(aceptados).toEqual([...siempre, ...NUMEROS[lenguaje]]);
  });
});
