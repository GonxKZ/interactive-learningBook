/** Lo que detendría la página de un capítulo lo dice antes la orden, con su línea. */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { buscarEscena, buscarEscenaDeInstrumento } from '#aplicacion/laboratorio/registro.ts';
import { EvidenciaPendiente } from '#aplicacion/libro/evidencia-pendiente.ts';
import type { EjemploComprobado, Evidencia } from '#aplicacion/libro/libro.ts';
import type { Medicion, RayosX } from '#dominio/evidencia/evidencia.ts';
import { DIBUJANTES, revisarPaginas } from '#herramientas/contenido/pagina.ts';
import { leerContenido } from '#infra/contenido/contenido.ts';
import { leerCapitulo } from '#infra/contenido/lector.ts';
import { revisarContenido } from '#infra/contenido/revision.ts';
import { bibliotecaDePrueba } from './biblioteca.ts';

const LIMPIO = fileURLToPath(new URL('./limpio/', import.meta.url));
const FUENTE = `int main(void) {
  // region: cuenta
  int n = 7;
  return n;
  // endregion
}
`;
const paso = (id: string, salida: string) =>
  ({ id, orden: id, codigoDeSalida: 0, senal: null, salida, errores: '' }) as const;
const COLGANTE: EjemploComprobado = {
  manifiesto: {
    id: 'ambito/colgante',
    titulo: 'Un puntero colgante',
    archivos: ['colgante.c', 'otro.c'],
    pasos: [
      { id: 'compilar', titulo: 'Compilar', orden: 'cc', espera: { clase: 'exito' } },
      { id: 'detectar', titulo: 'Detectar', orden: './a.out', espera: { clase: 'exito' } },
    ],
    determinista: true,
  },
  resultado: {
    id: 'ambito/colgante',
    huella: '0'.repeat(64),
    ejecutado: '2026-01-01T00:00:00Z',
    herramientas: {},
    pasos: [paso('compilar', ''), paso('detectar', 'n vale 7\nfin\n')],
  },
  fuentes: new Map([
    ['colgante.c', FUENTE],
    ['otro.c', FUENTE],
  ]),
};
const no = (id: string) => Promise.reject(new Error(`El ejemplo «${id}» no se puede mostrar`));
const TIEMPOS: Medicion = {
  id: 'ambito/tiempos',
  huella: '0'.repeat(64),
  pregunta: '¿Cuánto tarda?',
  magnitud: 'Tiempo',
  unidad: 'ms',
  variable: 'Datos',
  entorno: {
    procesador: 'uno',
    sistema: 'Linux',
    compilador: 'gcc',
    opciones: '-O2',
    aislamiento: 'ninguno',
    cargaInicial: 1,
    fecha: '2026-01-01',
  },
  series: [{ nombre: 'una', puntos: [{ x: 1, repeticiones: [1] }] }],
  amenazas: ['Una sola medida.'],
};
const DEL_CODIGO = { linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 7 };
const NOMBRE: RayosX = {
  id: 'rx-nombre',
  huella: '0'.repeat(64),
  generado: '2026-01-01T00:00:00Z',
  herramientas: {},
  capas: (['fuente', 'ensamblador'] as const).map((profundidad) => ({
    id: profundidad,
    profundidad,
    variante: 'n.c',
    gramatica: 'texto',
    procedencia: { clase: 'generada', orden: 'gcc -S n.c' },
    lineas: [{ texto: 'int n;', origenes: [DEL_CODIGO] }],
  })),
};
const evidencia: Evidencia = {
  ejemplo: (id) => (id === 'ambito/colgante' ? Promise.resolve(COLGANTE) : no(id)),
  ejecucion: no,
  rayosX: (id) => (id === 'rx-nombre' ? Promise.resolve(NOMBRE) : no(id)),
  medicion: (id) => {
    if (id === 'ambito/tiempos') return Promise.resolve(TIEMPOS);
    return id === 'ambito/sin-medir'
      ? Promise.reject(new EvidenciaPendiente('La medición de «ambito/sin-medir» está pendiente'))
      : no(id);
  },
};

