import { describe, expect, it } from 'vitest';
import { capitulo, volumen } from './_pruebas/plan.ts';
import type { BorradorDeCapitulo, PlanDeCapitulo } from './capitulo.ts';
import { comprobarLectura, dependencias, PALABRAS_MINIMAS_POR_TEMA, prometidos } from './lectura.ts';
import type { TextoDeCapitulo, Uso } from './lectura.ts';

const define = (termino: string): Uso => ({ clase: 'define', termino });
const usa = (termino: string): Uso => ({ clase: 'usa', termino });
const adelanta = (termino: string): Uso => ({ clase: 'adelanta', termino });
const consulta = (termino: string): Uso => ({ clase: 'consulta', termino });

const bit = capitulo('el-bit', { terminos: ['bit'] });
const byte = capitulo('el-byte', { terminos: ['byte'] });
const plan = [volumen(1, bit, byte)];

/** El texto de un capítulo que cumple todo lo que promete, salvo lo que la prueba cambie. */
const texto = (
  previsto: PlanDeCapitulo,
  usos: readonly Uso[],
  extra: Partial<TextoDeCapitulo> = {},
): TextoDeCapitulo => ({
  capitulo: previsto.id,
  usos,
  desarrolla: previsto.temas.map(({ id }) => ({ tema: id, palabras: PALABRAS_MINIMAS_POR_TEMA })),
  presentes: new Set(prometidos(previsto)),
  ...extra,
});

describe('lectura sin huecos', () => {
  it('definir y después usar, en el mismo capítulo o en otro posterior', () => {
    const textos = [
      texto(bit, [adelanta('byte'), define('bit'), usa('bit'), usa('byte')]),
      texto(byte, [usa('bit'), define('byte'), usa('byte')]),
    ];
    expect(comprobarLectura(plan, textos)).toEqual({ huecos: [], pendientes: [] });
  });

  it('dar algo por sabido antes de construirlo es un hueco, también dentro del mismo capítulo', () => {
    const textos = [
      texto(bit, [usa('bit'), define('bit'), usa('byte'), usa('qubit'), adelanta('cúbit')]),
      texto(byte, [define('byte')]),
    ];
    expect(comprobarLectura(plan, textos).huecos).toEqual([
      'el-bit da por sabido «bit» antes de construirlo (el-bit)',
      'el-bit da por sabido «byte» antes de construirlo (el-byte)',
      'el-bit da por sabido «qubit», que ningún capítulo construye',
      'el-bit adelanta «cúbit», que ningún capítulo construye',
    ]);
  });

  it('cuenta lo que dice el texto y no lo que prometía el plan', () => {
    const textos = [texto(bit, []), texto(byte, [usa('bit'), define('byte')])];
    expect(comprobarLectura(plan, textos).huecos).toEqual([
      'el-bit no construye «bit», como prometía',
      'el-byte da por sabido «bit» antes de construirlo (el-bit)',
    ]);
  });

  it('un capítulo sin escribir queda pendiente y no se culpa de ello a los demás', () => {
    const textos = [texto(byte, [usa('bit'), define('byte')])];
    expect(comprobarLectura(plan, textos)).toEqual({ huecos: [], pendientes: ['el-bit'] });
    expect(comprobarLectura(plan, [texto(bit, [define('bit'), usa('byte')])])).toEqual({
      huecos: ['el-bit da por sabido «byte» antes de construirlo (el-byte)'],
      pendientes: ['el-byte'],
    });
  });

  it('el orden es el del plan, no el de los textos', () => {
    const textos = [texto(byte, [usa('bit'), define('byte')]), texto(bit, [define('bit')])];
    expect(comprobarLectura(plan, textos).huecos).toEqual([]);
    const alReves = [volumen(1, byte), volumen(2, bit)];
    expect(comprobarLectura(alReves, textos).huecos).toEqual([
      'el-byte da por sabido «bit» antes de construirlo (el-bit)',
    ]);
  });

  it('un adelanto vale para el resto del capítulo, no para el siguiente', () => {
    const tres = [volumen(1, bit, capitulo('medio'), byte)];
    const textos = [
      texto(bit, [
        define('bit'),
        adelanta('byte'),
        usa('byte'),
        { clase: 'nombra', termino: 'byte', palabra: 'bytes' },
      ]),
      texto(capitulo('medio'), [usa('byte')]),
      texto(byte, [define('byte'), adelanta('bit')]),
    ];
    expect(comprobarLectura(tres, textos).huecos).toEqual([
      'medio da por sabido «byte» antes de construirlo (el-byte)',
      'el-byte adelanta «bit», que el lector ya conoce de el-bit',
    ]);
  });

  it('usar algo, o enlazarlo en una ficha, no es haberlo adelantado', () => {
    const textos = [
      texto(bit, [define('bit'), consulta('byte'), usa('byte'), usa('byte')]),
      texto(byte, [define('byte')]),
    ];
    const hueco = 'el-bit da por sabido «byte» antes de construirlo (el-byte)';
    expect(comprobarLectura(plan, textos).huecos).toEqual([hueco, hueco]);
  });

  it('una palabra corriente cuenta igual que un enlace: hay que saber qué es', () => {
    const textos = [
      texto(bit, [
        { clase: 'nombra', termino: 'byte', palabra: 'bytes' },
        { clase: 'nombra', termino: null, palabra: 'MESI' },
        define('bit'),
        { clase: 'nombra', termino: 'bit', palabra: 'bits' },
      ]),
      texto(byte, [define('byte')]),
    ];
    expect(comprobarLectura(plan, textos).huecos).toEqual([
      'el-bit escribe «bytes» sin enlazarlo, y el lector aún no sabe qué es',
      'el-bit escribe «MESI», que nadie explica',
    ]);
  });

  it('una ficha puede enlazar algo que se explica después, pero no algo que no existe', () => {
    const textos = [
      texto(bit, [define('bit'), consulta('byte'), consulta('qubit')]),
      texto(byte, [define('byte')]),
    ];
    expect(comprobarLectura(plan, textos).huecos).toEqual([
      'el-bit enlaza «qubit», que ningún capítulo construye',
    ]);
  });

  it('cada término se define una vez y en su capítulo', () => {
    const textos = [
      texto(bit, [define('bit'), define('bit'), define('byte'), define('nada')]),
      texto(byte, [define('byte')]),
    ];
    expect(comprobarLectura(plan, textos).huecos).toEqual([
      'el-bit define «bit», que ya estaba definido',
      'el-bit define «byte», que corresponde a el-byte',
      'el-bit define «nada», que corresponde a ningún capítulo',
    ]);
  });

  it('definir lo que toca a otro no acusa al otro ni da el concepto por construido', () => {
    const tres = [volumen(1, bit, capitulo('medio'), byte)];
    const textos = [
      texto(bit, [define('bit'), define('byte')]),
      texto(capitulo('medio'), [usa('byte')]),
      texto(byte, [define('byte')]),
    ];
    expect(comprobarLectura(tres, textos).huecos).toEqual([
      'el-bit define «byte», que corresponde a el-byte',
      'medio da por sabido «byte» antes de construirlo (el-byte)',
    ]);
  });

  it('un texto que sobra o que está dos veces no pasa inadvertido', () => {
    const uno = texto(bit, [define('bit')]);
    const otro = texto(bit, [define('bit')]);
    const textos = [uno, otro, texto(capitulo('ajeno'), []), texto(byte, [define('byte')])];
    expect(comprobarLectura(plan, textos).huecos).toEqual([
      'ajeno tiene texto pero no figura en el plan',
      'el-bit tiene más de un texto',
    ]);
  });
});

