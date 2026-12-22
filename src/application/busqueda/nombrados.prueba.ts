import { describe, expect, it } from 'vitest';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import { mesaDeCuenta, motorDeCuenta } from '#aplicacion/laboratorio/_pruebas/cuenta.ts';
import { registrarModulos } from '#aplicacion/laboratorio/registro.ts';
import { crearRotulador } from '#aplicacion/libro/rotulos.ts';
import {
  armarLibro,
  capitulo,
  carpeta,
  diseccion,
  ecuacion,
  hiperarista,
  hito,
  laboratorio,
  lamina,
  mesa,
  mito,
  obra,
  pieza,
  ruta,
  secuencia,
  termino,
  volumen,
} from './_pruebas/fabrica.ts';
import { escenasDelRegistro, nombrarLibro } from './nombrados.ts';
import type { EscenasDeCadaMesa, Nombrado } from './nombrados.ts';

const LIBRO = armarLibro({
  volumenes: [
    volumen(2, [
      capitulo('memoria-virtual', 'Un espacio de direcciones para cada uno', ['memoria-virtual', 'pagina']),
      capitulo('tlb', 'Una caché para las traducciones', ['tlb']),
      capitulo('paginas-enormes', 'Páginas de dos megas', ['pagina-enorme']),
    ]),
  ],
  secciones: [
    [
      'memoria-virtual',
      [
        { id: 'memoria-virtual#que-promete', titulo: 'Qué promete', nivel: 2 },
        { id: 'memoria-virtual#paginas-y-marcos', titulo: 'Páginas y marcos', nivel: 3 },
      ],
    ],
    ['tlb', [{ id: 'tlb#cuando-no-esta', titulo: 'Cuando no está', nivel: 2 }]],
  ],
  terminos: [
    termino('memoria-virtual', 'memoria virtual', 'virtual memory'),
    termino('pagina', 'página', 'page'),
    termino('tlb', 'TLB', 'translation lookaside buffer', ['TLBs', 'TLB']),
    termino('pagina-enorme', 'página enorme', 'huge page', ['superpágina']),
  ],
  conexiones: [
    { desde: 'seccion:memoria-virtual#paginas-y-marcos', hacia: 'termino:pagina', motivo: 'explica' },
    { desde: 'seccion:memoria-virtual#que-promete', hacia: 'termino:tlb', motivo: 'menciona' },
    { desde: 'capitulo:tlb', hacia: 'termino:no-existe', motivo: 'explica' },
  ],
  laminas: [
    lamina('lam-tlb', 'La TLB por dentro', [
      pieza('entrada', 'Una entrada', { ingles: 'entry' }),
      pieza('etiqueta', 'Etiqueta de página virtual', { padre: 'entrada' }),
    ]),
  ],
  disecciones: [
    diseccion('dis-pte', 'Una entrada de tabla de páginas', [pieza('presente', 'El bit de presencia')]),
  ],
  ecuaciones: [ecuacion('ec-amat', 'Tiempo medio de acceso')],
  secuencias: [secuencia('sec-fallo', 'Un fallo de página')],
  laboratorios: [
    laboratorio('lab03', 'Memoria virtual', ['tlb', 'paginas', 'segmentos']),
    laboratorio('lab05', 'Planificación', ['turnos']),
  ],
  mesas: [
    mesa('lab03/tlb', 'La TLB'),
    mesa('lab03/paginas', 'Tablas de páginas'),
    mesa('lab05/turnos', 'Turnos'),
    mesa('ins-reloj', 'El algoritmo del reloj'),
  ],
  mitos: [mito(8, 'La memoria virtual es lo mismo que el espacio de intercambio')],
  incrustados: [
    ['rayosx:rx-mov', 'Una lectura de memoria'],
    ['ejemplo:tlb/paginas', 'Tocar una de cada página'],
    ['prediccion:tlb/viajes', '¿Cuántos viajes a memoria?'],
  ],
  recursos: [
    obra('denning-1970-virtual-memory', 'Virtual Memory', ['Peter J. Denning'], 1970, {
      carpeta: '03_sistema_operativo_y_memoria_virtual',
    }),
    obra(
      'ostep',
      'Operating Systems: Three Easy Pieces',
      ['Remzi Arpaci-Dusseau', 'Andrea Arpaci-Dusseau'],
      2018,
      {
        anioOriginal: 2008,
        carpeta: '03_sistema_operativo_y_memoria_virtual',
      },
    ),
    obra('copia-de-ostep', 'Operating Systems: Three Easy Pieces', ['Remzi Arpaci-Dusseau'], 2018, {
      copiaDe: 'ostep',
      carpeta: '03_sistema_operativo_y_memoria_virtual',
    }),
    obra('notas-del-autor', 'Notas de partida', ['Equipo'], 2026, {
      acceso: 'documento-de-origen',
      carpeta: '00_fuentes_origen',
    }),
  ],
  hitos: [hito('ms-1968-denning-working-set', 1968, 'Modelo Working Set y comprensión del thrashing')],
  hiperaristas: [hiperarista('he-memoria', 'La memoria por capas')],
  rutas: [ruta('track-memoria', 'De la memoria al proceso')],
  carpetas: [
    carpeta('03_sistema_operativo_y_memoria_virtual', 'Sistema operativo y memoria virtual'),
    carpeta('00_fuentes_origen', 'Fuentes de origen'),
  ],
});

