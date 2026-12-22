import { describe, expect, test } from 'vitest';
import type { IdSeccion } from '../compartido/identificadores.ts';
import { capitulo } from '../curriculo/_pruebas/plan.ts';
import { aportaCapitulo } from './capitulo.ts';
import type { Aparicion, ValorDeAtributo } from './capitulo.ts';
import type { Conexion } from './conexiones.ts';
import type { Seccion } from './sentidos.ts';

function ordenadas(conexiones: readonly Conexion[]): readonly string[] {
  return conexiones.map(({ desde, motivo, hacia }) => `${desde} ${motivo} ${hacia}`).sort();
}

function aparicion(
  componente: string,
  atributos: Readonly<Record<string, ValorDeAtributo>>,
  seccion: IdSeccion | null = 'ambito#el-nombre',
  linea = 7,
  dentro: readonly string[] = [],
): Aparicion {
  return { componente, atributos, seccion, linea, dentro };
}

const secciones: readonly Seccion[] = [
  { id: 'ambito#el-nombre', titulo: 'El nombre', nivel: 2 },
  { id: 'ambito#la-vida', titulo: 'La vida', nivel: 3 },
];

/** Lo que aporta un único componente escrito dentro del apartado «el-nombre». */
function conexionesDe(
  componente: string,
  atributos: Readonly<Record<string, ValorDeAtributo>>,
): readonly string[] {
  const { conexiones, defectos } = aportaCapitulo('ambito', null, secciones, [
    aparicion(componente, atributos),
  ]);
  expect(defectos).toEqual([]);
  return ordenadas(conexiones).filter((una) => !una.startsWith('capitulo:ambito contiene'));
}

