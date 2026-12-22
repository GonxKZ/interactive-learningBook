/**
 * Un núcleo Zen 4 abierto sobre la mesa.
 *
 * Lo que guarda cosas está hecho de fichas, y hay las que dicen las guías: 320 entradas en el búfer, 224 registros
 * físicos, 512 líneas en cada caché de primer nivel y 768 en la de operaciones. Los 96 sitios de los planificadores
 * son de LLVM, porque AMD no los publica, y el predictor va sin escala.
 *
 * La instrucción que se sigue es una pastilla. Está donde está ella, aunque el paso hable de otra pieza.
 *
 * El programa entra por el fondo y sale por delante. A la derecha queda lo que toca la memoria.
 */
import { suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

export interface Estado {
  readonly recorrido: 'una-suma' | 'una-lectura-que-falla' | 'un-salto-mal-predicho';
  /** Paso del recorrido de la lámina en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

export const REPOSO: Estado = { recorrido: 'una-suma', paso: null };

/** Cada paso de los recorridos de la lámina, contado desde 0. */
export const estadoDelPaso = ((recorrido, paso) => ({
  recorrido: suRecorrido(NOMBRES, recorrido),
  paso,
})) satisfies EstadoDelPaso<Estado>;

const impreso = (texto: string, cuerpo: number): readonly Impreso[] => [
  { texto, en: [0, 0], cuerpo, letra: 'codigo' },
];

const SUELO = 0.6;
const BANDEJA = 0.3;
const ENCIMA = SUELO + BANDEJA;

interface Pieza {
  readonly pieza: string;
  readonly en: readonly [x: number, z: number];
  readonly mide: readonly [ancho: number, fondo: number];
  /** Cuánto sube al abrir el dibujo, y cuándo. */
  readonly sube: number;
  readonly turno: number;
}

const FRENTE = -13;
const PIEZAS = {
  predictor: { pieza: 'predictor', en: [-20, FRENTE], mide: [7, 6], sube: 3, turno: 0.05 },
  instrucciones: {
    pieza: 'cache-de-instrucciones',
    en: [-10.5, FRENTE],
    mide: [10, 6],
    sube: 3.6,
    turno: 0.1,
  },
  decodificador: { pieza: 'decodificador', en: [-1.5, FRENTE], mide: [6, 6], sube: 4.2, turno: 0.15 },
  operaciones: { pieza: 'cache-de-operaciones', en: [8, FRENTE], mide: [11, 6], sube: 4.8, turno: 0.2 },
  despacho: { pieza: 'despacho', en: [18.5, FRENTE], mide: [8, 6], sube: 5.4, turno: 0.25 },
  renombrado: { pieza: 'renombrado', en: [-19, -4.5], mide: [9, 7], sube: 3, turno: 0.35 },
  bufer: { pieza: 'bufer', en: [3, -4.5], mide: [31, 7], sube: 4, turno: 0.4 },
  retiro: { pieza: 'retiro', en: [21, -4.5], mide: [3, 7], sube: 5, turno: 0.45 },
  planificadores: { pieza: 'planificadores', en: [-13, 4], mide: [21, 6], sube: 3, turno: 0.55 },
  registros: { pieza: 'registros', en: [8, 4], mide: [17, 6], sube: 4, turno: 0.6 },
  colas: { pieza: 'memoria', en: [20, 5.5], mide: [5, 9], sube: 5, turno: 0.8 },
  datos: { pieza: 'cache-de-datos', en: [17, 14.5], mide: [11, 6], sube: 6, turno: 0.9 },
} as const satisfies Record<string, Pieza>;

const bandeja = ({ pieza, en: [x, z], mide: [ancho, fondo], sube, turno }: Pieza, tono: number): Solido => ({
  id: `bandeja-${pieza}`,
  pieza,
  forma: 'caja',
  en: [x, SUELO, z],
  mide: [ancho, BANDEJA, fondo],
  material: 'silicio',
  tono,
  aparte: [0, sube, 0],
  turno,
});

interface Fichas {
  readonly cuantas: readonly [columnas: number, filas: number];
  readonly alto: number;
  readonly material: Solido['material'];
  readonly tono?: number;
  /** Qué parte de la bandeja ocupan, si no es toda. */
  readonly en?: readonly [x: number, z: number];
  readonly mide?: readonly [ancho: number, fondo: number];
}

/** Una bandeja llena de fichas iguales, repartidas por toda su superficie. */
function fichas(id: string, donde: Pieza, { cuantas, alto, material, tono = 0, en, mide }: Fichas): Solido {
  const [x, z] = en ?? donde.en;
  const [ancho, fondo] = mide ?? donde.mide;
  const [columnas, filas] = cuantas;
  const paso: V3 = [(ancho - 0.8) / columnas, 0, (fondo - 0.8) / filas];
  return {
    id,
    pieza: donde.pieza,
    forma: 'caja',
    en: [x - (paso[0] * (columnas - 1)) / 2, ENCIMA, z - (paso[2] * (filas - 1)) / 2],
    mide: [paso[0] * 0.72, alto, paso[2] * 0.72],
    material,
    tono,
    copias: { cuantas: [columnas, 1, filas], paso },
    aparte: [0, donde.sube + 0.8, 0],
    turno: donde.turno + 0.03,
  };
}

const ENTRADA: readonly Solido[] = [
  bandeja(PIEZAS.predictor, 0.4),
  fichas('historia', PIEZAS.predictor, { cuantas: [12, 8], alto: 0.25, material: 'cobre' }),
  bandeja(PIEZAS.instrucciones, 0.1),
  fichas('lineas-de-instrucciones', PIEZAS.instrucciones, { cuantas: [64, 8], alto: 0.5, material: 'papel' }),
  bandeja(PIEZAS.decodificador, 0.4),
  fichas('decodificadores', PIEZAS.decodificador, {
    cuantas: [4, 1],
    alto: 1,
    material: 'silicio',
    tono: 0.7,
  }),
  bandeja(PIEZAS.operaciones, 0.1),
  fichas('operaciones-guardadas', PIEZAS.operaciones, {
    cuantas: [64, 12],
    alto: 0.4,
    material: 'papel',
    tono: -0.2,
  }),
  bandeja(PIEZAS.despacho, 0.4),
  fichas('carriles', PIEZAS.despacho, { cuantas: [6, 1], alto: 0.3, material: 'cobre' }),
];

const CENTRO: readonly Solido[] = [
  bandeja(PIEZAS.renombrado, 0.4),
  fichas('nombres', PIEZAS.renombrado, { cuantas: [2, 8], alto: 0.4, material: 'papel', tono: 0.2 }),
  bandeja(PIEZAS.bufer, 0.1),
  bandeja(PIEZAS.retiro, 0.5),
  fichas('se-retiran', PIEZAS.retiro, { cuantas: [1, 8], alto: 0.3, material: 'cobre' }),
  bandeja(PIEZAS.planificadores, 0.4),
  fichas('en-espera', PIEZAS.planificadores, { cuantas: [24, 4], alto: 0.5, material: 'papel', tono: -0.1 }),
  bandeja(PIEZAS.registros, 0.1),
  fichas('registros-fisicos', PIEZAS.registros, { cuantas: [28, 8], alto: 0.4, material: 'carton' }),
];

const MEMORIA: readonly Solido[] = [
  bandeja(PIEZAS.colas, 0.4),
  fichas('lecturas', PIEZAS.colas, {
    cuantas: [8, 17],
    alto: 0.4,
    material: 'papel',
    en: [20, 3.2],
    mide: [5, 5],
  }),
  fichas('escrituras', PIEZAS.colas, {
    cuantas: [8, 8],
    alto: 0.4,
    material: 'papel',
    tono: -0.4,
    en: [20, 8],
    mide: [5, 3.6],
  }),
  bandeja(PIEZAS.datos, 0.1),
  fichas('lineas-de-datos', PIEZAS.datos, { cuantas: [64, 8], alto: 0.5, material: 'papel', tono: 0.1 }),
];

const DELANTE = 14.5;
const UNIDADES = [
  { id: 'alu-0', pieza: 'alu-0', x: -23, hace: ['÷ +', 'jnz'] },
  { id: 'alu-1', pieza: 'alu-1', x: -20, hace: ['× +'] },
  { id: 'alu-2', pieza: 'alu-2-y-3', x: -17, hace: ['+'] },
  { id: 'alu-3', pieza: 'alu-2-y-3', x: -14, hace: ['+'] },
  { id: 'saltos', pieza: 'saltos', x: -11, hace: ['jnz'] },
  { id: 'direccion-0', pieza: 'direcciones', x: -8, hace: ['[ ]'] },
  { id: 'direccion-1', pieza: 'direcciones', x: -5, hace: ['[ ]'] },
  { id: 'direccion-2', pieza: 'direcciones', x: -2, hace: ['[ ]'] },
] as const;

const TRABAJO: readonly Solido[] = [
  {
    id: 'banco',
    pieza: 'unidades',
    forma: 'caja',
    en: [-12.5, SUELO, DELANTE],
    mide: [24, BANDEJA, 5],
    material: 'silicio',
    tono: 0.1,
    aparte: [0, 2, 0],
    turno: 0.65,
  },
  ...UNIDADES.map(({ id, pieza, x, hace }, lugar): Solido => ({
    id,
    pieza,
    forma: 'caja',
    en: [x, ENCIMA, DELANTE],
    mide: [2.5, 1.2, 3.8],
    material: 'silicio',
    tono: 0.6,
    aparte: [0, 3.4 + 0.25 * lugar, 0],
    turno: 0.68 + 0.01 * lugar,
    impresos: hace.map((texto, linea) => ({
      texto,
      en: [0, (linea - (hace.length - 1) / 2) * 1.5],
      cuerpo: 1,
      letra: 'codigo',
    })),
  })),
  {
    id: 'tubos',
    pieza: 'coma-flotante',
    forma: 'caja',
    en: [1.6, SUELO, DELANTE],
    mide: [1, 1.5, 5],
    material: 'silicio',
    tono: 0.8,
    copias: { cuantas: [6, 1, 1], paso: [1.4, 0, 0] },
    aparte: [0, 4.5, 0],
    turno: 0.77,
  },
];

const QUIETOS: readonly Solido[] = [
  {
    id: 'dado',
    forma: 'caja',
    en: [0, 0, 0.8],
    mide: [50, SUELO, 38],
    material: 'silicio',
    tono: -0.35,
    turno: 0,
  },
  {
    id: 'orden-del-programa',
    pieza: 'frente',
    forma: 'caja',
    en: [0, SUELO, FRENTE - 4],
    mide: [47, 0.15, 1],
    material: 'cobre',
    aparte: [0, 1.5, 0],
    turno: 0.02,
  },
  ...ENTRADA,
  ...CENTRO,
  ...TRABAJO,
  ...MEMORIA,
];

/** Encima de qué se posa la pastilla cuando el recorrido habla de cada pieza. */
const PARADAS: Readonly<Record<string, readonly [x: number, z: number]>> = {
  ...Object.fromEntries(Object.values(PIEZAS).map(({ pieza, en }) => [pieza, en])),
  ...Object.fromEntries(UNIDADES.map(({ pieza, x }) => [pieza, [x, DELANTE]])),
  unidades: [-12.5, DELANTE],
  'coma-flotante': [5, DELANTE],
};

const NOMBRES = {
  'una-suma': 'add rax, rsi',
  'una-lectura-que-falla': 'mov rax, [rdi]',
  'un-salto-mal-predicho': 'jnz',
} as const satisfies Record<Estado['recorrido'], string>;

const pasosDe = (recorrido: Estado['recorrido']) =>
  lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? [];

/** Los pasos de los otros dos recorridos en los que la instrucción ya no se mueve, aunque lo demás siga. */
const LECTURA = { falta: 2, adelantan: 3, terminan: 4, lleno: 5 } as const;
const SALTO = { entran: 1, resuelto: 2, tirado: 3 } as const;

/** En qué pieza está la instrucción que se sigue. A la entrada, mientras no empieza el recorrido. */
export function dondeEsta({ recorrido, paso }: Estado): string {
  if (paso === null) return 'frente';
  if (recorrido === 'una-lectura-que-falla' && paso >= LECTURA.falta) return 'cache-de-datos';
  if (recorrido === 'un-salto-mal-predicho' && paso >= SALTO.resuelto) return 'saltos';
  return pasosDe(recorrido)[paso]?.pieza ?? 'frente';
}

type Caja = Extract<Solido, { mide: V3 }>;

/** Lo que ocupa a lo largo de un eje, de la primera copia a la última. */
function tramo({ en, mide, copias }: Caja, eje: 0 | 2): readonly [desde: number, hasta: number] {
  const desde = en[eje] - mide[eje] / 2;
  return [desde, desde + mide[eje] + ((copias?.cuantas[eje] ?? 1) - 1) * (copias?.paso[eje] ?? 0)];
}

const estaDebajo = (de: Caja, otra: Caja): boolean =>
  ([0, 2] as const).every((eje) => {
    const [[a, b], [c, d]] = [tramo(de, eje), tramo(otra, eje)];
    return a < d && c < b;
  });

/**
 * La levanta más que a todo lo que tiene debajo, y a la vez que lo primero que se mueve. Si no, al abrir el dibujo
 * las piezas la alcanzan y se queda dentro.
 */
function porEncima(ficha: Caja, quietos: readonly Solido[]): Solido {
  const debajo = quietos.filter((otra) => 'mide' in otra).filter((otra) => estaDebajo(ficha, otra));
  const techos = debajo.map(({ en, mide, aparte }) => en[1] + mide[1] + (aparte?.[1] ?? 0));
  const turnos = debajo.flatMap(({ aparte, turno }) => (aparte === undefined ? [] : [turno ?? 0]));
  return {
    ...ficha,
    aparte: [0, Math.max(ENCIMA, ...techos) + 1 - ficha.en[1], 0],
    turno: Math.min(0.5, ...turnos),
  };
}

function pastilla(estado: Estado): Caja {
  const pieza = dondeEsta(estado);
  const [x, z] = PARADAS[pieza] ?? [-14, FRENTE - 4];
  const texto = NOMBRES[estado.recorrido];
  return {
    id: 'instruccion',
    pieza,
    forma: 'caja',
    en: [x, ENCIMA + 1.7, z],
    mide: [texto.length * 0.62 + 1, 0.4, 1.7],
    material: 'dato',
    luz: 1,
    impresos: impreso(texto, 1),
  };
}

/** Las que no necesitan el dato: salen de las colas, se hacen y se quedan en el búfer sin poder retirarse. */
function lasDemas({ recorrido, paso }: Estado): readonly Caja[] {
  if (recorrido !== 'una-lectura-que-falla') return [];
  const ahora = paso ?? 0;
  return (
    [
      { texto: 'imul', unidad: UNIDADES[1] },
      { texto: 'add', unidad: UNIDADES[2] },
      { texto: 'cmp', unidad: UNIDADES[3] },
    ] as const
  ).map(({ texto, unidad }, lugar): Caja => {
    const [pieza, x, z] =
      ahora >= LECTURA.terminan
        ? [PIEZAS.bufer.pieza, PIEZAS.bufer.en[0] + 9 - 5 * lugar, PIEZAS.bufer.en[1]]
        : ahora >= LECTURA.adelantan
          ? [unidad.pieza, unidad.x, DELANTE]
          : [
              PIEZAS.planificadores.pieza,
              PIEZAS.planificadores.en[0] + 5 * (lugar - 1),
              PIEZAS.planificadores.en[1],
            ];
    return {
      id: `otra-${texto}`,
      pieza,
      forma: 'caja',
      en: [x, ENCIMA + 1.3, z],
      mide: [2.8, 0.3, 1.5],
      material: 'papel',
      tono: 0.3,
      impresos: impreso(texto, 0.9),
    };
  });
}

const ENTRADAS = { columnas: 40, filas: 8 } as const;

interface Ocupacion {
  /** Cuántas entradas hay ocupadas, contando desde la más antigua. */
  readonly hasta: number;
  /** El sitio de la instrucción que se sigue, si ya ha entrado. */
  readonly suya: number | null;
  /** Desde dónde sobran, porque son de la rama que no era. */
  readonly sobran?: number;
}

/**
 * Lo lleno que está el búfer. Las cantidades son un ejemplo, menos las 320 del final de la lectura. La más antigua
 * está a la derecha, junto al retiro, y cada columna son las ocho que pueden retirarse a la vez.
 */
function ocupacion({ recorrido, paso }: Estado): Ocupacion {
  const ahora = paso ?? -1;
  switch (recorrido) {
    case 'una-lectura-que-falla':
      return { hasta: [8, 24, 48, 120, 240, 320][ahora] ?? 0, suya: ahora < 0 ? null : 0 };
    case 'un-salto-mal-predicho':
      if (ahora < SALTO.entran) return { hasta: 40, suya: null };
      return ahora < SALTO.tirado ? { hasta: 110, suya: 40, sobran: 41 } : { hasta: 41, suya: 40 };
    case 'una-suma': {
      const pasos = pasosDe(recorrido);
      if (ahora < pasos.findIndex(({ pieza }) => pieza === 'bufer')) return { hasta: 160, suya: null };
      return ahora === pasos.length - 1 ? { hasta: 160, suya: 3 } : { hasta: 161, suya: 160 };
    }
  }
}

/** Las 320 entradas, cada una con su luz. */
function entradas(estado: Estado): Solido {
  const { hasta, suya, sobran = hasta } = ocupacion(estado);
  const { columnas, filas } = ENTRADAS;
  const luces = new Uint8Array(columnas * filas);
  for (let cual = 0; cual < hasta; cual++) {
    const columna = columnas - 1 - Math.floor(cual / filas);
    luces[(cual % filas) * columnas + columna] = cual === suya ? 255 : cual >= sobran ? 170 : 70;
  }
  const solido = fichas('entradas', PIEZAS.bufer, {
    cuantas: [columnas, filas],
    alto: 0.6,
    material: 'papel',
  });
  const recorridos = lamina.recorridos.findIndex(({ id }) => id === estado.recorrido);
  return {
    ...solido,
    copias: {
      cuantas: [columnas, 1, filas],
      paso: solido.copias?.paso ?? [0, 0, 0],
      luces,
      edicion: 20 * recorridos + (estado.paso ?? -1) + 2,
    },
  };
}

/** Entera en la pieza de la que se habla, y un rastro en las que ya se han recorrido. */
function luces({ recorrido, paso }: Estado): ReadonlyMap<string, number> {
  const recorridas = paso === null ? [] : pasosDe(recorrido).slice(0, paso + 1);
  return new Map(recorridas.map(({ pieza }, lugar) => [pieza, lugar === paso ? 0.7 : 0.15]));
}

export function montaje(estado: Estado): Montaje {
  const luz = luces(estado);
  const conLuz = (solido: Solido): Solido => {
    const cuanta = solido.pieza === undefined ? undefined : luz.get(solido.pieza);
    return cuanta === undefined ? solido : { ...solido, luz: cuanta };
  };
  const quietos = [...QUIETOS.map(conLuz), entradas(estado)];
  return {
    metros: 0.01,
    pose: { mira: [2, 0, 1], distancia: 108, grados: -14, altura: 50 },
    solidos: [
      ...quietos,
      ...lasDemas(estado).map((otra) => conLuz(porEncima(otra, quietos))),
      porEncima(pastilla(estado), quietos),
    ],
  };
}