const ESCENAS: EscenasDeCadaMesa = new Map([
  [
    'lab03/tlb',
    [
      { id: 'acierto', titulo: 'Un acierto en la TLB' },
      { id: 'libre', titulo: 'Libre' },
    ],
  ],
  ['lab05/turnos', [{ id: 'dos-procesos', titulo: 'Dos procesos por turnos' }]],
  ['lab03/segmentos', [{ id: 'sin-mesa', titulo: 'Una escena de una mesa que no está' }]],
  ['ins-reloj', [{ id: 'dos-vueltas', titulo: 'Dos vueltas del reloj' }]],
]);

const nombrados = nombrarLibro(LIBRO, ESCENAS);
const de = (elemento: Elemento): Nombrado | undefined => nombrados.find((uno) => uno.elemento === elemento);

describe('qué se puede encontrar por su nombre', () => {
  it('un capítulo escrito, con su número y los términos que explica según el plan', () => {
    expect(de('capitulo:memoria-virtual')).toEqual({
      elemento: 'capitulo:memoria-virtual',
      titulo: 'Un espacio de direcciones para cada uno',
      contexto: 'Capítulo 2·1',
      alias: ['2·1'],
      datos: [],
      explica: ['termino:memoria-virtual', 'termino:pagina'],
    });
  });

  it('un capítulo sin escribir no se ofrece, porque su página todavía no existe', () => {
    expect(de('capitulo:paginas-enormes')).toBeUndefined();
  });

  it('un apartado, con el término que define dentro', () => {
    expect(de('seccion:memoria-virtual#paginas-y-marcos')).toEqual({
      elemento: 'seccion:memoria-virtual#paginas-y-marcos',
      titulo: 'Páginas y marcos',
      contexto: '2·1 Un espacio de direcciones para cada uno',
      alias: [],
      datos: [],
      explica: ['termino:pagina'],
    });
  });

  it('mencionar un término no es explicarlo, y lo que no existe no se explica', () => {
    expect(de('seccion:memoria-virtual#que-promete')?.explica).toEqual([]);
    expect(de('capitulo:tlb')?.explica).toEqual(['termino:tlb']);
  });

  it('un término, con su nombre inglés y sus variantes, sin repetir el propio nombre', () => {
    expect(de('termino:tlb')).toEqual({
      elemento: 'termino:tlb',
      titulo: 'TLB',
      contexto: 'Término, en inglés translation lookaside buffer',
      alias: ['translation lookaside buffer', 'TLBs'],
      datos: [],
      explica: [],
    });
  });

  it('las piezas de láminas y disecciones, con su nombre inglés si lo tienen', () => {
    expect(de('pieza:lam-tlb#entrada')).toMatchObject({ titulo: 'Una entrada', alias: ['entry'] });
    expect(de('pieza:lam-tlb#etiqueta')).toMatchObject({
      contexto: 'Pieza de «La TLB por dentro»',
      alias: [],
    });
    expect(de('pieza:dis-pte#presente')).toMatchObject({ titulo: 'El bit de presencia' });
  });

  it('los laboratorios se encuentran también por su número', () => {
    expect(de('laboratorio:lab03')).toMatchObject({
      contexto: 'Laboratorio',
      alias: ['lab03', 'Laboratorio 3'],
    });
    expect(de('instrumento:ins-reloj')).toMatchObject({ contexto: 'Instrumento', alias: [] });
  });

  it('cada mesa de un laboratorio lleva al punto de su página donde está', () => {
    expect(de('laboratorio:lab03#tlb')).toEqual({
      elemento: 'laboratorio:lab03#tlb',
      titulo: 'La TLB',
      contexto: 'Mesa de «Memoria virtual»',
      alias: [],
      datos: [],
      explica: [],
    });
    expect(de('laboratorio:lab03#paginas')).toMatchObject({ titulo: 'Tablas de páginas' });
  });

  it('un laboratorio de una sola mesa es esa mesa: no sale dos veces', () => {
    expect(de('laboratorio:lab05')).toBeDefined();
    expect(de('laboratorio:lab05#turnos')).toBeUndefined();
  });

  it('una mesa que la portada nombra y no existe no sale, ni sus escenas', () => {
    expect(de('laboratorio:lab03#segmentos')).toBeUndefined();
    expect(de('laboratorio:lab03#segmentos/sin-mesa')).toBeUndefined();
  });

  it('las escenas, con el nombre con que las cita un capítulo: mesa y escena', () => {
    expect(de('laboratorio:lab03#tlb/acierto')).toEqual({
      elemento: 'laboratorio:lab03#tlb/acierto',
      titulo: 'Un acierto en la TLB',
      contexto: 'Escena de «La TLB»',
      alias: [],
      datos: [],
      explica: [],
    });
    expect(de('laboratorio:lab05#turnos/dos-procesos')).toMatchObject({
      contexto: 'Escena de «Turnos»',
    });
    expect(de('instrumento:ins-reloj#dos-vueltas')).toMatchObject({
      titulo: 'Dos vueltas del reloj',
      contexto: 'Escena de «El algoritmo del reloj»',
    });
  });

  it('la escena libre no sale: la tienen todas las mesas y se llega a ella desde la suya', () => {
    expect(de('laboratorio:lab03#tlb/libre')).toBeUndefined();
  });

  it('sin escenas, sale todo lo demás igual', () => {
    const noEscenas = nombrados.filter(({ contexto }) => !contexto.startsWith('Escena de'));
    expect(noEscenas.length).toBe(nombrados.length - 3);
    expect(nombrarLibro(LIBRO)).toEqual(noEscenas);
  });

  it('los mitos, por su número', () => {
    expect(de('mito:8')).toMatchObject({ contexto: 'Mito 8', alias: ['Mito 8'] });
  });

  it('una obra, por sus autores y por los años de su edición y de su primera publicación', () => {
    expect(de('recurso:ostep')).toEqual({
      elemento: 'recurso:ostep',
      titulo: 'Operating Systems: Three Easy Pieces',
      contexto: 'Remzi Arpaci-Dusseau, Andrea Arpaci-Dusseau, 2018',
      alias: [],
      datos: ['Remzi Arpaci-Dusseau', 'Andrea Arpaci-Dusseau', '2018', '2008'],
      explica: [],
    });
    expect(de('recurso:denning-1970-virtual-memory')?.datos).toEqual(['Peter J. Denning', '1970']);
  });

  it('las copias y los documentos de origen no salen: no tienen página propia', () => {
    expect(de('recurso:copia-de-ostep')).toBeUndefined();
    expect(de('recurso:notas-del-autor')).toBeUndefined();
  });

  it('una colección sin ninguna obra publicada tampoco', () => {
    expect(de('carpeta:03_sistema_operativo_y_memoria_virtual')).toBeDefined();
    expect(de('carpeta:00_fuentes_origen')).toBeUndefined();
  });

  it('un hito, por su año', () => {
    expect(de('hito:ms-1968-denning-working-set')).toMatchObject({
      contexto: 'Historia, 1968',
      datos: ['1968'],
    });
  });

  it('los rayos X tienen página propia; lo demás que va dentro de un capítulo lo encuentra el texto completo', () => {
    expect(de('rayosx:rx-mov')).toMatchObject({ titulo: 'Una lectura de memoria', contexto: 'Rayos X' });
    expect(de('ejemplo:tlb/paginas')).toBeUndefined();
    expect(de('prediccion:tlb/viajes')).toBeUndefined();
  });

  it('también fórmulas, secuencias, disecciones, temas y rutas', () => {
    for (const elemento of [
      'ecuacion:ec-amat',
      'secuencia:sec-fallo',
      'diseccion:dis-pte',
      'lamina:lam-tlb',
      'hiperarista:he-memoria',
      'ruta:track-memoria',
    ] as const) {
      expect(de(elemento)).toBeDefined();
    }
  });
});

