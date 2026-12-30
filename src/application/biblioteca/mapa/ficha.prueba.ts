import { describe, expect, it } from 'vitest';
import type { IdArista } from '#dominio/compartido/identificadores.ts';
import { obra } from '../_pruebas/obras.ts';
import { compactar } from '../catalogo.ts';
import { indexar } from '../indice.ts';
import { BIBLIOTECA, ESCRITOS, hito, PLAN, POR_QUE, responde } from './_pruebas/biblioteca.ts';
import { prepararDatosDelMapa } from './datos.ts';
import {
  buscarPreguntas,
  fichaDeObra,
  fichaDePregunta,
  fichaDeSeleccion,
  nombrarObra,
  sinMarcas,
} from './ficha.ts';
import { aroEn, curvaDe, curvaDeSucesion, curvasDelHilo, prepararMapa, repartirPorVolumen } from './mapa.ts';

function mapaDe(biblioteca: typeof BIBLIOTECA, porQue: ReadonlyMap<IdArista, string> = POR_QUE) {
  const catalogo = compactar(biblioteca, PLAN);
  return prepararMapa(indexar(catalogo), prepararDatosDelMapa(biblioteca, PLAN, catalogo, porQue, ESCRITOS));
}
const mapa = mapaDe(BIBLIOTECA);
const lugar = (id: string): number => mapa.indice.catalogo.obras.ids.indexOf(id);
const ids = (obras: readonly { readonly id: string }[]): readonly string[] => obras.map(({ id }) => id);

describe('dónde se marca cada momento', () => {
  it('en la hoja de su obra si es de ese año; si no, en la fila de su año, fuera de las hojas', () => {
    // De 1936 a 1978 hay 43 filas. 1937 no tiene obras; el momento de 1979 cae fuera de las filas.
    const [calculo, edvac] = mapa.marcas;
    expect(calculo).toEqual({ x: 2.5, y: 41.5, enSuHoja: false });
    expect(edvac).toEqual({ x: 0, y: 33.5, enSuHoja: true });
  });

  it('dos marcas sueltas del mismo año no se tapan', () => {
    const { recursos, hipergrafo } = BIBLIOTECA;
    const otro = hito({ id: 'ms-otro', anio: 1937, recursos: ['edvac'] });
    const { marcas } = mapaDe({
      recursos,
      hipergrafo: { ...hipergrafo, hitos: [...hipergrafo.hitos, otro] },
    });
    expect(marcas.slice(0, 2).map(({ x }) => x)).toEqual([2.5, 5]);
  });
});

describe('el aro que hay en un punto', () => {
  const marcas = [
    { x: 0, y: 0.5, enSuHoja: true },
    { x: 4, y: 0.5, enSuHoja: false },
    { x: 7, y: 0.5, enSuHoja: false },
    { x: 7, y: 9.5, enSuHoja: false },
  ];
  const buscar = (x: number, y: number, alcance = 6) =>
    aroEn({ marcas }, { x, y }, { hoja: 2, fila: 8, alcance });

  it('es el más cercano, y un momento que está en su hoja no tiene', () => {
    expect(buscar(4, 0.5)).toBe(1);
    expect(buscar(5.4, 0.5)).toBe(1);
    expect(buscar(5.6, 0.5)).toBe(2);
    expect(buscar(0, 0.5)).toBeNull();
  });

  it('se mide en píxeles: una fila es más alta que ancha es una hoja', () => {
    // A tres hojas son 6 píxeles, justo el alcance. A una fila son 8, y no llega.
    expect(buscar(10, 0.5)).toBe(2);
    expect(buscar(10.1, 0.5)).toBeNull();
    expect(buscar(7, 1.5)).toBeNull();
    expect(buscar(7, 1.5, 8)).toBe(2);
    expect(buscar(7, 8.9)).toBe(3);
  });
});

describe('la curva de una respuesta', () => {
  it('va de marca a marca por el lado de la obra que responde', () => {
    const [primera] = mapa.datos.respuestas;
    expect(primera === undefined ? '' : curvaDe(mapa, primera)).toMatch(/^M2\.5 41\.5C\d.* 0 33\.5$/u);
  });

  it('sin alguno de los dos momentos no hay curva', () => {
    expect(curvaDe(mapa, { desde: 0, hacia: 99, porQue: '' })).toBe('');
    expect(curvaDe(mapa, { desde: 99, hacia: 0, porQue: '' })).toBe('');
  });
});

