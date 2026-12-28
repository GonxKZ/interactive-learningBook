/**
 * Una bandeja por oficio, con los libros que le hacen falta. Un capítulo que sirve para tres oficios está en las tres
 * bandejas, y al señalarlo se encienden todos a la vez. Los originales están de pie en su estante.
 *
 * Delante de los libros va la obra con la que se sigue, más gorda, y la placa con lo que se puede hacer con L.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** En dos palabras, que es lo que cabe en la tapa. */
const CAPITULOS = {
  gramaticas: 'gramáticas',
  'analisis-sintactico': 'el árbol',
  'analisis-semantico': 'los tipos',
  'semantica-formal': 'las reglas',
  interprete: 'intérprete',
  'maquina-virtual': 'bytecode',
  'representacion-intermedia': 'intermedia',
  'analisis-de-flujo-de-datos': 'el flujo',
  optimizacion: 'optimizar',
  'comportamiento-indefinido': 'indefinido',
  'generar-codigo': 'registros',
  enlazador: 'enlazar',
  'abi-y-ffi': 'la ABI',
  'pruebas-que-buscan': 'pruebas',
  'orden-de-la-memoria': 'la memoria',
  'de-cuda-a-sass': 'CUDA a SASS',
} as const;
type Capitulo = keyof typeof CAPITULOS;
const ESTANTE = [
  'gramaticas',
  'analisis-sintactico',
  'analisis-semantico',
  'semantica-formal',
  'interprete',
  'maquina-virtual',
  'representacion-intermedia',
  'analisis-de-flujo-de-datos',
  'optimizacion',
  'comportamiento-indefinido',
  'generar-codigo',
  'enlazador',
  'abi-y-ffi',
  'pruebas-que-buscan',
  'orden-de-la-memoria',
  'de-cuda-a-sass',
] as const satisfies readonly Capitulo[];

interface Bandeja {
  readonly rotulo: string;
  /** Columna, y si va detrás o delante. */
  readonly sitio: readonly [columna: number, fila: 0 | 1];
  readonly libros: readonly Capitulo[];
  readonly obra: string;
  /** Lo que pone en la placa. Vacía, se dibuja. */
  readonly conL: string;
}
const OFICIOS = {
  disenar: {
    rotulo: 'diseñar',
    sitio: [0, 0],
    libros: ['gramaticas', 'analisis-sintactico', 'analisis-semantico', 'semantica-formal'],
    obra: 'Harper',
    conL: '**',
  },
  optimizar: {
    rotulo: 'optimizar',
    sitio: [1, 0],
    libros: [
      'representacion-intermedia',
      'analisis-de-flujo-de-datos',
      'optimizacion',
      'comportamiento-indefinido',
    ],
    obra: 'SSA',
    conL: 'para',
  },
  generar: {
    rotulo: 'generar',
    sitio: [2, 0],
    libros: ['representacion-intermedia', 'generar-codigo', 'abi-y-ffi'],
    obra: 'LLVM',
    conL: 'RISC-V',
  },
  'en-marcha': {
    rotulo: 'en marcha',
    sitio: [4, 0],
    libros: ['interprete', 'maquina-virtual', 'optimizacion'],
    obra: 'Aycock',
    conL: '1000',
  },
  'otro-hardware': {
    rotulo: 'otro hardware',
    sitio: [3, 0],
    libros: ['representacion-intermedia', 'generar-codigo', 'de-cuda-a-sass'],
    obra: 'MLIR',
    conL: 'PTX',
  },
  sintetizar: {
    rotulo: 'sintetizar',
    sitio: [5, 0],
    libros: ['semantica-formal', 'interprete', 'pruebas-que-buscan'],
    obra: 'CS 6120',
    conL: 'x * x + x',
  },
  hilos: {
    rotulo: 'varios hilos',
    sitio: [0, 1],
    libros: ['orden-de-la-memoria', 'optimizacion'],
    obra: 'CS 6120',
    conL: '',
  },
  herramientas: {
    rotulo: 'herramientas',
    sitio: [2, 1],
    libros: ['enlazador', 'abi-y-ffi'],
    obra: 'Taylor',
    conL: '',
  },
  probar: {
    rotulo: 'probar',
    sitio: [3, 1],
    libros: ['pruebas-que-buscan', 'comportamiento-indefinido'],
    obra: 'Csmith',
    conL: '(((',
  },
  analizar: {
    rotulo: 'analizar',
    sitio: [4, 1],
    libros: ['analisis-de-flujo-de-datos', 'analisis-semantico'],
    obra: 'Møller',
    conL: '/ 0',
  },
  verificar: {
    rotulo: 'verificar',
    sitio: [5, 1],
    libros: ['semantica-formal', 'pruebas-que-buscan'],
    obra: 'SF',
    conL: 'Rocq',
  },
} as const satisfies Readonly<Record<string, Bandeja>>;
type Oficio = keyof typeof OFICIOS;
const librosDe = (oficio: Oficio): readonly Capitulo[] => OFICIOS[oficio].libros;
const CUALES = [
  'disenar',
  'optimizar',
  'generar',
  'en-marcha',
  'otro-hardware',
  'sintetizar',
  'hilos',
  'herramientas',
  'probar',
  'analizar',
  'verificar',
] as const satisfies readonly Oficio[];

