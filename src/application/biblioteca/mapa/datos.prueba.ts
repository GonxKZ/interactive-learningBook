import { describe, expect, it } from 'vitest';
import { compactar } from '../catalogo.ts';
import { BIBLIOTECA, ESCRITOS, hito, PLAN, POR_QUE, sigue } from './_pruebas/biblioteca.ts';
import { disponerCatalogo, prepararDatosDelMapa } from './datos.ts';
import { leerDatosDelMapa } from './leer-datos.ts';

const catalogo = compactar(BIBLIOTECA, PLAN);
const datos = prepararDatosDelMapa(BIBLIOTECA, PLAN, catalogo, POR_QUE, ESCRITOS);
const obra = (id: string): number => catalogo.obras.ids.indexOf(id);
const comoLlega = (valor: unknown): unknown => JSON.parse(JSON.stringify(valor));

describe('la pregunta de cada capítulo, como una faceta más', () => {
  it('cada pregunta tiene las obras de su capítulo, y una copia cuenta como su original', () => {
    expect(catalogo.opciones.capitulo).toEqual([
      { clave: 'calcular', etiqueta: '¿Pregunta de calcular?' },
      { clave: 'maquina', etiqueta: '¿Pregunta de maquina?' },
      { clave: 'orden', etiqueta: '¿Pregunta de orden?' },
    ]);
    const ids = catalogo.miembros.capitulo.map((suyas) => suyas.map((p) => catalogo.obras.ids[p]));
    expect(ids).toEqual([['turing', 'shannon'], ['shannon', 'edvac', 'lamport'], ['lamport']]);
  });

  it('sin plan no hay preguntas', () => {
    expect(compactar(BIBLIOTECA).opciones.capitulo).toEqual([]);
  });
});