describe('las curvas de un hilo', () => {
  it('hay una por cada paso menos el primero, y sube del más antiguo al más reciente', () => {
    const pasos = [{ marca: { x: 2, y: 5.5 } }, { marca: { x: 0, y: 10.5 } }, { marca: { x: 1, y: 40.5 } }];
    const curvas = curvasDelHilo(mapa, pasos);
    expect(curvas).toHaveLength(2);
    expect(curvas[0]).toMatch(/^M0 10\.5C.* 2 5\.5$/u);
    expect(curvas[1]).toMatch(/^M1 40\.5C.* 0 10\.5$/u);
  });

  it('un paso solo, o ninguno, no tiene curva', () => {
    expect(curvasDelHilo(mapa, [])).toEqual([]);
    expect(curvasDelHilo(mapa, [{ marca: { x: 2, y: 5.5 } }])).toEqual([]);
  });
});

describe('la curva de una sucesión', () => {
  it('va por el otro lado y se abre menos que una respuesta entre los mismos momentos', () => {
    const extremo = (trazo: string): number => Number(/C(-?[\d.]+)/u.exec(trazo)?.[1]);
    // Con sitio de sobra a los lados, para que ninguna tope con el borde.
    const ancho = { ...mapa, disposicion: { ...mapa.disposicion, ancho: 200 } };
    const respuesta = extremo(curvaDe(ancho, { desde: 0, hacia: 1, porQue: '' }));
    const sucesion = extremo(curvaDeSucesion(ancho, { desde: 0, hacia: 1 }));
    expect(respuesta).toBeGreaterThan(0);
    expect(sucesion).toBeLessThan(0);
    expect(-sucesion).toBeLessThan(respuesta);
  });

  it('sin alguno de los dos momentos no hay curva', () => {
    expect(curvaDeSucesion(mapa, { desde: 0, hacia: 99 })).toBe('');
    expect(curvaDeSucesion(mapa, { desde: 99, hacia: 0 })).toBe('');
  });
});

describe('las obras de cada volumen', () => {
  it('se reparten por la carpeta de su original', () => {
    const partes = repartirPorVolumen(mapa, [lugar('turing'), lugar('herlihy'), lugar('lamport'), 99]);
    expect([...partes]).toEqual([
      [1, [lugar('turing'), lugar('lamport')]],
      [6, [lugar('herlihy')]],
    ]);
  });
});