export interface Estado {
  /** Las bandejas por las que se ha pasado. La última es de la que se habla. */
  readonly pasa: readonly Oficio[];
  /** Y si se habla de un capítulo. */
  readonly libro?: Capitulo;
}
export const REPOSO: Estado = { pasa: [] };
const seguidos = (cuales: readonly Oficio[]): readonly Estado[] =>
  cuales.map((_, i) => ({ pasa: cuales.slice(0, i + 1) }));
export const estadoDelPaso = pasosDe<Estado>({
  'del-texto-a-la-maquina': seguidos(['disenar', 'optimizar', 'generar', 'herramientas']),
  'que-este-bien': seguidos(['probar', 'analizar', 'verificar']),
  'un-capitulo-muchos-oficios': [
    { pasa: [], libro: 'representacion-intermedia' },
    ...(['optimizar', 'generar', 'otro-hardware'] as const).map((uno) => ({
      pasa: [uno],
      libro: 'representacion-intermedia' as const,
    })),
  ],
}) satisfies EstadoDelPaso<Estado>;

/* — Dónde va cada cosa ——————————————————————————————————————————————————————————— */

const SUELO = 0.4;
const CUERPO = 1.36;
const RENGLON = 1.78;
const COLUMNAS = [8.3, 8.3, 8.7, 9.3, 8.3, 8.3] as const;
const ENTRE = 0.5;
const ANCHO = COLUMNAS.reduce((suma, una) => suma + una, 0) + ENTRE * (COLUMNAS.length - 1);
const anchoDe = (columna: number): number => COLUMNAS[columna] ?? 0;
const xDe = (columna: number): number =>
  COLUMNAS.slice(0, columna).reduce((suma, una) => suma + una + ENTRE, 0) + anchoDe(columna) / 2 - ANCHO / 2;
/** Cada fila, con los renglones de su bandeja más llena. El primero es el rótulo. */
const FILAS = [
  { detras: -10.6, renglones: 6 },
  { detras: -10.6 + 6 * RENGLON + 0.9 + 0.6, renglones: 4 },
] as const;
const renglonZ = (fila: 0 | 1, n: number): number => FILAS[fila].detras + 0.45 + (n + 0.5) * RENGLON;

const mesa = (
  id: string,
  pieza: string,
  rotulo: string,
  [columna, fila]: readonly [number, 0 | 1],
  luz: number,
): readonly Solido[] => {
  const [x, ancho] = [xDe(columna), anchoDe(columna)];
  const { detras, renglones } = FILAS[fila];
  const hondo = renglones * RENGLON + 0.9;
  return [
    caja(`mesa-${id}`, pieza, [x, 0, detras + hondo / 2], [ancho, SUELO, hondo], 'carton', {
      luz: luz * 0.5,
    }),
    caja(`rotulo-${id}`, null, [x, SUELO, renglonZ(fila, 0)], [ancho - 0.4, 0.02, 1.55], 'carton', {
      impresos: [letra(rotulo, CUERPO, [0, 0], { letra: 'interfaz' })],
    }),
  ];
};

/* — Lo que hay en cada bandeja ———————————————————————————————————————————————————— */