const biblioteca = bibliotecaDePrueba();
const lectura = await leerContenido(biblioteca, { raiz: LIMPIO });

/** Lo que dice de «ambito» si su texto fuera este. Con `yaDicho`, solo lo que no dice la lectura. */
async function revisar(texto: string, conLaLectura = false): Promise<readonly string[]> {
  const capitulos = lectura.capitulos.map((uno) =>
    uno.id === 'ambito' ? { ...uno, ...leerCapitulo('ambito', texto), fuente: texto } : uno,
  );
  const suya = { ...lectura, capitulos };
  const hallazgos = await revisarPaginas({
    lectura: suya,
    biblioteca,
    evidencia,
    elegidos: new Set(['ambito']),
    yaDicho: conLaLectura ? revisarContenido(suya, biblioteca).hallazgos : [],
  });
  return hallazgos.map(({ linea, que }) => `${String(linea)}: ${que}`);
}

test('un libro que se construye no tiene nada que decir', async () => {
  const hallazgos = await revisarPaginas({ lectura, biblioteca, evidencia, elegidos: null, yaDicho: [] });
  expect(hallazgos).toEqual([]);
});

test('lo que falta por generar no detiene la página, pero queda por hacer', async () => {
  const texto = 'Uno.\n\n<Medicion id="ambito/sin-medir" />\n\n<Medicion id="ambito/nada" />';
  const capitulos = lectura.capitulos.map((uno) =>
    uno.id === 'ambito' ? { ...uno, ...leerCapitulo('ambito', texto), fuente: texto } : uno,
  );
  const hallazgos = await revisarPaginas({
    lectura: { ...lectura, capitulos },
    biblioteca,
    evidencia,
    elegidos: new Set(['ambito']),
    yaDicho: [],
  });
  expect(hallazgos.map(({ clase, linea, que }) => [clase, linea, que])).toEqual([
    ['por-hacer', 3, '<Medicion>: La medición de «ambito/sin-medir» está pendiente'],
    ['error', 5, '<Medicion>: El ejemplo «ambito/nada» no se puede mostrar'],
  ]);
});

test('una ejecución que no se puede enseñar, con su línea', async () => {
  expect(await revisar('Uno.\n\n<Ejecucion id="ambito/nada" />')).toEqual([
    '3: <Ejecucion>: El ejemplo «ambito/nada» no se puede mostrar',
  ]);
});

describe('una predicción', () => {
  const predice = (opciones: string, atributos = 'ejemplo="ambito/colgante" paso="detectar"') =>
    `Uno.\n\n<Predice id="p" pregunta="¿Qué?" ${atributos}>\n${opciones}\n  <Respuesta>Siete.</Respuesta>\n</Predice>`;

  test('la opción que acierta está en lo que escribió el programa', async () => {
    const opciones = '  <Opcion salida="n vale 7">Siete</Opcion>\n  <Opcion salida="n vale 0">Cero</Opcion>';
    expect(await revisar(predice(opciones))).toEqual([]);
  });

  test('si no acierta ninguna, dice qué esperaban y qué escribió', async () => {
    const opciones = '  <Opcion salida="n vale 8">Ocho</Opcion>\n  <Opcion salida="n vale 0">Cero</Opcion>';
    expect(await revisar(predice(opciones))).toEqual([
      '3: <Predice id="p">: ninguna opción acierta. Esperan «n vale 8», «n vale 0», y el paso «detectar» de «ambito/colgante» escribió «n vale 7 ⏎ fin»',
    ]);
  });

  test.each([
    ['un paso que no existe', 'ejemplo="ambito/colgante" paso="ver"', 'no tiene ningún paso «ver»'],
    ['un ejemplo sin resultados', 'ejemplo="ambito/nada" paso="ver"', 'no hay resultados guardados'],
  ])('%s', async (_, atributos, aviso) => {
    const opciones = '  <Opcion salida="a">Una</Opcion>\n  <Opcion>Otra</Opcion>';
    expect((await revisar(predice(opciones, atributos))).join('\n')).toContain(aviso);
  });

  test('una opción con un enlace, texto fuera de su sitio y una sola respuesta', async () => {
    const opciones =
      '  <Opcion correcta>La <T id="pila">pila</T></Opcion>\n\n  Suelto.\n\n  <Opcion>Otra</Opcion>\n  <Respuesta>Otra más.</Respuesta>';
    expect(await revisar(predice(opciones, ''))).toEqual([
      '3: <Predice id="p">: tiene 2 <Respuesta>',
      '3: <Predice id="p">: la opción «La pila» lleva un enlace o un botón',
      '3: <Predice id="p">: hay texto fuera de las opciones y de la respuesta: «Suelto.»',
    ]);
  });
});