describe('la ficha de una obra', () => {
  it('cuenta su hilo de lo reciente a lo antiguo, con el porqué junto a la obra que responde', () => {
    const ficha = fichaDeObra(mapa, lugar('edvac'));
    expect(ficha?.pasos.map(({ anio, obra: suya, porQue }) => [anio, suya.id, porQue])).toEqual([
      [1979, 'lamport', 'Había que ordenar.'],
      [1945, 'edvac', 'Había que recablear.'],
      // Documenta también el de 1937, y es la que se está mirando.
      [1937, 'edvac', null],
    ]);
  });

  it('la obra elegida se marca en su hoja, y las demás, en el año de su momento', () => {
    const pasos = fichaDeObra(mapa, lugar('lamport'))?.pasos ?? [];
    expect(pasos.map(({ anio, marca }) => [anio, marca.y, marca.enSuHoja])).toEqual([
      [1978, 0.5, true],
      [1945, 33.5, true],
      [1937, 41.5, false],
    ]);
  });

  it('salvo que su año no quepa entre los pasos vecinos', () => {
    const { recursos, hipergrafo } = BIBLIOTECA;
    // «tardia» documenta el momento de 1937 y es de 1970, después del paso siguiente, que es de 1945.
    const hitos = hipergrafo.hitos.map((uno) =>
      uno.id === 'ms-calculo' ? { ...uno, recursos: ['tardia'] } : uno,
    );
    const conTardia = mapaDe({
      recursos: new Map([...recursos, ['tardia', obra({ id: 'tardia', anio: 1970 })]]),
      hipergrafo: { ...hipergrafo, hitos },
    });
    const posicion = conTardia.indice.catalogo.obras.ids.indexOf('tardia');
    expect(fichaDeObra(conTardia, posicion)?.pasos.at(-1)).toMatchObject({
      anio: 1937,
      obra: { id: 'tardia', anio: 1970 },
      marca: { y: 41.5, enSuHoja: false },
    });
  });

  it('en cada paso, la obra elegida va delante de la principal del momento', () => {
    expect(ids(fichaDeObra(mapa, lugar('shannon'))?.pasos.map(({ obra: suya }) => suya) ?? [])).toEqual([
      'lamport',
      'edvac',
      'shannon',
    ]);
    expect(fichaDeObra(mapa, lugar('turing'))?.pasos.at(-1)?.obra.id).toBe('turing');
  });

  it('dice qué momentos de otro año se señalan con ella, y no los del suyo', () => {
    // «ms-calculo» es de 1937: la más cercana es la de Turing, de 1936. Las otras dos no lo señalan.
    const deOtroAnio = (id: string) => fichaDeObra(mapa, lugar(id))?.deOtroAnio;
    expect(deOtroAnio('turing')).toEqual([{ anio: 1937, titulo: 'Título de ms-calculo' }]);
    expect(deOtroAnio('shannon')).toEqual([]);
    expect(deOtroAnio('edvac')).toEqual([]);
  });

  it('un momento solo no es un hilo', () => {
    expect(fichaDeObra(mapa, lugar('herlihy'))?.pasos).toEqual([]);
  });

  it('en cada paso enseña las respuestas que quedan fuera', () => {
    const { recursos, hipergrafo } = BIBLIOTECA;
    const conRamas = mapaDe(
      {
        recursos: new Map([...recursos, ['suelta', obra({ id: 'suelta', anio: 1960 })]]),
        hipergrafo: {
          ...hipergrafo,
          hitos: [...hipergrafo.hitos, hito({ id: 'ms-rama', anio: 1960, recursos: ['suelta'] })],
          aristas: [
            ...hipergrafo.aristas,
            responde('e-5', 'ms-calculo', 'ms-rama'),
            responde('e-6', 'ms-rama', 'ms-suelto'),
            responde('e-9', 'ms-relojes', 'ms-suelto'),
          ],
        },
      },
      new Map([...POR_QUE, ['e-5', 'Otra salida.'], ['e-9', 'Y siguió.'], ['e-6', 'Por aquí también.']]),
    );
    const posicion = conRamas.indice.catalogo.obras.ids.indexOf('herlihy');
    const pasos = fichaDeObra(conRamas, posicion)?.pasos ?? [];
    expect(pasos.map(({ ramas }) => ramas.map(({ obra: otra, sentido }) => `${sentido} ${otra.id}`))).toEqual(
      [['antes suelta'], [], [], ['despues suelta']],
    );
  });

  it('dice qué va antes y qué va después en su mismo asunto, sin mezclarlo con el hilo', () => {
    const relojes = fichaDeObra(mapa, lugar('lamport'));
    expect(relojes?.asuntos.map(({ nombre, antes, despues }) => [nombre, antes?.id, despues?.id])).toEqual([
      ['Arco', undefined, 'herlihy'],
    ]);
    const suelto = fichaDeObra(mapa, lugar('herlihy'));
    expect(suelto?.asuntos.map(({ antes, despues }) => [antes?.id, despues])).toEqual([['lamport', null]]);
    expect(suelto?.pasos).toEqual([]);
    expect(fichaDeObra(mapa, lugar('edvac'))?.asuntos).toEqual([]);
  });

  it('dice qué capítulos la usan, primero los que se apoyan en ella', () => {
    const usos = fichaDeObra(mapa, lugar('lamport'))?.capitulos;
    expect(usos).toEqual([
      {
        id: 'orden',
        numero: '6·1',
        titulo: 'Capítulo orden',
        pregunta: '¿Pregunta de orden?',
        escrito: true,
        esFuente: true,
      },
      {
        id: 'maquina',
        numero: '1·2',
        titulo: 'Capítulo maquina',
        pregunta: '¿Pregunta de maquina?',
        escrito: false,
        esFuente: false,
      },
    ]);
  });

  it('separa lo que conviene leer antes, lo que viene después y lo relacionado, una vez cada obra', () => {
    const ficha = fichaDeObra(mapa, lugar('shannon'));
    expect(ids(ficha?.antes ?? [])).toEqual([]);
    expect(ids(ficha?.despues ?? [])).toEqual(['edvac']);
    expect(ids(ficha?.relacionadas ?? [])).toEqual(['lamport', 'edvac', 'turing']);
    expect(ids(fichaDeObra(mapa, lugar('edvac'))?.antes ?? [])).toEqual(['shannon']);
  });

  it('una posición que no existe no tiene ficha', () => {
    expect(fichaDeObra(mapa, 99)).toBeNull();
    expect(nombrarObra(mapa, -1)).toBeNull();
  });

  it('nombra las obras como la lista', () => {
    expect(nombrarObra(mapa, lugar('turing'))).toMatchObject({
      id: 'turing',
      anio: 1936,
      posicion: lugar('turing'),
    });
  });
});