describe('aportaCapitulo', () => {
  test('el capítulo escrito existe aunque el plan aún no lo tenga, y contiene cada apartado', () => {
    const { elementos, conexiones } = aportaCapitulo('ambito', null, secciones, []);
    expect(elementos).toEqual(['capitulo:ambito', 'seccion:ambito#el-nombre', 'seccion:ambito#la-vida']);
    expect(ordenadas(conexiones)).toEqual([
      'capitulo:ambito contiene seccion:ambito#el-nombre',
      'capitulo:ambito contiene seccion:ambito#la-vida',
    ]);
  });

  test('lo escrito antes del primer titular sale del capítulo', () => {
    const { conexiones } = aportaCapitulo('ambito', null, [], [aparicion('Define', { id: 'nombre' }, null)]);
    expect(ordenadas(conexiones)).toEqual(['capitulo:ambito explica termino:nombre']);
  });

  test.each<[string, Readonly<Record<string, ValorDeAtributo>>, readonly string[]]>([
    ['Define', { id: 'ambito' }, ['seccion:ambito#el-nombre explica termino:ambito']],
    ['T', { id: 'pila', adelanto: 'Zona de memoria.' }, ['seccion:ambito#el-nombre menciona termino:pila']],
    ['F', { id: 'r-c23', en: '§6.2.1' }, ['seccion:ambito#el-nombre cita recurso:r-c23']],
    ['C', { id: 'memoria' }, ['seccion:ambito#el-nombre menciona capitulo:memoria']],
    ['C', { id: 'memoria', a: 'la-pila' }, ['seccion:ambito#el-nombre menciona seccion:memoria#la-pila']],
    ['Lamina', { id: 'lam-pila' }, ['seccion:ambito#el-nombre muestra lamina:lam-pila']],
    [
      'Lamina',
      { id: 'lam-pila', pieza: 'marco' },
      [
        'seccion:ambito#el-nombre muestra lamina:lam-pila',
        'seccion:ambito#el-nombre muestra pieza:lam-pila#marco',
      ],
    ],
    ['Diseccion', { id: 'dis-static' }, ['seccion:ambito#el-nombre muestra diseccion:dis-static']],
    [
      'Ejecucion',
      { id: 'ambito/ocultar', desde: 1 },
      ['seccion:ambito#el-nombre ejecuta ejemplo:ambito/ocultar'],
    ],
    ['RayosX', { id: 'rx-nombre', capas: ['fuente'] }, ['seccion:ambito#el-nombre muestra rayosx:rx-nombre']],
    ['Laboratorio', { id: 'lab03', escena: 'uno' }, ['seccion:ambito#el-nombre ejecuta laboratorio:lab03']],
    [
      'Instrumento',
      { id: 'ins-texto', escena: 'dos' },
      ['seccion:ambito#el-nombre ejecuta instrumento:ins-texto'],
    ],
    ['Secuencia', { id: 'sec-llamada' }, ['seccion:ambito#el-nombre muestra secuencia:sec-llamada']],
    ['Ecuacion', { id: 'ec-amdahl' }, ['seccion:ambito#el-nombre muestra ecuacion:ec-amdahl']],
    [
      'Codigo',
      { ejemplo: 'ambito/ocultar', archivo: 'a.c', region: 'r', resalta: '3' },
      ['seccion:ambito#el-nombre muestra ejemplo:ambito/ocultar'],
    ],
    [
      'Salida',
      { ejemplo: 'ambito/ocultar', paso: 'ejecutar' },
      ['seccion:ambito#el-nombre ejecuta ejemplo:ambito/ocultar'],
    ],
    ['Medicion', { id: 'ambito/tiempos' }, ['seccion:ambito#el-nombre muestra medicion:ambito/tiempos']],
    ['Mito', { n: 6 }, ['seccion:ambito#el-nombre refuta mito:6']],
    ['Hito', { id: 'ms-1960-algol' }, ['seccion:ambito#el-nombre menciona hito:ms-1960-algol']],
    [
      'Cronologia',
      { hitos: ['ms-1960-algol', 'ms-1967-bcpl'] },
      [
        'seccion:ambito#el-nombre menciona hito:ms-1960-algol',
        'seccion:ambito#el-nombre menciona hito:ms-1967-bcpl',
      ],
    ],
    ['Epi', { c: 'norma' }, []],
    ['Desarrolla', { tema: 'ocultacion' }, []],
    ['Nota', { titulo: 'Un aparte' }, []],
    ['Nota', {}, []],
    ['Comparativa', { titulo: 'C frente a C++' }, []],
    ['Comparativa', { id: 'tab-lenguajes', titulo: 'C frente a C++' }, []],
    ['Bytes', { valor: 255, tipo: 'uint8_t', orden: 'little', editable: true }, []],
  ])('<%s> %j', (componente, atributos, esperadas) => {
    expect(conexionesDe(componente, atributos)).toEqual(esperadas);
  });

  test('un hito que el plan asigna al capítulo se narra; los demás solo se mencionan', () => {
    const plan = capitulo('ambito', { hitos: ['ms-1960-algol'] });
    const { conexiones } = aportaCapitulo('ambito', plan, secciones, [
      aparicion('Hito', { id: 'ms-1960-algol' }),
      aparicion('Cronologia', { hitos: ['ms-1960-algol', 'ms-1967-bcpl'] }),
    ]);
    expect(ordenadas(conexiones).filter((una) => una.includes('hito:'))).toEqual([
      'seccion:ambito#el-nombre menciona hito:ms-1967-bcpl',
      'seccion:ambito#el-nombre narra hito:ms-1960-algol',
    ]);
  });

  test('una predicción es un elemento propio con su pregunta como título, y ejecuta su programa', () => {
    const { elementos, conexiones, incrustados } = aportaCapitulo('ambito', null, secciones, [
      aparicion('Predice', {
        id: 'que-imprime',
        pregunta: '¿Qué imprime?',
        ejemplo: 'ambito/colgante',
        paso: 'gcc',
      }),
      aparicion('Opcion', { correcta: true, salida: '7' }, 'ambito#el-nombre', 8, ['Predice']),
      aparicion('Respuesta', {}, 'ambito#el-nombre', 9, ['Predice']),
    ]);
    expect(elementos).toContain('prediccion:ambito/que-imprime');
    expect(incrustados).toEqual([['prediccion:ambito/que-imprime', '¿Qué imprime?']]);
    expect(ordenadas(conexiones).filter((una) => !una.startsWith('capitulo:'))).toEqual([
      'prediccion:ambito/que-imprime ejecuta ejemplo:ambito/colgante',
      'seccion:ambito#el-nombre contiene prediccion:ambito/que-imprime',
    ]);
  });

  test('un ejercicio es un elemento propio con su título', () => {
    const { elementos, conexiones, incrustados } = aportaCapitulo('ambito', null, secciones, [
      aparicion('Ejercicio', { id: 'sombra', titulo: 'Busca la sombra', tipo: 'lapiz' }),
      aparicion('Pista', {}, 'ambito#el-nombre', 8, ['Ejercicio']),
      aparicion('Solucion', {}, 'ambito#el-nombre', 9, ['Ejercicio']),
    ]);
    expect(elementos).toContain('ejercicio:ambito/sombra');
    expect(incrustados).toEqual([['ejercicio:ambito/sombra', 'Busca la sombra']]);
    expect(ordenadas(conexiones).filter((una) => !una.startsWith('capitulo:'))).toEqual([
      'seccion:ambito#el-nombre contiene ejercicio:ambito/sombra',
    ]);
  });
});

