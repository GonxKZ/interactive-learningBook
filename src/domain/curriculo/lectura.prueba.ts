import { describe, expect, it } from 'vitest';
import { capitulo, volumen } from './_pruebas/plan.ts';
import type { BorradorDeCapitulo, PlanDeCapitulo } from './capitulo.ts';
import {
  comprobarLectura,
  dependencias,
  PALABRAS_MINIMAS_POR_TEMA,
  prometidos,
  revisarLectura,
} from './lectura.ts';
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

describe('cada hueco, con su sitio y su arreglo', () => {
  const temas = { temas: [{ id: 'medir', compromiso: 'Sabrás medir' }] } as const;
  const sitio = (plan2: Parameters<typeof revisarLectura>[0], textos: readonly TextoDeCapitulo[]) =>
    revisarLectura(plan2, textos).huecos.map(({ capitulo: cual, que, arreglo, donde }) => ({
      cual,
      que,
      arreglo,
      donde,
    }));

  it('lo que salta en un uso señala ese uso', () => {
    const textos = [
      texto(bit, [usa('byte'), define('bit'), adelanta('bit'), usa('bit'), usa('qubit')]),
      texto(byte, [define('bit'), define('byte'), define('byte'), consulta('nada')]),
    ];
    expect(sitio(plan, textos)).toEqual([
      {
        cual: 'el-bit',
        que: 'da por sabido «byte» antes de construirlo (el-byte)',
        arreglo:
          'Lo construye el-byte, y aquí el lector aún no lo ha leído: adelanta lo imprescindible con <T id="byte" adelanto="…">',
        donde: { en: 'uso', indice: 0 },
      },
      {
        cual: 'el-bit',
        que: 'adelanta «bit», que el lector ya conoce de el-bit',
        arreglo: 'Quita «adelanto»: basta con <T id="bit">',
        donde: { en: 'uso', indice: 2 },
      },
      {
        cual: 'el-bit',
        que: 'da por sabido «qubit», que ningún capítulo construye',
        arreglo:
          'Comprueba el identificador. Si es un término nuevo, añádelo a «terminos» en el plan del capítulo que lo construye',
        donde: { en: 'uso', indice: 4 },
      },
      {
        cual: 'el-byte',
        que: 'define «bit», que corresponde a el-bit',
        arreglo: 'Ya lo construye el-bit: aquí basta con <T id="bit">',
        donde: { en: 'uso', indice: 0 },
      },
      {
        cual: 'el-byte',
        que: 'define «byte», que ya estaba definido',
        arreglo: 'Defínelo una sola vez y usa <T id="byte"> en las demás',
        donde: { en: 'uso', indice: 2 },
      },
      {
        cual: 'el-byte',
        que: 'enlaza «nada», que ningún capítulo construye',
        arreglo:
          'Comprueba el identificador. Si es un término nuevo, añádelo a «terminos» en el plan del capítulo que lo construye',
        donde: { en: 'uso', indice: 3 },
      },
    ]);
  });

  it('de un término mal escrito se propone el que sí existe', () => {
    expect(sitio(plan, [texto(bit, [define('bit'), usa('bits')])]).map(({ arreglo }) => arreglo)).toEqual([
      'Quizá querías escribir «bit»',
    ]);
  });

  it('definir antes de que llegue su capítulo, o lo que nadie construye, tiene otro arreglo', () => {
    const textos = [
      texto(bit, [define('bit'), define('byte'), usa('bit')]),
      texto(byte, [define('byte'), define('nibble')]),
    ];
    expect(sitio(plan, textos).map(({ arreglo }) => arreglo)).toEqual([
      'Lo construye el-byte, y aquí el lector aún no lo ha leído: adelanta lo imprescindible con <T id="byte" adelanto="…">',
      'Si este capítulo es el que lo construye, añádelo a «terminos» en su plan',
    ]);
  });

  it('usar un término antes de su definición en el mismo capítulo pide moverla', () => {
    const textos = [texto(bit, [usa('bit'), define('bit')]), texto(byte, [define('byte')])];
    expect(sitio(plan, textos)).toEqual([
      {
        cual: 'el-bit',
        que: 'da por sabido «bit» antes de construirlo (el-bit)',
        arreglo:
          'Se define más abajo en este mismo capítulo: lleva la definición antes o adelanta aquí lo imprescindible con <T id="bit" adelanto="…">',
        donde: { en: 'uso', indice: 0 },
      },
    ]);
  });

  it('una palabra sin enlazar se arregla enlazándola', () => {
    const nombra = (palabra: string, termino: string | null): Uso => ({ clase: 'nombra', palabra, termino });
    const textos = [
      texto(bit, [
        define('bit'),
        nombra('octeto', 'byte'),
        nombra('cúbit', null),
        nombra('nibble', 'nibble'),
      ]),
      texto(byte, [define('byte')]),
    ];
    expect(sitio(plan, textos).map(({ arreglo, donde }) => [arreglo, donde])).toEqual([
      [
        'Lo construye el-byte, y aquí el lector aún no lo ha leído: adelanta lo imprescindible con <T id="byte" adelanto="…">',
        { en: 'uso', indice: 1 },
      ],
      [
        'Si es un término del libro, añádelo a «terminos» en el plan del capítulo que lo construye',
        { en: 'uso', indice: 2 },
      ],
      [
        'Ningún capítulo construye «nibble»: añádelo a «terminos» en el plan del que deba hacerlo',
        { en: 'uso', indice: 3 },
      ],
    ]);
  });

  it('usar un término que el propio capítulo nunca define pide definirlo', () => {
    const textos = [texto(bit, [usa('bit')]), texto(byte, [define('byte')])];
    expect(sitio(plan, textos).map(({ que, arreglo }) => [que, arreglo])).toEqual([
      [
        'da por sabido «bit» antes de construirlo (el-bit)',
        'Este capítulo es el que lo construye: defínelo con <Define id="bit"> antes de usarlo',
      ],
      [
        'no construye «bit», como prometía',
        'Defínelo con <Define id="bit"> en el punto en que se entiende por primera vez',
      ],
    ]);
  });

  it('lo que falta del plan se señala en el capítulo, y un tema escrito, en su sitio', () => {
    const medir = capitulo('medir', {
      ...temas,
      terminos: ['ciclo'],
      laminas: ['lam-reloj'],
      rayosx: ['rx-reloj'],
      laboratorios: ['lab01'],
      instrumentos: ['ins-cronometro'],
      mitos: [3],
      hitos: ['ms-1946-eniac'],
      fuentes: ['obra-a', 'obra-b'],
    });
    const textos = [
      texto(medir, [], {
        desarrolla: [
          { tema: 'medir', palabras: PALABRAS_MINIMAS_POR_TEMA - 1 },
          { tema: 'contar', palabras: 200 },
        ],
        presentes: new Set(['recurso:obra-a']),
      }),
      texto(capitulo('otro'), [], { desarrolla: [] }),
    ];
    expect(sitio([volumen(1, medir, capitulo('otro'))], textos)).toEqual([
      {
        cual: 'medir',
        que: 'no construye «ciclo», como prometía',
        arreglo: 'Defínelo con <Define id="ciclo"> en el punto en que se entiende por primera vez',
        donde: { en: 'capitulo' },
      },
      {
        cual: 'medir',
        que: `despacha el tema «medir» en ${String(PALABRAS_MINIMAS_POR_TEMA - 1)} palabras`,
        arreglo: `Hacen falta al menos ${String(PALABRAS_MINIMAS_POR_TEMA)} palabras desde <Desarrolla> hasta el siguiente titular`,
        donde: { en: 'tema', tema: 'medir' },
      },
      {
        cual: 'medir',
        que: 'dice desarrollar «contar», que no está en su plan',
        arreglo: 'Usa uno de los temas de su plan: medir',
        donde: { en: 'tema', tema: 'contar' },
      },
      ...[
        ['lamina:lam-reloj', 'Incrústala con <Lamina id="lam-reloj" /> donde toque'],
        ['rayosx:rx-reloj', 'Incrústalo con <RayosX id="rx-reloj" /> donde toque'],
        ['laboratorio:lab01', 'Ábrelo con <Laboratorio id="lab01" /> donde toque'],
        ['instrumento:ins-cronometro', 'Ábrelo con <Instrumento id="ins-cronometro" /> donde toque'],
        ['mito:3', 'Cuéntalo con <Mito n={3} /> donde toque'],
        ['hito:ms-1946-eniac', 'Cuenta su historia con <Hito id="ms-1946-eniac">…</Hito>'],
        ['recurso:obra-b', 'Cítala con <F id="obra-b" en="…" /> en la frase que se apoya en ella'],
      ].map(([elemento, arreglo]) => ({
        cual: 'medir',
        que: `promete ${elemento ?? ''} y no aparece en su texto`,
        arreglo,
        donde: { en: 'capitulo' },
      })),
      {
        cual: 'otro',
        que: 'no desarrolla el tema «unico»',
        arreglo: 'Escribe <Desarrolla tema="unico" /> justo después del titular del apartado que lo cuenta',
        donde: { en: 'capitulo' },
      },
    ]);
  });

  it('un texto sin plan o repetido se señala entero', () => {
    const textos = [
      texto(bit, [define('bit')]),
      texto(byte, [define('byte')]),
      texto(capitulo('suelto'), []),
    ];
    const huecos = sitio(plan, [...textos, texto(bit, [define('bit')])]);
    expect(huecos).toEqual([
      {
        cual: 'suelto',
        que: 'tiene texto pero no figura en el plan',
        arreglo: 'Comprueba que el nombre del archivo es el identificador de su capítulo en el plan',
        donde: { en: 'capitulo' },
      },
      {
        cual: 'el-bit',
        que: 'tiene más de un texto',
        arreglo: 'Deja un solo texto para ese capítulo',
        donde: { en: 'capitulo' },
      },
    ]);
  });
});