describe('un listado', () => {
  const codigo = (atributos: string, dentro = '') =>
    `<Codigo ejemplo="ambito/colgante" archivo="colgante.c" ${atributos}>${dentro}</Codigo>`;

  test.each([
    ['la región', 'region="cuenta" resalta="2"', ''],
    ['con llamadas explicadas', 'llamadas={["int n", 4]}', '\n\n1. Una.\n2. Otra.\n\n'],
  ])('bien: %s', async (_, atributos, dentro) => {
    expect(await revisar(codigo(atributos, dentro))).toEqual([]);
  });

  test.each([
    ['una región que no existe', 'region="resta"', '', 'resta'],
    ['una línea fuera del trozo', 'region="cuenta" resalta="9"', '', 'solo tiene 2'],
    ['un texto que no está', 'llamadas={["float"]}', '\n\n1. Una.\n\n', '«float» no aparece'],
    ['una llamada sin explicar', 'llamadas={["int n", 4]}', '\n\n1. Una.\n\n', 'tiene 2 llamadas'],
    ['un archivo que no es suyo', 'compara="suma.c"', '', 'no tiene «suma.c»'],
  ])('mal: %s', async (_, atributos, dentro, aviso) => {
    const dicho = await revisar(codigo(atributos, dentro));
    expect(dicho).toHaveLength(1);
    expect(dicho[0]).toMatch(/^1: <Codigo>: /u);
    expect(dicho[0]).toContain(aviso);
  });
});

test('una salida pide un paso que existe', async () => {
  expect(await revisar('<Salida ejemplo="ambito/colgante" />')).toEqual([]);
  expect(await revisar('Uno.\n\n<Salida ejemplo="ambito/colgante" paso="ver" />')).toEqual([
    '3: <Salida>: ambito/colgante no tiene el paso «ver». Sus pasos son: compilar, detectar',
  ]);
});

describe('un valor y sus bits', () => {
  test.each([
    ['un número', 'valor={-2} tipo="int8" editable'],
    ['un texto', 'valor="hola" tipo="utf8"'],
    ['unos bytes sueltos', 'bytes="c0 ae" tipo="utf8" orden="big"'],
  ])('bien: %s', async (_, atributos) => {
    expect(await revisar(`<Bytes ${atributos} />`)).toEqual([]);
  });

  test.each([
    ['un tipo que no hay', 'valor={1} tipo="int9"', 'tipo="int9"', 'no hay ningún tipo «int9»'],
    ['un orden que no hay', 'valor={1} tipo="int8" orden="medio"', 'orden="medio"', 'no es un orden'],
    ['un número que no cabe', 'valor={300} tipo="uint8"', 'valor="300"', 'va de 0 a 255'],
    ['un número ya redondeado', 'valor={9007199254740993} tipo="int64"', 'valor="90071', 'ha redondeado'],
    ['nada que guardar', 'tipo="int8"', 'valor=""', 'falta el valor'],
    ['bytes de un número', 'bytes="ff" tipo="int8"', 'bytes="ff"', 'y el tipo int8 no lo es'],
    ['bytes y valor', 'valor="a" bytes="61" tipo="utf8"', 'bytes="61"', 'sobra uno de los dos'],
    ['bytes mal escritos', 'bytes="zz" tipo="utf8"', 'bytes="zz"', 'hexadecimal'],
  ])('mal: %s', async (_, atributos, donde, aviso) => {
    const dicho = await revisar(`Uno.\n\n<Bytes ${atributos} />`);
    expect(dicho).toHaveLength(1);
    expect(dicho[0]).toContain(`3: <Bytes ${donde}`);
    expect(dicho[0]).toContain(aviso);
  });
});