describe('los datos del mapa', () => {
  it('cada carpeta va en la capa de su volumen, en el orden del plan', () => {
    expect(datos.carpetas).toEqual([
      { volumen: 1, capa: 0 },
      { volumen: 6, capa: 1 },
    ]);
  });

  it('cada capítulo lleva su número, su título y las obras sin las que no podría escribirse', () => {
    expect(datos.capitulos).toEqual([
      {
        numero: '1·1',
        titulo: 'Capítulo calcular',
        escrito: false,
        fuentes: [obra('turing'), obra('shannon')],
      },
      {
        numero: '1·2',
        titulo: 'Capítulo maquina',
        escrito: false,
        fuentes: [obra('shannon'), obra('edvac')],
      },
      { numero: '6·1', titulo: 'Capítulo orden', escrito: true, fuentes: [obra('lamport')] },
    ]);
  });

  it('los momentos van por años, con la obra más cercana a su año delante y el capítulo que los cuenta', () => {
    expect(datos.momentos.map(({ id, obras, capitulo }) => ({ id, obras, capitulo }))).toEqual([
      { id: 'ms-calculo', obras: [obra('turing'), obra('shannon'), obra('edvac')], capitulo: 'calcular' },
      { id: 'ms-edvac', obras: [obra('edvac')], capitulo: 'maquina' },
      { id: 'ms-relojes', obras: [obra('lamport')], capitulo: 'orden' },
      { id: 'ms-suelto', obras: [obra('herlihy')], capitulo: null },
    ]);
  });

  it('un momento sin ninguna obra en el catálogo no sale, ni los vínculos que pasan por él', () => {
    const { recursos, hipergrafo } = BIBLIOTECA;
    const conUnoVacio = {
      recursos,
      hipergrafo: {
        ...hipergrafo,
        hitos: [...hipergrafo.hitos, hito({ id: 'ms-vacio', anio: 1940, recursos: ['no-existe'] })],
        aristas: [
          ...hipergrafo.aristas,
          sigue('e-9', 'ms-calculo', 'ms-vacio'),
          sigue('e-10', 'ms-vacio', 'ms-edvac'),
        ],
      },
    };
    const otros = prepararDatosDelMapa(conUnoVacio, PLAN, catalogo, POR_QUE, ESCRITOS);
    expect(otros.momentos).toEqual(datos.momentos);
    expect(otros.respuestas).toEqual(datos.respuestas);
    expect(otros.sucesiones).toEqual(datos.sucesiones);
  });

  it('es una respuesta la que resuelve o influye, y va hacia delante', () => {
    expect(datos.respuestas).toEqual([
      { desde: 0, hacia: 1, porQue: 'Había que recablear.' },
      { desde: 1, hacia: 2, porQue: 'Había que ordenar.' },
    ]);
    const { recursos, hipergrafo } = BIBLIOTECA;
    const aristas = hipergrafo.aristas.map((arista) =>
      arista.id === 'e-1' ? { ...arista, tipo: 'historical_influence' as const } : arista,
    );
    const otros = prepararDatosDelMapa(
      { recursos, hipergrafo: { ...hipergrafo, aristas } },
      PLAN,
      catalogo,
      POR_QUE,
      ESCRITOS,
    );
    expect(otros.respuestas).toEqual(datos.respuestas);
  });

  it('sin un texto escrito aparte, una respuesta se cuenta con lo que dice el grafo', () => {
    const otros = prepararDatosDelMapa(BIBLIOTECA, PLAN, catalogo, new Map(), ESCRITOS);
    expect(otros.respuestas.map(({ porQue }) => porQue)).toEqual(['x', 'x']);
  });

  it('ir detrás no es responder: van aparte, solo hacia delante y si no se saltan a nadie', () => {
    // La e-11 une el primero con el tercero, que tratan de lo mismo y no van seguidos.
    expect(datos.sucesiones).toEqual([{ desde: 2, hacia: 3 }]);
    expect(datos.momentos.map(({ asunto }) => asunto)).toEqual(['Arco', 'Arco', 'Arco', 'Arco']);
  });

  it('dos que solo van seguidos no pasan por respuesta aunque alguien les escriba un porqué', () => {
    const conTexto: typeof POR_QUE = new Map([...POR_QUE, ['e-7', 'Parece una respuesta.']]);
    const otros = prepararDatosDelMapa(BIBLIOTECA, PLAN, catalogo, conTexto, ESCRITOS);
    expect(otros.respuestas).toEqual(datos.respuestas);
    expect(otros.sucesiones).toEqual(datos.sucesiones);
  });

  it('las parejas van una vez, sin copias, sin obras que no existen y sin una obra consigo misma', () => {
    expect(datos.antes).toEqual([
      [obra('edvac'), obra('shannon')],
      [obra('lamport'), obra('turing')],
    ]);
    expect(datos.relacionadas).toEqual([
      [obra('turing'), obra('shannon')],
      [obra('shannon'), obra('edvac')],
      [obra('shannon'), obra('lamport')],
    ]);
  });

  it('dispone las obras del catálogo con cada carpeta en su capa', () => {
    const mapa = disponerCatalogo(catalogo, datos);
    // En 1978, la de la capa honda queda a la derecha del centro y la otra, a su izquierda.
    expect(mapa.filas[0]).toEqual([obra('herlihy'), obra('lamport')]);
    expect(mapa.filas.at(-1)).toEqual([obra('turing')]);
  });

  it('una carpeta sin volumen, o un capítulo que el plan no tiene, detienen la construcción', () => {
    expect(() => prepararDatosDelMapa(BIBLIOTECA, PLAN.slice(0, 1), catalogo, POR_QUE, ESCRITOS)).toThrow(
      'Ningún volumen se apoya en la carpeta «Carpeta 12»',
    );
    const sinCapitulos = PLAN.map((volumen) => ({ ...volumen, capitulos: [] }));
    expect(() => prepararDatosDelMapa(BIBLIOTECA, sinCapitulos, catalogo, POR_QUE, ESCRITOS)).toThrow(
      'El catálogo nombra el capítulo «calcular» y el plan no lo tiene',
    );
  });
});