/** Tumbado, con el lomo a la izquierda. */
function libro(
  id: string,
  cual: Capitulo,
  [x, y, z]: V3,
  ancho: number,
  luz: number,
  turno: number,
): readonly Solido[] {
  const mas: Mas = { aparte: [0, 1.1, 1.1], turno, luz };
  const pieza = `capitulos/${cual}`;
  return [
    caja(id, pieza, [x + 0.15, y, z], [ancho - 0.3, 0.42, RENGLON - 0.22], 'papel', {
      ...mas,
      impresos: [letra(CAPITULOS[cual], CUERPO, [0, 0], { letra: 'interfaz' })],
    }),
    caja(`${id}/lomo`, pieza, [x - ancho / 2 + 0.15, y, z], [0.3, 0.44, RENGLON - 0.18], 'carton', {
      ...mas,
      tono: -0.35,
    }),
  ];
}

/** Más gorda que los libros: una tapa, las hojas y la otra tapa. */
function obra(oficio: Oficio, dice: string, [x, y, z]: V3, ancho: number, luz: number): readonly Solido[] {
  const pieza = `${oficio}/obra`;
  const mas: Mas = { aparte: [0, 0.6, 2.2], turno: 0.5, luz };
  return [
    caja(`obra-${oficio}/hojas`, pieza, [x + 0.05, y, z], [ancho - 0.3, 0.5, RENGLON - 0.36], 'papel', {
      ...mas,
      tono: -0.12,
    }),
    caja(`obra-${oficio}`, pieza, [x, y + 0.5, z], [ancho, 0.14, RENGLON - 0.18], 'carton', {
      ...mas,
      tono: 0.55,
      impresos: [letra(dice, CUERPO, [0, 0], { letra: 'interfaz' })],
    }),
  ];
}

/** La placa de lo que se hace con L. Las puntas la distinguen de un libro. */
function placa(oficio: Oficio, dice: string, [x, y, z]: V3, ancho: number, luz: number): readonly Solido[] {
  const pieza = `${oficio}/con-l`;
  const mas: Mas = { aparte: [0, 0.6, 2.2], turno: 0.7, luz };
  const [m, f] = [ancho / 2, (RENGLON - 0.2) / 2];
  const suya: Solido = {
    id: `con-l-${oficio}`,
    pieza,
    forma: 'hoja',
    en: [x, y, z],
    grosor: 0.35,
    material: 'papel',
    ...mas,
    hoja: {
      contorno: [
        [-m, 0],
        [-m + 0.45, -f],
        [m - 0.45, -f],
        [m, 0],
        [m - 0.45, f],
        [-m + 0.45, f],
      ],
      impresos: dice === '' ? [] : [letra(dice, 1.3)],
    },
  };
  if (oficio === 'hilos') {
    // Dos hilos, uno al lado del otro.
    return [
      suya,
      ...[-0.3, 0.3].map((corre, i): Solido => ({
        id: `con-l-hilo-${String(i)}`,
        pieza,
        forma: 'hilo',
        en: [x - m + 0.55, y + 0.45, z + corre],
        hasta: [x + m - 0.55, y + 0.45, z + corre],
        radio: 0.09,
        arco: 0.25,
        material: 'cobre',
        ...mas,
      })),
    ];
  }
  if (oficio === 'herramientas') {
    // Dos archivos.
    return [
      suya,
      ...[-0.5, 0.5].map((corre, i) =>
        caja(`con-l-archivo-${String(i)}`, pieza, [x + corre, y + 0.35, z], [0.75, 0.2, 1.05], 'papel', {
          ...mas,
          tono: -0.25,
        }),
      ),
    ];
  }
  return [suya];
}