test('una pista pegada al enunciado, y un ejercicio sin solución', async () => {
  const ejercicio = (dentro: string) =>
    `<Ejercicio id="e" titulo="Uno" tipo="lapiz">\n${dentro}\n</Ejercicio>`;
  expect(
    await revisar(ejercicio('  Cuenta.\n  <Pista>Con los dedos.</Pista>\n\n  <Solucion>Tres.</Solucion>')),
  ).toEqual([expect.stringContaining('se ha quedado dentro del párrafo')]);
  expect(await revisar(ejercicio('  Cuenta.\n\n  <Pista>Con los dedos.</Pista>'))).toEqual([
    '1: <Ejercicio id="e">: no tiene <Solucion>',
  ]);
});

test('una comparativa con su tabla, y otra sin ella', async () => {
  const comparativa = (dentro: string) => `<Comparativa titulo="Dos">\n\n${dentro}\n\n</Comparativa>`;
  expect(await revisar(comparativa('| A | B |\n|---|---|\n| 1 | 2 |'))).toEqual([]);
  expect(await revisar(comparativa('Nada.'))).toEqual([
    '1: <Comparativa titulo="Dos">: no tiene ninguna tabla',
  ]);
  const conExplicacion = comparativa('| A | B |\n|---|---|\n| 1 | 2 |').replace(
    'titulo',
    'id="tab-nada" titulo',
  );
  expect(await revisar(conExplicacion)).toEqual([
    '1: <Comparativa id="tab-nada">: no hay ninguna tabla «tab-nada» en contenido/tablas/',
  ]);
});

test('una fórmula que no existe', async () => {
  expect(await revisar('Uno.\n\n<Ecuacion id="ec-nada" />')).toEqual([
    '3: <Ecuacion id="ec-nada">: no hay ninguna fórmula «ec-nada»',
  ]);
});

test('unos dólares que no son una fórmula y una fórmula mal escrita', async () => {
  expect(await revisar('Mide $x^2$ metros.')).toEqual([]);
  expect((await revisar('Uno.\n\nLas variables $HOME y $PATH.')).join('\n')).toMatch(
    /^3: .*no es una fórmula clara/u,
  );
  expect((await revisar('Mide $\\frac{1}{2$ metros.')).join('\n')).toMatch(/^1: .*no se puede dibujar/u);
});

test('un mito que no está, y uno que sí, dos veces', async () => {
  expect(await revisar('Uno.\n\n<Mito n={6} />')).toEqual([]);
  expect(await revisar('Uno.\n\n<Mito n={6} />\n\n<Mito n={6} />')).toEqual([
    '5: <Mito n="6">: ya está en esta página',
  ]);
  expect(await revisar('Uno.\n\n<Mito n={9} />')).toEqual(['3: <Mito n="9">: no hay ningún mito 9']);
});

test('una cronología con un hito que no está', async () => {
  const [avisos = '', ...otros] = await revisar("Uno.\n\n<Cronologia hitos={['ms-nada']} />");
  expect(avisos).toBe('3: <Cronologia hitos="ms-nada">: no hay ningún hito «ms-nada»');
  expect(otros).toEqual([]);
});

test('un tema reclamado lejos de su titular', async () => {
  expect(await revisar('## Uno\n\nTexto.\n\n<Desarrolla tema="ocultacion" />')).toEqual([
    'null: <Desarrolla tema="ocultacion">: no va justo debajo de un titular',
  ]);
});