describe('leer los datos del mapa que llegan por la red', () => {
  it('acepta los que salen de prepararlos, tal cual', () => {
    expect(leerDatosDelMapa(comoLlega(datos), catalogo)).toEqual(datos);
  });

  const [respuesta] = datos.respuestas;
  const [momento] = datos.momentos;
  const [capitulo] = datos.capitulos;
  const otros = <Cosa>(lista: readonly Cosa[]): readonly Cosa[] => lista.slice(1);
  const TOTAL = catalogo.obras.ids.length;

  it.each([
    ['algo que no es un objeto', null],
    ['una lista', []],
    ['un volumen que no existe', { ...datos, carpetas: [{ volumen: 9, capa: 0 }, ...otros(datos.carpetas)] }],
    [
      'una capa que no es entera',
      { ...datos, carpetas: [{ volumen: 1, capa: 0.5 }, ...otros(datos.carpetas)] },
    ],
    ['una carpeta que no es un objeto', { ...datos, carpetas: [1, ...otros(datos.carpetas)] }],
    ['una carpeta de menos', { ...datos, carpetas: otros(datos.carpetas) }],
    ['un capítulo de menos', { ...datos, capitulos: otros(datos.capitulos) }],
    ['un capítulo que no es un objeto', { ...datos, capitulos: ['x', ...otros(datos.capitulos)] }],
    [
      'un capítulo sin número',
      { ...datos, capitulos: [{ ...capitulo, numero: 1 }, ...otros(datos.capitulos)] },
    ],
    [
      'un capítulo sin título',
      { ...datos, capitulos: [{ ...capitulo, titulo: 1 }, ...otros(datos.capitulos)] },
    ],
    [
      'un capítulo de otro volumen',
      { ...datos, capitulos: [{ ...capitulo, escrito: 1 }, ...otros(datos.capitulos)] },
    ],
    [
      'una fuente que no existe',
      { ...datos, capitulos: [{ ...capitulo, fuentes: [TOTAL] }, ...otros(datos.capitulos)] },
    ],
    ['un momento que no es un objeto', { ...datos, momentos: [...datos.momentos, 3] }],
    [
      'un momento sin identificador',
      { ...datos, momentos: [{ ...momento, id: 3 }, ...otros(datos.momentos)] },
    ],
    [
      'un momento con un nombre que no es de hito',
      { ...datos, momentos: [{ ...momento, id: 'x' }, ...otros(datos.momentos)] },
    ],
    ['un momento sin año', { ...datos, momentos: [{ ...momento, anio: '1936' }, ...otros(datos.momentos)] }],
    [
      'un momento sin título',
      { ...datos, momentos: [{ ...momento, titulo: null }, ...otros(datos.momentos)] },
    ],
    [
      'un momento con una obra que no existe',
      { ...datos, momentos: [{ ...momento, obras: [-1] }, ...otros(datos.momentos)] },
    ],
    [
      'un momento con un capítulo raro',
      { ...datos, momentos: [{ ...momento, capitulo: 3 }, ...otros(datos.momentos)] },
    ],
    ['una pareja de tres', { ...datos, antes: [[0, 1, 2]] }],
    ['una pareja con una obra que no existe', { ...datos, relacionadas: [[0, TOTAL]] }],
    ['unas parejas que no son una lista', { ...datos, relacionadas: 'ninguna' }],
    ['una respuesta que no es un objeto', { ...datos, respuestas: [1] }],
    ['una respuesta hacia atrás', { ...datos, respuestas: [{ ...respuesta, desde: 1, hacia: 0 }] }],
    ['una respuesta a sí misma', { ...datos, respuestas: [{ ...respuesta, desde: 1, hacia: 1 }] }],
    ['una respuesta desde un momento que no existe', { ...datos, respuestas: [{ ...respuesta, desde: -1 }] }],
    ['una respuesta a un momento que no existe', { ...datos, respuestas: [{ ...respuesta, hacia: 4 }] }],
    ['un momento sin asunto', { ...datos, momentos: [{ ...momento, asunto: 1 }, ...otros(datos.momentos)] }],
    ['una sucesión hacia atrás', { ...datos, sucesiones: [{ desde: 1, hacia: 0 }] }],
    ['una sucesión que no es un objeto', { ...datos, sucesiones: [0] }],
    ['unas sucesiones que no llegan', { ...datos, sucesiones: undefined }],
    ['una respuesta sin texto', { ...datos, respuestas: [{ ...respuesta, porQue: undefined }] }],
  ])('rechaza %s', (_, malo) => {
    expect(leerDatosDelMapa(comoLlega(malo), catalogo)).toBeNull();
  });
});
