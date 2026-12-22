/**
 * El análisis entero de cada texto del catálogo: árbol, pasos, tipos, frases y errores. Que cada uno valga o
 * no lo han dicho antes Clang y GCC (`contrastar-catalogo.ts`).
 */
import { describe, expect, it } from 'vitest';
import { analizar } from '#dominio/laboratorios/lab05/comun/analizador.ts';
import { fraseDe, textoDe } from '#dominio/laboratorios/lab05/comun/frase.ts';
import { tokenizar } from '#dominio/laboratorios/lab05/comun/lexico.ts';
import { entender } from '#dominio/laboratorios/lab05/comun/significado.ts';
import { escribirTipo } from '#dominio/laboratorios/lab05/comun/tipos.ts';
import { CATALOGO, NUMEROS, type Ejemplo } from './catalogo.ts';
import { SIN_MIRAR, SUELTAS } from './sueltas.ts';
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

describe('las declaraciones sueltas', () => {
  const contar = ({ texto, lenguaje }: Ejemplo) => {
    const analisis = analizar(texto, lenguaje);
    const { declarados, errores } = entender(analisis);
    const frases = declarados.map((declarado) => {
      const { tipo } = declarado.lectura;
      const suyo = tipo === null ? 'no se sabe' : escribirTipo(tipo, '', { lenguaje });
      return `  ${textoDe(fraseDe(declarado, analisis))} | ${suyo}`;
    });
    const quejas = errores.map(
      ({ desde, hasta, mensaje, regla }) =>
        `  ${regla ?? 'sintaxis'} «${texto.slice(desde, hasta)}» ${mensaje}`,
    );
    return {
      errores,
      relato: [`${lenguaje}: ${texto}`, ...(errores.length > 0 ? quejas : frases)].join('\n'),
    };
  };

  it('valen las que aceptan los compiladores, y cada una dice lo suyo', async () => {
    const contadas = SUELTAS.map((ejemplo) => ({ ...ejemplo, ...contar(ejemplo) }));
    expect(
      contadas
        .filter(({ errores, espera }) => (errores.length === 0) !== (espera === 'bien'))
        .map(({ que }) => que),
    ).toEqual([]);
    await expect(`${contadas.map(({ relato }) => relato).join('\n\n')}\n`).toMatchFileSnapshot('sueltas.txt');
  });

  it('lo que no se mira se sigue sin mirar', () => {
    expect(SIN_MIRAR.filter((ejemplo) => contar(ejemplo).errores.length > 0)).toEqual([]);
  });
});