describe('dónde está escrita cada conexión', () => {
  test('da la primera línea en la que aparece; las de los apartados, la del capítulo', () => {
    const texto = aportaCapitulo('ambito', null, secciones, [
      aparicion('T', { id: 'pila' }, 'ambito#el-nombre', 12),
      aparicion('T', { id: 'pila' }, 'ambito#el-nombre', 40),
      aparicion('Predice', { id: 'p', pregunta: '¿Qué?', ejemplo: 'ambito/colgante' }, 'ambito#la-vida', 50),
    ]);
    expect(
      texto.lineaDe({ desde: 'seccion:ambito#el-nombre', hacia: 'termino:pila', motivo: 'menciona' }),
    ).toBe(12);
    expect(
      texto.lineaDe({ desde: 'prediccion:ambito/p', hacia: 'ejemplo:ambito/colgante', motivo: 'ejecuta' }),
    ).toBe(50);
    expect(
      texto.lineaDe({ desde: 'capitulo:ambito', hacia: 'seccion:ambito#la-vida', motivo: 'contiene' }),
    ).toBeNull();
    expect(
      texto.lineaDe({ desde: 'seccion:ambito#la-vida', hacia: 'termino:pila', motivo: 'menciona' }),
    ).toBeNull();
  });
});

describe('defectos de lo escrito', () => {
  function defectosDe(...apariciones: readonly Aparicion[]): readonly string[] {
    return aportaCapitulo('ambito', null, secciones, apariciones).defectos.map(
      ({ linea, que, arreglo }) => `${linea}: ${que} · ${arreglo}`,
    );
  }

  test('un componente que no existe', () => {
    expect(defectosDe(aparicion('Defina', { id: 'ambito' }))).toEqual([
      '7: <Defina> no es un componente del libro · Corrige el nombre; la lista está en docs/guias/componentes/README.md',
    ]);
  });

  test('las etiquetas en minúscula son HTML y no se comprueban aquí', () => {
    expect(defectosDe(aparicion('abbr', { title: 'x' }))).toEqual([]);
  });

  test('falta un atributo obligatorio', () => {
    expect(defectosDe(aparicion('F', { id: 'r-c23' }))).toEqual([
      '7: <F> no dice «en» · Añade en="…" con el lugar exacto de la obra',
    ]);
  });

  test('un atributo que el componente no admite, que casi siempre es una errata', () => {
    expect(defectosDe(aparicion('T', { id: 'pila', adelando: 'Zona.' }))).toEqual([
      '7: <T> no admite «adelando» · Quítalo o corrige su nombre: <T> admite id y adelanto',
    ]);
  });

  test('un atributo con un valor de otra clase', () => {
    expect(
      defectosDe(aparicion('Mito', { n: '6' }), aparicion('Cronologia', { hitos: 'ms-1960-algol' })),
    ).toEqual([
      '7: <Mito> espera un número en «n» · Escríbelo entre llaves: n={6}',
      "7: <Cronologia> espera una lista en «hitos» · Escríbela entre llaves: hitos={['ms-…', 'ms-…']}",
    ]);
  });

  test('un valor fuera de los admitidos', () => {
    expect(
      defectosDe(
        aparicion('Bytes', { valor: 1, tipo: 'u8', orden: 'medio' }),
        aparicion('Epi', { c: 'opinion' }),
      ),
    ).toEqual([
      '7: <Bytes> no admite «medio» en «orden» · Usa uno de estos valores: little, big',
      '7: <Epi> no admite «opinion» en «c» · Usa uno de estos valores: norma, implementacion, abi, observacion, ilustracion',
    ]);
  });

  test('cada clase de valor dice cómo se escribe', () => {
    expect(
      defectosDe(
        aparicion('Opcion', { correcta: 'sí', salida: 7 }),
        aparicion('Bytes', { valor: true, tipo: 'u8' }),
        aparicion('Define', { id: ['a'] }),
      ),
    ).toEqual([
      '7: <Opcion> espera un sí o un no en «correcta» · Escríbelo solo, sin valor: correcta',
      '7: <Opcion> espera un texto en «salida» · Escríbelo entre comillas: salida="…"',
      '7: <Bytes> espera un texto o un número en «valor» · Escríbelo entre comillas o, si es un número, entre llaves: valor={6}',
      '7: <Define> espera un texto en «id» · Escríbelo entre comillas: id="…"',
    ]);
  });

  test('la lista de lo que admite un componente se lee como una frase', () => {
    expect(
      defectosDe(
        aparicion('Nota', { titular: 'x' }),
        aparicion('Lamina', { id: 'lam-x', piesa: 'y' }),
        aparicion('Respuesta', { tono: 'x' }),
      ),
    ).toEqual([
      '7: <Nota> no admite «titular» · Quítalo o corrige su nombre: <Nota> admite titulo',
      '7: <Lamina> no admite «piesa» · Quítalo o corrige su nombre: <Lamina> admite id, pieza y recorrido',
      '7: <Respuesta> no admite «tono» · Quítalo: <Respuesta> no lleva atributos',
    ]);
  });

  test('sin el atributo que dice adónde apunta, un componente no aporta conexiones', () => {
    const { conexiones, defectos } = aportaCapitulo(
      'ambito',
      null,
      [],
      [
        aparicion('Define', {}, null),
        aparicion('T', { id: 3 }, null),
        aparicion('F', { en: '§1' }, null),
        aparicion('C', { a: 'la-pila' }, null),
        aparicion('Lamina', { pieza: 'marco' }, null),
        aparicion('Diseccion', {}, null),
        aparicion('Codigo', { archivo: 'a.c' }, null),
        aparicion('Mito', { n: '6' }, null),
        aparicion('Cronologia', { hitos: 'ms-1' }, null),
        aparicion('Predice', { pregunta: '¿Qué?' }, null),
      ],
    );
    expect(conexiones).toEqual([]);
    expect(defectos.map((defecto) => defecto.que)).toContain('<Define> no dice «id»');
    expect(defectos.find((defecto) => defecto.que === '<Define> no dice «id»')?.arreglo).toBe('Añade id="…"');
  });

  test('un valor que no se puede leer sin ejecutar el capítulo', () => {
    expect(defectosDe(aparicion('Define', { id: null }))).toEqual([
      '7: <Define> calcula «id» al ejecutarse y no se puede comprobar · Escribe el valor tal cual, sin expresiones',
    ]);
  });

  test('un listado que se calla cómo acaba el programa', () => {
    const listado = { ejemplo: 'cap/nota', archivo: 'nota.c' };
    expect(defectosDe(aparicion('Codigo', { ...listado, sinDesenlace: true }))).toEqual([]);
    expect(defectosDe(aparicion('Codigo', { ...listado, sinDesenlace: 'sí' }))).toEqual([
      '7: <Codigo> espera un sí o un no en «sinDesenlace» · Escríbelo solo, sin valor: sinDesenlace',
    ]);
  });

  test('un ejercicio de una clase que no existe', () => {
    expect(defectosDe(aparicion('Ejercicio', { id: 'e', titulo: 'E', tipo: 'test' }))).toEqual([
      '7: <Ejercicio> no admite «test» en «tipo» · Usa uno de estos valores: lapiz, instrumento, codigo, diseno',
    ]);
  });

  test('un id de predicción o de ejercicio que no sirve como dirección', () => {
    expect(
      defectosDe(
        aparicion('Predice', { id: 'Qué imprime', pregunta: '¿Qué?' }),
        aparicion('Ejercicio', { id: 'paso_2', titulo: 'Dos', tipo: 'lapiz' }),
      ),
    ).toEqual([
      '7: El id «Qué imprime» no sirve como dirección · Usa minúsculas sin tildes, cifras y guiones, como «que-imprime»',
      '7: El id «paso_2» no sirve como dirección · Usa minúsculas sin tildes, cifras y guiones, como «que-imprime»',
    ]);
  });

  test('dos predicciones o dos ejercicios con el mismo id', () => {
    expect(
      defectosDe(
        aparicion('Predice', { id: 'p', pregunta: '¿Uno?' }, 'ambito#el-nombre', 3),
        aparicion('Predice', { id: 'p', pregunta: '¿Dos?' }, 'ambito#la-vida', 12),
        aparicion('Ejercicio', { id: 'e', titulo: 'Uno', tipo: 'lapiz' }, 'ambito#la-vida', 20),
        aparicion('Ejercicio', { id: 'e', titulo: 'Dos', tipo: 'codigo' }, 'ambito#la-vida', 30),
      ),
    ).toEqual([
      '12: Ya hay una predicción «p» en la línea 3 · Dale otro id; el id sirve de dirección y no puede repetirse',
      '30: Ya hay un ejercicio «e» en la línea 20 · Dale otro id; el id sirve de dirección y no puede repetirse',
    ]);
  });
});