test('lo que ya dice la lectura no se repite, y lo mismo se dice una sola vez', async () => {
  const texto = 'La <T id="pla">pila</T>.\n\nOtra <T id="pla">pila</T>.';
  expect(await revisar(texto)).toEqual(['1: <T id="pla">: no hay ningún término «pla»']);
  expect(await revisar(texto, true)).toEqual([]);
});

/**
 * <Laboratorio> e <Instrumento> paran la página si el registro no encaja o si no encuentran la escena que se cita. Lo
 * primero lo dice la lectura en `defectos`. Lo segundo, aquí, con las mismas palabras que diría la página.
 */
describe('una escena', () => {
  const lab01 = lectura.registro.laboratorios.get('lab01');
  const insTexto = lectura.registro.instrumentos.get('ins-texto');
  if (lab01 === undefined || insTexto === undefined) throw new Error('Al libro limpio le faltan sus mesas');

  /** Lo que dice la lectura de «ambito» si su texto fuera este. */
  const leer = (texto: string): readonly string[] => {
    const capitulos = lectura.capitulos.map((uno) =>
      uno.id === 'ambito' ? { ...uno, ...leerCapitulo('ambito', texto), fuente: texto } : uno,
    );
    return revisarContenido({ ...lectura, capitulos }, biblioteca)
      .hallazgos.filter(({ clase, capitulo }) => clase === 'error' && capitulo === 'ambito')
      .map(({ linea, que }) => `${String(linea)}: ${que}`);
  };
  const loQueDiceLaPagina = (encontrada: object): string =>
    'error' in encontrada ? `1: ${String(encontrada.error)}` : 'nada';

  test.each(['no-esta', 'cache/no-esta', 'no-esta/entera', 'una/de/mas'])(
    'de un laboratorio que no tiene «%s»',
    (escena) => {
      expect(leer(`<Laboratorio id="lab01" escena="${escena}" />`)).toContain(
        loQueDiceLaPagina(buscarEscena(lab01, escena)),
      );
    },
  );

  test('de un instrumento que no la tiene', () => {
    expect(leer('<Instrumento id="ins-texto" escena="lunar" />')).toContain(
      loQueDiceLaPagina(buscarEscenaDeInstrumento(insTexto, 'lunar')),
    );
  });

  test('sin decir cuál no hay nada que decir: la página coge la primera', () => {
    const escenas = (texto: string) => leer(texto).filter((uno) => uno.includes('escena'));
    expect(escenas('<Laboratorio id="lab01" />\n\n<Instrumento id="ins-texto" />')).toEqual([]);
  });
});

/** Señales de que un componente se comprueba al dibujarse, o de que lo hace el que lo rodea. */
const COMPRUEBA = /\balcanceDe\(|\bthrow\b|\b(?:comprobar|preparar)[A-Z]|\bdejarPieza\(/u;

test('ningún componente de la página comprueba algo que la orden no mire', async () => {
  const leer = (ruta: string) => readFile(new URL(`../../src/ui/${ruta}`, import.meta.url), 'utf8');
  const registrados = [
    ...(await leer('composicion/componentes.ts')).matchAll(/^import (\w+) from '#ui\/(.+)';$/gmu),
  ];
  const queComprueban = await Promise.all(
    registrados.map(async ([, nombre = '', archivo = '']) => {
      const [, guion = ''] = (await leer(archivo)).split(/^---$/mu);
      return COMPRUEBA.test(guion) ? [nombre] : [];
    }),
  );
  // Las piezas y los recorridos de una lámina, y las escenas, los comprueba la lectura del libro. Que una disección
  // exista también: lo prueba «dis-estatic», en hilos-sueltos.prueba.ts.
  const aqui = [...Object.keys(DIBUJANTES), 'Diseccion', 'Instrumento', 'Laboratorio', 'Lamina'].toSorted();
  expect(queComprueban.flat().toSorted()).toEqual(aqui);
});