describe('la ficha de lo que deja un filtro', () => {
  const todas = new Set(mapa.indice.catalogo.obras.ids.keys());

  it('cuenta la cadena más larga entre sus obras y qué respuestas la forman', () => {
    const ficha = fichaDeSeleccion(mapa, todas, null);
    expect(ficha.pasos.map(({ anio }) => anio)).toEqual([1979, 1945, 1937]);
    expect(ficha.respuestas).toEqual([0, 1]);
    expect(ficha.otras).toEqual([]);
  });

  it('con años elegidos solo entran los momentos de esos años', () => {
    const ficha = fichaDeSeleccion(mapa, todas, { desde: 1937, hasta: 1945 });
    expect(ficha.pasos.map(({ anio }) => anio)).toEqual([1945, 1937]);
    expect(ficha.respuestas).toEqual([0]);
    expect(fichaDeSeleccion(mapa, todas, { desde: 1938, hasta: 1979 }).respuestas).toEqual([1]);
    expect(fichaDeSeleccion(mapa, todas, { desde: 1937, hasta: 1978 }).respuestas).toEqual([0]);
  });

  it('de cada momento enseña una obra de la selección', () => {
    const suyas = new Set([lugar('shannon'), lugar('edvac')]);
    const ficha = fichaDeSeleccion(mapa, suyas, null);
    // «edvac» documenta los dos momentos y en el de 1937 va antes la más cercana a ese año.
    expect(ids(ficha.pasos.map(({ obra: suya }) => suya))).toEqual(['edvac', 'shannon']);
  });

  it('si ninguna respondió a otra, no hay nada que contar', () => {
    expect(fichaDeSeleccion(mapa, new Set([lugar('herlihy')]), null)).toEqual({
      pasos: [],
      otras: [],
      respuestas: [],
    });
    expect(fichaDeSeleccion(mapa, new Set(), null).respuestas).toEqual([]);
  });

  it('las respuestas que quedan fuera de la cadena se dan aparte, de lo reciente a lo antiguo', () => {
    const { recursos, hipergrafo } = BIBLIOTECA;
    const conRamas = mapaDe(
      {
        recursos: new Map([
          ...recursos,
          ['una', obra({ id: 'una', anio: 1960 })],
          ['dos', obra({ id: 'dos', anio: 1970 })],
        ]),
        hipergrafo: {
          ...hipergrafo,
          hitos: [
            ...hipergrafo.hitos,
            hito({ id: 'ms-una', anio: 1960, recursos: ['una'] }),
            hito({ id: 'ms-dos', anio: 1970, recursos: ['dos'] }),
          ],
          aristas: [
            ...hipergrafo.aristas,
            responde('e-5', 'ms-calculo', 'ms-una'),
            responde('e-6', 'ms-calculo', 'ms-dos'),
          ],
        },
      },
      new Map([...POR_QUE, ['e-5', 'Una.'], ['e-6', 'Dos.']]),
    );
    const ficha = fichaDeSeleccion(conRamas, new Set(conRamas.indice.catalogo.obras.ids.keys()), null);
    expect(ficha.pasos).toHaveLength(3);
    expect(ids(ficha.otras)).toEqual(['dos', 'una']);
    expect(ficha.respuestas).toHaveLength(4);
  });
});

describe('la ficha de una pregunta', () => {
  it('da el capítulo, sus fuentes de lo reciente a lo antiguo con su hoja y cuántas lecturas más propone', () => {
    const ficha = fichaDePregunta(mapa, 'maquina');
    expect(ficha?.capitulo).toMatchObject({ id: 'maquina', numero: '1·2', escrito: false });
    expect(ficha?.fuentes.map(({ obra: suya, hoja }) => [suya.id, hoja.y])).toEqual([
      ['edvac', 33.5],
      ['shannon', 40.5],
    ]);
    expect(ficha?.lecturas).toBe(1);
  });

  it('una pregunta que no existe no tiene ficha', () => {
    expect(fichaDePregunta(mapa, 'no-existe')).toBeNull();
  });
});

describe('buscar una pregunta', () => {
  it('sin escribir nada salen todas, en el orden del libro', () => {
    expect(ids(buscarPreguntas(mapa, ''))).toEqual(['calcular', 'maquina', 'orden']);
  });

  it('busca en la pregunta, en el título y en el número del capítulo, sin tildes', () => {
    expect(ids(buscarPreguntas(mapa, 'MÁQUINA'))).toEqual(['maquina']);
    expect(ids(buscarPreguntas(mapa, 'capitulo pregunta'))).toHaveLength(3);
    expect(ids(buscarPreguntas(mapa, '6·1'))).toEqual(['orden']);
    expect(buscarPreguntas(mapa, 'zzz')).toEqual([]);
  });

  it('el código se busca y se lee en voz alta sin sus comillas', () => {
    expect(sinMarcas('¿Por qué `int* a, b;` declara un puntero y un `int`?')).toBe(
      '¿Por qué int* a, b; declara un puntero y un int?',
    );
  });
});