describe('en qué orden y sin repetir', () => {
  const alReves = nombrarLibro(
    armarLibro({
      volumenes: [volumen(3, [capitulo('pila', 'La pila', ['subproceso'])])],
      secciones: [['pila', []]],
      terminos: [
        termino('subproceso', 'subproceso', 'thread', ['sub proceso', 'Thread', '—', 'LWP', 'lwp']),
        termino('hilo', 'hilo', 'strand'),
        termino('marco', 'marco', 'frame'),
      ],
      conexiones: [{ desde: 'capitulo:pila', hacia: 'lamina:lam-pila', motivo: 'explica' }],
      laminas: [lamina('lam-pila', 'La pila por dentro', [])],
      laboratorios: [
        laboratorio('lab05', 'Planificación', ['turnos']),
        laboratorio('lab12', 'GPU', ['warps']),
        laboratorio('lab03', 'Memoria virtual', ['tlb']),
      ],
      mesas: [mesa('ins-reloj', 'El reloj'), mesa('ins-turnos', 'Turnos'), mesa('ins-cola', 'La cola')],
      mitos: [mito(12, 'Uno'), mito(9, 'Dos'), mito(21, 'Tres')],
      recursos: [
        obra('marr-1982', 'Vision', ['David Marr'], 1982),
        obra('zuse-1936', 'Verfahren', ['Konrad Zuse'], 1936),
        obra('adve-1996', 'Shared Memory', ['Sarita Adve'], 1996),
      ],
    }),
  );
  const elementosDe = (clase: string): readonly string[] =>
    alReves
      .map(({ elemento }) => elemento)
      .filter((elemento) => elemento.startsWith(`${clase}:`))
      .map((elemento) => elemento.slice(clase.length + 1));

  it('primero los términos que construye el plan, en su orden, y después los demás por el alfabeto', () => {
    expect(elementosDe('termino')).toEqual(['subproceso', 'hilo', 'marco']);
  });

  it('por orden alfabético del identificador, llegue como llegue, para que el índice no cambie solo', () => {
    expect(elementosDe('laboratorio')).toEqual(['lab03', 'lab05', 'lab12']);
    expect(elementosDe('instrumento')).toEqual(['ins-cola', 'ins-reloj', 'ins-turnos']);
    expect(elementosDe('recurso')).toEqual(['adve-1996', 'marr-1982', 'zuse-1936']);
  });

  it('los mitos, por su número y no por sus cifras', () => {
    expect(elementosDe('mito')).toEqual(['9', '12', '21']);
  });

  it('un término no repite sus nombres aunque cambien las mayúsculas, y los que son solo signos se quitan', () => {
    expect(alReves.find(({ elemento }) => elemento === 'termino:subproceso')?.alias).toEqual([
      'thread',
      'sub proceso',
      'LWP',
    ]);
  });

  it('un capítulo que explica una lámina no la cuenta entre sus términos', () => {
    expect(alReves.find(({ elemento }) => elemento === 'capitulo:pila')?.explica).toEqual([
      'termino:subproceso',
    ]);
  });
});