describe('promesas del plan', () => {
  const comprobar = (previsto: Partial<BorradorDeCapitulo>, extra: Partial<TextoDeCapitulo>) => {
    const unico = capitulo('tlb', previsto);
    return comprobarLectura([volumen(1, unico)], [texto(unico, [], extra)]).huecos;
  };
  const temas = [
    { id: 'uno', compromiso: '1' },
    { id: 'dos', compromiso: '2' },
  ] as const;

  it('cada tema ocupa texto de verdad, y puede repartirse en varios apartados', () => {
    expect(
      comprobar(
        { temas },
        {
          desarrolla: [
            { tema: 'uno', palabras: 79 },
            { tema: 'dos', palabras: 40 },
            { tema: 'dos', palabras: 40 },
            { tema: 'otro', palabras: 900 },
          ],
        },
      ),
    ).toEqual([
      'tlb despacha el tema «uno» en 79 palabras',
      'tlb dice desarrollar «otro», que no está en su plan',
    ]);
    expect(comprobar({ temas }, { desarrolla: [{ tema: 'dos', palabras: 80 }] })).toEqual([
      'tlb no desarrolla el tema «uno»',
    ]);
  });

  it('todo lo que el plan promete enseñar está en el texto', () => {
    const previsto = {
      laminas: ['lam-a'],
      rayosx: ['rx-a'],
      laboratorios: ['lab02'],
      instrumentos: ['ins-a'],
      mitos: [8],
      hitos: ['ms-1'],
      fuentes: ['r1', 'r2'],
    } as const;
    expect(comprobar(previsto, { presentes: new Set(['mito:8', 'recurso:r2']) })).toEqual([
      'tlb promete lamina:lam-a y no aparece en su texto',
      'tlb promete rayosx:rx-a y no aparece en su texto',
      'tlb promete laboratorio:lab02 y no aparece en su texto',
      'tlb promete instrumento:ins-a y no aparece en su texto',
      'tlb promete hito:ms-1 y no aparece en su texto',
      'tlb promete recurso:r1 y no aparece en su texto',
    ]);
    expect(comprobar(previsto, {})).toEqual([]);
  });
});

describe('dependencias entre capítulos', () => {
  it('salen de los términos que el texto da por sabidos', () => {
    const cache = capitulo('cache', { terminos: ['linea', 'via'] });
    const tres = [volumen(1, bit, byte, cache)];
    const textos = [
      texto(bit, [adelanta('byte'), define('bit'), usa('bit')]),
      texto(byte, [usa('bit'), define('byte'), consulta('linea')]),
      texto(cache, [usa('byte'), usa('bit'), usa('byte'), usa('nadie'), define('linea'), usa('linea')]),
    ];
    expect(dependencias(tres, textos)).toEqual([
      { capitulo: 'el-byte', necesita: 'el-bit', terminos: ['bit'] },
      { capitulo: 'cache', necesita: 'el-byte', terminos: ['byte'] },
      { capitulo: 'cache', necesita: 'el-bit', terminos: ['bit'] },
    ]);
  });

  it('una palabra sin enlazar también da el concepto por sabido', () => {
    const textos = [
      texto(bit, [define('bit')]),
      texto(byte, [
        { clase: 'nombra', termino: 'bit', palabra: 'bits' },
        { clase: 'nombra', termino: null, palabra: 'MESI' },
        define('byte'),
        { clase: 'nombra', termino: 'byte', palabra: 'bytes' },
      ]),
    ];
    expect(dependencias(plan, textos)).toEqual([
      { capitulo: 'el-byte', necesita: 'el-bit', terminos: ['bit'] },
    ]);
  });
});
