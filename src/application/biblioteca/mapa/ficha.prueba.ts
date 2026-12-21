import { describe, expect, it } from 'vitest';
import type { IdArista } from '#dominio/compartido/identificadores.ts';
import { obra } from '../_pruebas/obras.ts';
import { compactar } from '../catalogo.ts';
import { indexar } from '../indice.ts';
import { BIBLIOTECA, ESCRITOS, hito, PLAN, POR_QUE, responde } from './_pruebas/biblioteca.ts';
import { prepararDatosDelMapa } from './datos.ts';
import { buscarPreguntas, fichaDeObra, fichaDePregunta, nombrarObra } from './ficha.ts';
import { curvaDe, prepararMapa, repartirPorVolumen } from './mapa.ts';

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

  it('en cada paso, la obra elegida va delante de la principal del momento', () => {
    expect(ids(fichaDeObra(mapa, lugar('shannon'))?.pasos.map(({ obra: suya }) => suya) ?? [])).toEqual([
      'lamport',
      'edvac',
      'shannon',
    ]);
    expect(fichaDeObra(mapa, lugar('turing'))?.pasos.at(-1)?.obra.id).toBe('turing');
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
          ],
        },
      },
      new Map([...POR_QUE, ['e-5', 'Otra salida.'], ['e-3', 'Y siguió.'], ['e-6', 'Por aquí también.']]),
    );
    const posicion = conRamas.indice.catalogo.obras.ids.indexOf('herlihy');
    const pasos = fichaDeObra(conRamas, posicion)?.pasos ?? [];
    expect(pasos.map(({ ramas }) => ramas.map(({ obra: otra, sentido }) => `${sentido} ${otra.id}`))).toEqual(
      [['antes suelta'], [], [], ['despues suelta']],
    );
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
});