describe('las escenas del registro de laboratorios', () => {
  it('salen de cada mesa y de cada instrumento, en su orden y con su título', () => {
    const instrumento = registrar({
      ...mesaDeCuenta,
      ficha: { ...mesaDeCuenta.ficha, id: 'ins-cuenta' },
      motor: { ...motorDeCuenta, id: 'ins-cuenta' },
    });
    const registro = registrarModulos({
      portadas: {
        '/src/domain/laboratorios/lab01/laboratorio.ts': {
          ...laboratorio('lab01', 'Contar', ['cuenta']),
          resumen: 'Unos hilos suman uno a la misma cuenta.',
        },
      },
      mesas: { '/src/domain/laboratorios/lab01/cuenta/mesa.ts': registrar(mesaDeCuenta) },
      instrumentos: { '/src/domain/instrumentos/ins-cuenta/instrumento.ts': instrumento },
    });
    expect(registro.defectos).toEqual([]);
    const titulos = mesaDeCuenta.escenarios.map(({ id, titulo }) => ({ id, titulo }));
    expect(escenasDelRegistro(registro)).toEqual(
      new Map([
        ['lab01/cuenta', titulos],
        ['ins-cuenta', titulos],
      ]),
    );
  });
});

describe('coherencia con el resto del libro', () => {
  it('título y contexto son los del rotulador, que es quien nombra las cosas en todo el sitio', () => {
    const rotular = crearRotulador(LIBRO);
    for (const { elemento, titulo, contexto } of nombrados) {
      const rotulo = rotular(elemento);
      // Las mesas y las escenas no las nombra todavía: se nombran como las piezas, por lo que las contiene.
      if (rotulo !== null || !elemento.includes('#')) expect({ titulo, contexto }).toEqual(rotulo);
    }
  });

  it('cada cosa sale una sola vez', () => {
    const elementos = nombrados.map(({ elemento }) => elemento);
    expect(new Set(elementos).size).toBe(elementos.length);
  });

  it('lo que explica son términos que están en la lista', () => {
    const presentes = new Set(nombrados.map(({ elemento }) => elemento));
    for (const { explica } of nombrados) for (const uno of explica) expect(presentes.has(uno)).toBe(true);
  });
});
