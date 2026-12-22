import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { buscarEscena, buscarEscenaDeInstrumento } from '#aplicacion/laboratorio/registro.ts';
import type { Biblioteca } from '#aplicacion/libro/libro.ts';
import type { Recurso } from '#dominio/catalogo/recurso.ts';
import type { Hito } from '#dominio/hipergrafo/hipergrafo.ts';
import type { PlanDeCapitulo, PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';
import { abrirContenido, caminoEnElPlan, leerContenido, olvidarContenido } from './contenido.ts';
import type { Lectura } from './contenido.ts';

/** Un capítulo del plan con solo lo que importa en cada prueba; lo demás va vacío. */
function capituloDePrueba(id: string, extra: Partial<PlanDeCapitulo>): PlanDeCapitulo {
  return {
    titulo: '',
    pregunta: '',
    promesa: '',
    bloques: ['A'],
    temas: [{ id: 't', compromiso: '' }],
    prerrequisitos: [],
    dialogaCon: [],
    hitos: [],
    hiperaristas: [],
    seccionesOrigen: [],
    terminos: [],
    mitos: [],
    laboratorios: [],
    laminas: [],
    instrumentos: [],
    rayosx: [],
    fuentes: ['r-1', 'r-2'],
    lecturas: [],
    hilos: [],
    ...extra,
    id,
  };
}

const LIMPIO = fileURLToPath(new URL('../../../pruebas/contenido/limpio/', import.meta.url));

function recurso(id: string): Recurso {
  return {
    id,
    titulo: id,
    autores: ['Alguien'],
    anio: 2024,
    anioOriginal: 2024,
    tipo: 'especificacion',
    carpeta: '07_c_y_cpp_estandares_y_modelo_de_objetos',
    temas: [],
    nivel: 'consulta',
    idioma: 'en',
    url: 'https://example.org',
    archivo: null,
    copiaDe: null,
    acceso: 'borrador-de-norma',
    licencia: '',
    familiaDeLicencia: '',
    porQueEsencial: '',
    resumen: '',
    prerrequisitos: [],
    relacionados: [],
    hiperaristas: [],
    hitos: [],
    rutas: [],
  };
}

const algol: Hito = {
  id: 'ms-1960-algol',
  anio: 1960,
  aniosDeSusFuentes: { desde: 1960, hasta: 1960 },
  fechas: {},
  titulo: 'ALGOL 60',
  era: 'e',
  arco: 'a',
  carpetas: [],
  recursos: [],
  problemaPrevio: 'p',
  mecanismo: 'm',
  queResolvio: 'q',
  nuevoLimite: 'n',
};

const biblioteca: Biblioteca = {
  modo: 'instantanea',
  recursos: new Map([
    ['r-c23', recurso('r-c23')],
    ['r-cpp23', recurso('r-cpp23')],
  ]),
  hipergrafo: { hitos: [algol], aristas: [], hiperaristas: [], rutas: [], carpetas: [] },
};

describe('un libro sin defectos', () => {
  let lectura: Lectura;
  beforeAll(async () => {
    lectura = await leerContenido(biblioteca, { raiz: LIMPIO });
  });

  test('no tiene defectos', () => {
    expect(lectura.defectos).toEqual([]);
  });

  test('carga cada dato por su id', () => {
    const { contenido } = lectura;
    expect(contenido.plan.map((volumen) => volumen.capitulos.map((capitulo) => capitulo.id))).toEqual([
      ['memoria', 'ambito'],
      ['sin-escribir'],
    ]);
    expect([...contenido.terminos.keys()].sort()).toEqual(['memoria', 'pila']);
    expect([...contenido.mitos.keys()]).toEqual([6]);
    expect([...contenido.laminas.keys()]).toEqual(['lam-pila']);
    expect([...contenido.disecciones.keys()]).toEqual(['dis-static']);
    expect([...contenido.ecuaciones.keys()]).toEqual(['ec-amdahl']);
    expect([...contenido.secuencias.keys()]).toEqual(['sec-llamada']);
    expect([...contenido.laboratorios.keys()]).toEqual(['lab01']);
    expect([...contenido.mesas.keys()].sort()).toEqual(['ins-texto', 'lab01/cache']);
    expect(contenido.ecuaciones.get('ec-amdahl')?.calcular({ p: 0.5 })).toBe(2);
  });

  test('da los apartados de los capítulos escritos, y solo de esos', () => {
    expect([...lectura.contenido.secciones]).toEqual([
      [
        'ambito',
        [
          { id: 'ambito#el-nombre-y-lo-nombrado', titulo: 'El nombre y lo nombrado', nivel: 2 },
          { id: 'ambito#medirlo', titulo: 'Medirlo', nivel: 3 },
        ],
      ],
      ['memoria', [{ id: 'memoria#bytes-con-dirección', titulo: 'Bytes con dirección', nivel: 2 }]],
    ]);
  });

  test('da el título de todo lo que va incrustado en un capítulo', () => {
    expect(Object.fromEntries(lectura.contenido.incrustados)).toEqual({
      'prediccion:ambito/que-imprime': '¿Qué imprime el programa?',
      'ejercicio:ambito/sombra': 'Busca la sombra',
      'ejemplo:ambito/colgante': 'Un puntero que sobrevive a su objeto',
      'ejemplo:ambito/tiempos': 'Cuánto cuesta una llamada',
      'medicion:ambito/tiempos': 'Cuánto cuesta una llamada',
      'rayosx:rx-nombre': 'Dónde desaparece un nombre',
    });
  });

  test('cada término sabe dónde aparece y por qué', () => {
    const { conexiones } = lectura.contenido;
    expect(
      conexiones
        .llegan('termino:pila')
        .map(({ desde, motivo }) => `${desde} ${motivo}`)
        .sort(),
    ).toEqual([
      'capitulo:ambito explica',
      'mito:6 menciona',
      'pieza:lam-pila#pila muestra',
      'seccion:ambito#el-nombre-y-lo-nombrado explica',
      'secuencia:sec-llamada menciona',
    ]);
    expect(
      conexiones
        .llegan('termino:memoria')
        .map(({ desde, motivo }) => `${desde} ${motivo}`)
        .sort(),
    ).toEqual([
      'capitulo:ambito menciona',
      'capitulo:memoria explica',
      'termino:pila menciona',
      'termino:pila requiere',
    ]);
  });

  test('una pieza sabe qué apartados la muestran y qué capítulo la explica', () => {
    const { conexiones } = lectura.contenido;
    expect(
      conexiones
        .llegan('pieza:lam-pila#marco')
        .map(({ desde, motivo }) => `${desde} ${motivo}`)
        .sort(),
    ).toEqual(['lamina:lam-pila contiene', 'seccion:memoria#bytes-con-dirección muestra']);
    expect(conexiones.llegan('pieza:lam-pila#pila').map(({ desde }) => desde)).toContain('capitulo:ambito');
  });

  test('los enlaces entre capítulos llegan al apartado exacto', () => {
    const { conexiones } = lectura.contenido;
    expect(
      conexiones
        .llegan('seccion:memoria#bytes-con-dirección')
        .map(({ desde, motivo }) => `${desde} ${motivo}`),
    ).toContain('seccion:ambito#medirlo menciona');
  });

  test('lo que pide un capítulo sin escribir y aún no existe queda aparte, con su sitio en el plan', () => {
    expect(lectura.rotas).toEqual([
      {
        conexion: { desde: 'capitulo:sin-escribir', hacia: 'termino:hilo', motivo: 'explica' },
        archivo: 'contenido/plan/volumen-2.ts',
        linea: 15,
      },
    ]);
  });

  test('los laboratorios pasan por el registro de la aplicación, con sus escenas a mano', () => {
    const { registro } = lectura;
    expect(registro.defectos).toEqual([]);
    const lab01 = registro.laboratorios.get('lab01');
    expect(lab01 === undefined ? null : buscarEscena(lab01, 'conflicto')).toEqual({
      mesa: 'lab01/cache',
      escena: 'conflicto',
    });
    const texto = registro.instrumentos.get('ins-texto');
    expect(texto === undefined ? null : buscarEscenaDeInstrumento(texto)).toEqual({ escena: 'solar' });
  });
});

describe('abrirContenido', () => {
  test('lee una vez y vuelve a leer después de olvidar', async () => {
    const primero = await abrirContenido(biblioteca, { raiz: LIMPIO });
    expect(await abrirContenido(biblioteca, { raiz: LIMPIO })).toBe(primero);
    olvidarContenido();
    const segundo = await abrirContenido(biblioteca, { raiz: LIMPIO });
    expect(segundo).not.toBe(primero);
    expect([...segundo.terminos.keys()].sort()).toEqual(['memoria', 'pila']);
  });

  test('con otra biblioteca vuelve a leer', async () => {
    const primero = await abrirContenido(biblioteca, { raiz: LIMPIO });
    expect(await abrirContenido({ ...biblioteca }, { raiz: LIMPIO })).not.toBe(primero);
  });
});

describe('caminoEnElPlan', () => {
  const volumen: PlanDeVolumen = {
    numero: 1,
    nombre: 'n',
    titulo: 't',
    resumen: 'r',
    carpetas: [],
    capitulos: [
      capituloDePrueba('a', { terminos: ['x'], mitos: [6] }),
      capituloDePrueba('b', { terminos: ['y', 'z'] }),
    ],
  };
  const camino = (desde: string, hacia: string): readonly PropertyKey[] =>
    caminoEnElPlan(volumen, { desde: `capitulo:${desde}`, hacia: `termino:${hacia}`, motivo: 'explica' });

  test('lleva a la lista del capítulo que nombra el destino', () => {
    expect(camino('b', 'z')).toEqual(['capitulos', 1, 'terminos', 1]);
    expect(camino('a', 'x')).toEqual(['capitulos', 0, 'terminos', 0]);
  });

  test('los mitos se nombran por número', () => {
    expect(caminoEnElPlan(volumen, { desde: 'capitulo:a', hacia: 'mito:6', motivo: 'refuta' })).toEqual([
      'capitulos',
      0,
      'mitos',
      0,
    ]);
  });

  test('si el capítulo no lo nombra, lleva al capítulo; si no hay capítulo, a ninguna parte', () => {
    expect(camino('a', 'nada')).toEqual(['capitulos', 0]);
    expect(camino('c', 'x')).toEqual([]);
  });
});

describe('un libro con defectos', () => {
  let raiz: string;
  let lectura: Lectura;
  const escribir = async (ruta: string, texto: string): Promise<void> => {
    await mkdir(join(raiz, ruta, '..'), { recursive: true });
    await writeFile(join(raiz, ruta), texto);
  };

  beforeAll(async () => {
    raiz = await mkdtemp(join(tmpdir(), 'estratos-contenido-'));
    await cp(LIMPIO, raiz, { recursive: true });
    await escribir('contenido/ontologia/registro.ts', "export default { id: 'registro' };\n");
    await escribir('contenido/ontologia/montón.ts', 'export const montón = 1;\n');
    await escribir('contenido/ontologia/roto.ts', 'export default {\n');
    const amdahl = await readFile(join(LIMPIO, 'contenido/ecuaciones/ec-amdahl.ts'), 'utf8');
    await escribir('contenido/ecuaciones/ec-otra.ts', amdahl.replace("id: 'ec-amdahl'", "id: 'ec-distinta'"));
    await escribir('contenido/mitos/7.ts', 'export default {};\n');
    await escribir('contenido/plan/volumenes.ts', 'export default {};\n');
    await escribir('contenido/laminas/lam-vacia/notas.md', 'nada\n');
    await escribir('src/domain/laboratorios/lab02/motor.ts', 'export const x = 1;\n');
    await escribir('ejemplos/ambito/otro/manifiesto.json', '{ "id": "ambito/distinto", "titulo": "Otro" }');
    await escribir('ejemplos/ambito/mal/manifiesto.json', '{ "id": ');
    await escribir('rayosx/rx-sin-titulo/manifiesto.json', '{ "id": "rx-sin-titulo" }');
    await escribir('contenido/v2/ambito.mdx', '## Repetido\n');
    await escribir(
      'contenido/v1/nuevo.mdx',
      [
        'Texto.',
        '',
        '## Uno',
        '',
        '<Defina id="x" />',
        '',
        '<T id="no-existe">nada</T>',
        '',
        '<Lamina id="lam-vacia" />',
        '',
        '<Laboratorio id="lab02" />',
      ].join('\n'),
    );
    await escribir(
      'contenido/plan/volumen-2.ts',
      [
        'export default {',
        "  numero: 2, nombre: 'n', titulo: 't', resumen: 'r', carpetas: [],",
        '  capitulos: [',
        '    {',
        "      id: 'viejo',",
        "      slug: 'v4-c01',",
        '    },',
        '  ],',
        '};',
      ].join('\n'),
    );
    await escribir(
      'contenido/plan/volumen-3.ts',
      (await readFile(join(LIMPIO, 'contenido/plan/volumen-2.ts'), 'utf8')).replace(
        'export default {',
        '// El número no es el del archivo.\nexport default {',
      ),
    );
    const mesa = (id: string, fuentes = "[{ recurso: 'r-c23', lugar: 'p. 1' }]"): string =>
      [
        'export default {',
        '  ficha: {',
        `    id: '${id}', titulo: 't', resumen: 'r', representa: ['x'], omite: ['y'],`,
        `    fuentes: ${fuentes},`,
        '  },',
        "  usar: () => { throw new Error('falla'); },",
        '};',
      ].join('\n');
    const portada = (id: string, mesas: string): string =>
      `export default { id: '${id}', titulo: 'Una caché', resumen: 'Una caché pequeña.', mesas: ${mesas} };\n`;
    await escribir('src/domain/laboratorios/lab03/laboratorio.ts', portada('lab03', "['cache', 'falta']"));
    await escribir('src/domain/laboratorios/lab03/cache/mesa.ts', mesa('lab03/cache'));
    await escribir('src/domain/laboratorios/lab03/sobra/mesa.ts', mesa('lab03/sobra'));
    await escribir('src/domain/laboratorios/lab04/cache/mesa.ts', mesa('lab04/cache', '[]'));
    await escribir('src/domain/laboratorios/lab05/cache/mesa.ts', mesa('lab05/cache'));
    await escribir('src/domain/laboratorios/.oculto/laboratorio.ts', 'export default 1;\n');
    await escribir('src/domain/instrumentos/ins-otro/instrumento.ts', mesa('ins-distinto'));
    await escribir('rayosx/rx-otro/manifiesto.json', '{ "id": "rx-distinto", "titulo": "Otro" }');
    await escribir(
      'contenido/plan/volumen-4.ts',
      (await readFile(join(LIMPIO, 'contenido/plan/volumen-2.ts'), 'utf8'))
        .replace('export default {', 'export const volumen4 = {')
        .replace('numero: 2,', 'numero: 4,')
        .replaceAll("'sin-escribir'", "'rescatado'"),
    );
    await escribir(
      'contenido/ontologia/marco.ts',
      [
        'export default {',
        "  id: 'marco',",
        "  nombre: 'marco',",
        "  ingles: 'frame',",
        '  variantes: [],',
        "  necesidad: 'n',",
        "  definicion: 'Lo que ocupa una llamada en la [[pilas]].',",
        "  frontera: 'f',",
        '  falsosAmigos: [],',
        '  lenguajes: null,',
        '  vecinos: [],',
        "  citas: [{ recurso: 'r-c23', lugar: 'p. 1' }],",
        '};',
      ].join('\n'),
    );
    // Lo que no es contenido y no debe dar avisos.
    await escribir('contenido/ontologia/_ayuda.ts', 'export default 1;\n');
    await escribir('contenido/ontologia/pila.prueba.ts', 'export default 1;\n');
    await escribir('contenido/ontologia/.oculto.ts', 'export default 1;\n');
    await escribir('contenido/ontologia/notas.md', 'nada\n');
    await escribir('contenido/laminas/_borrador/notas.md', 'nada\n');
    await escribir('contenido/v9/fuera.mdx', '<Nada />\n');
    await escribir('contenido/v1/Mayus.mdx', 'Texto.\n');
    await escribir('contenido/v1/sub/dentro.mdx', 'Texto.\n');
    await escribir('contenido/suelto.mdx', 'Texto.\n');
    await escribir('contenido/laminas/lam-pila/notas.mdx', 'Texto.\n');
    await escribir('contenido/v1/_borrador/Mal_Nombre.mdx', 'Texto.\n');
    await escribir('contenido/_notas/otra.mdx', 'Texto.\n');
    await escribir('contenido/v1/notas.md', '<Nada />\n');
    await escribir('ejemplos/_plantilla/uno/manifiesto.json', '{');
    await escribir('src/domain/laboratorios/nucleo/registro.ts', 'export default 1;\n');
    lectura = await leerContenido(biblioteca, { raiz });
  });

  afterAll(async () => {
    await rm(raiz, { recursive: true, force: true });
  });

  const defectos = (): readonly string[] =>
    lectura.defectos.map(
      ({ archivo, linea, que }) => `${archivo}:${linea === null ? '-' : String(linea)} ${que}`,
    );

  test('el id que no coincide con el nombre del archivo', () => {
    expect(defectos()).toContain(
      'contenido/ecuaciones/ec-otra.ts:4 El id «ec-distinta» no es el que dice el nombre de su archivo, «ec-otra»',
    );
  });

  test('un archivo sin export default, uno que no se puede cargar y uno al que le faltan campos', () => {
    expect(defectos()).toContain('contenido/ontologia/montón.ts:- No exporta nada por defecto');
    expect(
      defectos().some((uno) => uno.startsWith('contenido/ontologia/roto.ts:- No se puede cargar: ')),
    ).toBe(true);
    expect(defectos()).toContain('contenido/ontologia/registro.ts:1 Falta «nombre»');
  });

  test('archivos con un nombre que no sigue la convención', () => {
    expect(defectos()).toContain(
      'contenido/mitos/7.ts:- El archivo de un mito se llama por su número, con dos cifras',
    );
    expect(defectos()).toContain(
      'contenido/plan/volumenes.ts:- El plan solo admite archivos volumen-1.ts a volumen-8.ts',
    );
  });

  test('una carpeta a medias no da avisos; lo que la usa, sí, en su línea', () => {
    expect(defectos().filter((uno) => /lam-vacia|lab02/u.test(uno))).toEqual([]);
    expect(lectura.rotas).toContainEqual({
      conexion: { desde: 'seccion:nuevo#uno', hacia: 'lamina:lam-vacia', motivo: 'muestra' },
      archivo: 'contenido/v1/nuevo.mdx',
      linea: 9,
    });
    expect(lectura.rotas).toContainEqual({
      conexion: { desde: 'seccion:nuevo#uno', hacia: 'laboratorio:lab02', motivo: 'ejecuta' },
      archivo: 'contenido/v1/nuevo.mdx',
      linea: 11,
    });
  });

  test('un plan sin export default se dice, y sus capítulos cuentan para no culpar a otros', () => {
    expect(lectura.defectos).toContainEqual({
      archivo: 'contenido/plan/volumen-4.ts',
      linea: null,
      que: 'No exporta nada por defecto',
      arreglo: 'Acaba el archivo con «export default volumen4;»',
    });
    const cuarto = lectura.contenido.plan.find(({ numero }) => numero === 4);
    expect(cuarto?.capitulos.map(({ id }) => id)).toEqual(['rescatado']);
    expect(lectura.planes.get(4)?.exportacion).toBe('volumen4');
    expect(lectura.rotas.filter(({ archivo }) => archivo === 'contenido/plan/volumen-4.ts')).toEqual([
      {
        conexion: { desde: 'capitulo:rescatado', hacia: 'termino:hilo', motivo: 'explica' },
        archivo: 'contenido/plan/volumen-4.ts',
        linea: 15,
      },
    ]);
  });

  test('un plan cuyo número no es el de su archivo', () => {
    expect(defectos()).toContain(
      'contenido/plan/volumen-3.ts:28 El archivo es del volumen 3 y su plan dice 2',
    );
  });

  test('lo que no encaja en un laboratorio lo dice el registro, en su carpeta', () => {
    expect(
      defectos()
        .filter((uno) => uno.startsWith('src/domain/'))
        .sort(),
    ).toEqual([
      'src/domain/instrumentos/ins-otro/instrumento.ts:- El instrumento de la carpeta «ins-otro» dice ser «ins-distinto»',
      'src/domain/laboratorios/lab03/:- La mesa «lab03/sobra» no está en la lista de mesas de «lab03/laboratorio.ts»',
      'src/domain/laboratorios/lab03/:- La portada de «lab03» nombra la mesa «falta», pero no existe «lab03/falta/mesa.ts»',
      'src/domain/laboratorios/lab04/cache/mesa.ts:4 La lista «ficha.fuentes» necesita al menos 1 elemento',
      'src/domain/laboratorios/lab05/:- Hay mesas en «lab05», pero falta su portada, «lab05/laboratorio.ts»',
    ]);
    expect(lectura.contenido.laboratorios.has('lab03')).toBe(true);
    expect([...lectura.contenido.mesas.keys()]).toContain('lab03/cache');
  });

  test('una conexión rota dentro de un archivo de datos, con su línea', () => {
    expect(lectura.rotas).toContainEqual({
      conexion: { desde: 'termino:marco', hacia: 'termino:pilas', motivo: 'menciona' },
      archivo: 'contenido/ontologia/marco.ts',
      linea: 7,
    });
  });

  test('un campo antiguo en el plan, señalado en la línea de su capítulo', () => {
    expect(defectos()).toContain('contenido/plan/volumen-2.ts:6 El campo «capitulos[0].slug» ya no existe');
  });

  test('manifiestos de ejemplos y de rayos X que no se sostienen', () => {
    expect(defectos()).toContain(
      'ejemplos/ambito/otro/manifiesto.json:- El manifiesto dice ser «ambito/distinto» y está en la carpeta de «ambito/otro»',
    );
    expect(
      defectos().some((uno) => uno.startsWith('ejemplos/ambito/mal/manifiesto.json:- No es JSON válido')),
    ).toBe(true);
    expect(defectos()).toContain('rayosx/rx-sin-titulo/manifiesto.json:- Al manifiesto le falta titulo');
    expect(defectos()).toContain(
      'rayosx/rx-otro/manifiesto.json:- El manifiesto dice ser «rx-distinto» y está en la carpeta «rx-otro»',
    );
  });

  test('dos capítulos con el mismo nombre y un componente que no existe, con su línea', () => {
    expect(defectos()).toContain(
      'contenido/v2/ambito.mdx:- Ya hay un capítulo «ambito» en contenido/v1/ambito.mdx',
    );
    expect(defectos()).toContain('contenido/v1/nuevo.mdx:5 <Defina> no es un componente del libro');
  });

  test('la conexión a un término que no existe, con su línea', () => {
    expect(lectura.rotas).toContainEqual({
      conexion: { desde: 'seccion:nuevo#uno', hacia: 'termino:no-existe', motivo: 'menciona' },
      archivo: 'contenido/v1/nuevo.mdx',
      linea: 7,
    });
  });

  test('las ayudas, las pruebas y lo que empieza por «_» no se leen', () => {
    const ignorados = /_ayuda|prueba|oculto|ontologia\/notas|_borrador|_notas|_plantilla|nucleo|v1\/notas/u;
    expect(defectos().filter((uno) => ignorados.test(uno))).toEqual([]);
  });

  test('un .mdx que la construcción no admite como capítulo', () => {
    expect(defectos().filter((uno) => uno.includes('no es un capítulo'))).toEqual(
      [
        'contenido/laminas/lam-pila/notas.mdx',
        'contenido/suelto.mdx',
        'contenido/v1/Mayus.mdx',
        'contenido/v1/sub/dentro.mdx',
        'contenido/v9/fuera.mdx',
      ].map((archivo) => `${archivo}:- Este .mdx no es un capítulo, y con él la construcción se detiene`),
    );
    expect(lectura.defectos.find(({ archivo }) => archivo === 'contenido/suelto.mdx')?.arreglo).toBe(
      'Su sitio es contenido/v1…v8/<nombre>.mdx, con el nombre en minúsculas, cifras y guiones. Si es una nota, empieza su nombre por «_»',
    );
  });

  test('lo que no se sostiene no entra, y lo demás sí', () => {
    expect([...lectura.contenido.terminos.keys()].sort()).toEqual(['marco', 'memoria', 'pila']);
    expect([...lectura.contenido.ecuaciones.keys()]).toEqual(['ec-amdahl']);
    expect(lectura.contenido.incrustados.has('ejemplo:ambito/otro')).toBe(false);
  });
});