function bandeja(oficio: Oficio, { pasa, libro: deQuien }: Estado): readonly Solido[] {
  const { rotulo, sitio, obra: deLaObra, conL }: Bandeja = OFICIOS[oficio];
  const libros = librosDe(oficio);
  const [columna, fila] = sitio;
  const [x, dentro] = [xDe(columna), anchoDe(columna) - 0.7];
  const habla = pasa.at(-1) === oficio ? 1 : 0;
  const sueltos = libros.length === FILAS[fila].renglones - 3;
  const z = renglonZ(fila, FILAS[fila].renglones - 1);
  // Si sobra un renglón, la obra y la placa van una detrás de otra. Si no, a medias.
  const deLaPlaca = Math.max(2.5, 0.62 * 1.3 * conL.length + 0.9);
  return [
    ...mesa(oficio, oficio, rotulo, sitio, habla),
    ...libros.flatMap((cual, i) =>
      libro(
        `${oficio}/${cual}`,
        cual,
        [x, SUELO, renglonZ(fila, i + 1)],
        dentro,
        deQuien === undefined ? habla * 0.6 : cual === deQuien ? 1 : 0,
        0.2 + i * 0.05,
      ),
    ),
    ...(sueltos
      ? [
          ...obra(oficio, deLaObra, [x, SUELO, z - RENGLON], dentro, habla * 0.6),
          ...placa(oficio, conL, [x, SUELO, z], dentro, habla * 0.6),
        ]
      : [
          ...obra(
            oficio,
            deLaObra,
            [x - deLaPlaca / 2 - 0.08, SUELO, z],
            dentro - deLaPlaca - 0.15,
            habla * 0.6,
          ),
          ...placa(oficio, conL, [x + (dentro - deLaPlaca) / 2, SUELO, z], deLaPlaca, habla * 0.6),
        ]),
  ];
}

/** Los dieciséis, de pie. */
/** Delante de los oficios que más los usan. */
const DEL_ESTANTE = 1;
const PIE = { ancho: 0.78, paso: 0.95, fondo: 1.5 } as const;
const enElEstante = (cual: Capitulo): V3 => {
  const i = ESTANTE.indexOf(cual);
  return [xDe(DEL_ESTANTE) + ((i % 8) - 3.5) * PIE.paso, SUELO, renglonZ(1, i < 8 ? 1.35 : 2.85)];
};
function estante({ libro: deQuien }: Estado): readonly Solido[] {
  return [
    ...mesa('capitulos', 'capitulos', 'los capítulos', [DEL_ESTANTE, 1], 0),
    ...ESTANTE.map((cual, i) => {
      const [x, y, z] = enElEstante(cual);
      // El que se busca sale de la fila, como cuando se saca un libro.
      const sitio: V3 = [x, y, z + (cual === deQuien ? 0.7 : 0)];
      return caja(
        `original-${cual}`,
        `capitulos/${cual}`,
        sitio,
        // No todos igual de altos, que parecerían un peine.
        [PIE.ancho, 1.15 + ((i * 5) % 4) * 0.14, PIE.fondo],
        'papel',
        {
          tono: -0.1 * ((i * 3) % 4),
          luz: cual === deQuien ? 1 : 0,
          aparte: [0, 1.2, 0],
          turno: 0.4,
        },
      );
    }),
  ];
}

/* — Por dónde se va —————————————————————————————————————————————————————————————— */

/** De una bandeja a la siguiente. */
function hilos({ pasa }: Estado): readonly Solido[] {
  return pasa.slice(1).flatMap((a, i): readonly Solido[] => {
    const de = pasa[i] ?? a;
    const [[c0, f0], [c1, f1]] = [OFICIOS[de].sitio, OFICIOS[a].sitio];
    const lado = Math.sign(c1 - c0);
    const [z0, z1] = [renglonZ(f0, 0), renglonZ(f1, 0)];
    return flecha(
      `paso-${de}-${a}`,
      a,
      lado === 0
        ? [xDe(c0), SUELO + 0.4, FILAS[0].detras + FILAS[0].renglones * RENGLON + 0.7]
        : [xDe(c0) + lado * (anchoDe(c0) / 2 - 0.9), SUELO + 0.2, z0],
      lado === 0
        ? [xDe(c1), SUELO + 0.3, FILAS[1].detras + 0.3]
        : [xDe(c1) - lado * (anchoDe(c1) / 2 - 0.9), SUELO + 0.2, z1],
      { arco: 0.45, radio: 0.11 },
    );
  });
}

function todos(estado: Estado): readonly Solido[] {
  return [...CUALES.flatMap((oficio) => bandeja(oficio, estado)), ...estante(estado), ...hilos(estado)];
}
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(todos(REPOSO), { grados: -2, altura: 57 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todos(estado) });
