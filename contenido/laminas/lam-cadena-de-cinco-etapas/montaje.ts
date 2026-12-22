/**
 * El cauce de cinco etapas, montado como una cadena.
 *
 * Cada instrucción es una tarjeta que avanza un puesto con cada subida del reloj. Detrás de su puesto está la
 * máquina que la atiende, y entre puesto y puesto hay un arco de cobre, que es el registro que la guarda. Encima
 * de la tarjeta va su equipaje. Al salir de ID son los registros que ha leído y el de destino, y después de EX, la
 * cuenta hecha. En qué puesto está cada una y qué lleva se calcula con el diagrama de ciclos del capítulo.
 *
 * Ejes: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel.
 */
import { dibujar, ETAPAS, etapaEn } from '#dominio/instrumentos/ins-diagrama-de-ciclos/diagrama.ts';
import {
  escribirInstruccion,
  leerInstruccion,
  loQueCalcula,
  registrosQueLee,
} from '#dominio/instrumentos/ins-diagrama-de-ciclos/programa.ts';
import type { Instruccion } from '#dominio/instrumentos/ins-diagrama-de-ciclos/programa.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

export interface Estado {
  readonly recorrido: 'sin-riesgos' | 'el-resultado-de-la-anterior' | 'carga-y-uso' | 'salto-tomado';
  /** Paso del recorrido de la lámina en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

/** En reposo se ve el ciclo en el que las cinco etapas están ocupadas. */
export const REPOSO: Estado = { recorrido: 'sin-riesgos', paso: null };

const CICLOS: Readonly<Record<Estado['recorrido'], readonly number[]>> = {
  'sin-riesgos': [1, 1, 2, 2, 3, 3, 4, 4, 5],
  'el-resultado-de-la-anterior': [3, 3, 3, 4, 4, 4, 4],
  'carga-y-uso': [3, 3, 4, 4, 4, 5, 5, 6],
  'salto-tomado': [2, 3, 3, 4, 4],
};
const LLENAS = 5;
export const cicloDe = ({ recorrido, paso }: Estado): number =>
  paso === null ? LLENAS : suPaso(CICLOS[recorrido], paso);

export const estadoDelPaso = ((recorrido, paso) => ({
  recorrido: suRecorrido(CICLOS, recorrido),
  paso,
})) satisfies EstadoDelPaso<Estado>;

interface EnMarcha {
  readonly id: string;
  readonly texto: string;
  /** De 0 a 4, de IF a WB. */
  readonly puesto: number;
  /** Lo que lleva apuntado encima. */
  readonly equipaje?: string;
}

/** Todo lo que cambia con el ciclo. */
export interface Momento {
  readonly instrucciones: readonly EnMarcha[];
  /** En qué puestos hay una burbuja. */
  readonly burbujas: readonly number[];
  /** La dirección que hay en el contador de programa. */
  readonly pc: number;
  readonly leidos: readonly string[];
  readonly escrito: string | null;
  /** De qué atajo coge la ALU cada uno de sus dos operandos; `null` si viene del banco. */
  readonly entradas: readonly ['EX' | 'MEM' | null, 'EX' | 'MEM' | null];
  readonly salta: boolean;
}

const leer = (lineas: readonly string[]): readonly Instruccion[] =>
  lineas.map((linea) => {
    const instruccion = leerInstruccion(linea);
    if (instruccion === null) throw new Error(`No se entiende «${linea}»`);
    return instruccion;
  });
const PROGRAMAS = {
  'sin-riesgos': leer([
    'add t0, a0, a1',
    'sub t1, a2, a3',
    'xor t2, a0, a2',
    'lw t3, 8(a4)',
    'addi t4, a5, 1',
  ]),
  'el-resultado-de-la-anterior': leer([
    'add t0, a0, a1',
    'sub t1, t0, a2',
    'xor t2, a3, a4',
    'addi t3, a5, 1',
  ]),
  'carga-y-uso': leer([
    'lw t0, 8(a0)',
    'add t1, t0, a1',
    'sub t2, a2, a3',
    'xor t3, a4, a5',
    'addi t4, a3, 1',
  ]),
} as const;

const PRIMERA = 100;
const [, , EX, MEM, WB] = [0, 1, 2, 3, 4] as const;

/** Lo que lleva la instrucción `i` al llegar a cada puesto. En IF y en ID todavía no lleva nada. */
function equipajeDe(programa: readonly Instruccion[], i: number, puesto: number): string | undefined {
  const instruccion = programa[i];
  if (instruccion?.rd === null || instruccion === undefined || puesto < EX) return undefined;
  const { operacion, rd, rs1, rs2, inmediato } = instruccion;
  if (puesto === EX) return `${rs1}, ${rs2 ?? String(inmediato)} → ${rd}`;
  if (puesto === MEM && operacion === 'lw') return `${rs1} + ${String(inmediato)} → ${rd}`;
  return `${loQueCalcula(programa.slice(0, i + 1)).registros[rd] ?? ''} → ${rd}`;
}

function sinSaltos(programa: readonly Instruccion[], ciclo: number): Momento {
  const { filas } = dibujar(programa, true);
  const puestos = filas.map((fila) => {
    const etapa = etapaEn(fila, ciclo);
    return etapa === null ? null : ETAPAS.indexOf(etapa);
  });
  const en = (puesto: number): number => puestos.indexOf(puesto);
  const enId = programa[en(1)];
  const enEx = programa[en(EX)];
  const usa = filas[en(EX)]?.usa ?? [];
  const entradaDe = (registro: string | null | undefined) =>
    usa.find((uso) => uso.registro === registro)?.atajo ?? null;
  return {
    instrucciones: programa.flatMap((instruccion, i): readonly EnMarcha[] => {
      const puesto = puestos[i] ?? null;
      if (puesto === null) return [];
      const equipaje = equipajeDe(programa, i, puesto);
      return [
        {
          id: `tarjeta-${String(i)}`,
          texto: escribirInstruccion(instruccion),
          puesto,
          ...(equipaje === undefined ? {} : { equipaje }),
        },
      ];
    }),
    burbujas: filas.flatMap(({ tramos, espera }) =>
      Array.from({ length: espera?.ciclos ?? 0 }, (_, i) => EX + ciclo - (tramos.ID[0] + 1 + i)).filter(
        (puesto) => puesto >= EX && puesto <= WB,
      ),
    ),
    pc: PRIMERA + 4 * filas.filter(({ tramos }) => tramos.IF[1] < ciclo).length,
    leidos: enId === undefined ? [] : registrosQueLee(enId),
    escrito: programa[en(WB)]?.rd ?? null,
    entradas: [entradaDe(enEx?.rs1), entradaDe(enEx?.rs2)],
    salta: false,
  };
}

/** Las dos que se buscaron detrás del salto se tiran al acabar su ciclo 3, y entonces entra la del destino. */
const SE_TIRAN = 4;
const DESTINO = 140;
const DEL_SALTO = [
  { texto: 'beq t0, t1, iguales', entra: 1, sale: Infinity },
  { texto: 'add t2, a0, a1', entra: 2, sale: SE_TIRAN },
  { texto: 'sub t3, a2, a3', entra: 3, sale: SE_TIRAN },
  { texto: 'xor t2, a0, a1', entra: SE_TIRAN, sale: Infinity },
] as const;

function conSalto(ciclo: number): Momento {
  const tiradas = ciclo >= SE_TIRAN;
  return {
    instrucciones: DEL_SALTO.flatMap(({ texto, entra, sale }, i): readonly EnMarcha[] => {
      const puesto = ciclo - entra;
      if (puesto < 0 || puesto > WB || ciclo >= sale) return [];
      const equipaje = i === 0 && puesto >= EX ? { equipaje: 't0 = t1, a 140' } : {};
      return [{ id: `tarjeta-${String(i)}`, texto, puesto, ...equipaje }];
    }),
    burbujas: tiradas ? [ciclo - SE_TIRAN + 1, ciclo - SE_TIRAN + EX].filter((puesto) => puesto <= WB) : [],
    pc: tiradas ? DESTINO + 4 * (ciclo - SE_TIRAN) : PRIMERA + 4 * (ciclo - 1),
    leidos: ciclo === 2 ? ['t0', 't1'] : ciclo === 3 ? ['a0', 'a1'] : [],
    escrito: null,
    entradas: [null, null],
    salta: ciclo === SE_TIRAN - 1,
  };
}

export function momentoDe(estado: Estado): Momento {
  const ciclo = cicloDe(estado);
  return estado.recorrido === 'salto-tomado'
    ? conSalto(ciclo)
    : sinSaltos(PROGRAMAS[estado.recorrido], ciclo);
}

const enCodigo = (texto: string, cuerpo: number, en: Impreso['en'] = [0, 0]): readonly Impreso[] => [
  { texto, en, cuerpo, letra: 'codigo' },
];
const enLetra = (texto: string, cuerpo: number, en: Impreso['en'] = [0, 0]): readonly Impreso[] => [
  { texto, en, cuerpo, letra: 'interfaz' },
];

const ENTRE_PUESTOS = 10.6;
const xDe = (puesto: number): number => (puesto - 2) * ENTRE_PUESTOS;
const SUELO = 0.5;
/** Al abrirse, lo que está unido por un cable sube lo mismo, para que el cable no se suelte. */
const VUELO = 2.6;
const CARRIL = 7;

/** Una losa por etapa, con sus siglas en el borde de delante. */
const LOSAS: readonly Solido[] = ['etapa-if', 'etapa-id', 'etapa-ex', 'etapa-mem', 'etapa-wb'].map(
  (pieza, i): Solido => ({
    id: `losa-${pieza}`,
    pieza,
    forma: 'caja',
    en: [xDe(i), 0, 0.5],
    mide: [ENTRE_PUESTOS - 1.4, SUELO, 20],
    material: 'carton',
    tono: i % 2 === 0 ? 0.1 : -0.15,
    impresos: enLetra(ETAPAS[i] ?? '', 1.3, [0, 9]),
  }),
);

const REGISTROS_DE_PASO = [
  { pieza: 'if-id', letrero: 'IF/ID' },
  { pieza: 'id-ex', letrero: 'ID/EX' },
  { pieza: 'ex-mem', letrero: 'EX/MEM' },
  { pieza: 'mem-wb', letrero: 'MEM/WB' },
] as const;
const ALTO_DEL_ARCO = 2.6;
/** El reloj va delante. Sus hilos llegan al letrero que hay al pie de cada arco y no pasan por encima de nada. */
const Z_DEL_RELOJ = 16.6;
const Z_DEL_LETRERO = CARRIL + 3.6;

/** Cuatro arcos de cobre con su letrero al pie. Las tarjetas pasan por debajo. */
const ARCOS: readonly Solido[] = REGISTROS_DE_PASO.flatMap(({ pieza, letrero }, i): readonly Solido[] => {
  const x = xDe(i) + ENTRE_PUESTOS / 2;
  const pie = { pieza, forma: 'caja', material: 'cobre', mide: [0.8, ALTO_DEL_ARCO, 0.6] } as const;
  return [
    { ...pie, id: `${pieza}-delante`, en: [x, 0, CARRIL + 2.4] },
    { ...pie, id: `${pieza}-detras`, en: [x, 0, CARRIL - 2.8] },
    {
      pieza,
      id: `${pieza}-dintel`,
      forma: 'caja',
      material: 'cobre',
      en: [x, ALTO_DEL_ARCO, CARRIL - 0.2],
      mide: [1.3, 0.5, 6],
    },
    {
      pieza,
      id: `${pieza}-letrero`,
      forma: 'caja',
      material: 'papel',
      en: [x, SUELO, Z_DEL_LETRERO],
      mide: [3.8, 0.14, 1.4],
      impresos: enLetra(letrero, 0.85),
    },
    {
      id: `reloj-hasta-${pieza}`,
      pieza: 'reloj',
      forma: 'hilo',
      en: [x * 0.1, 0.9, Z_DEL_RELOJ - 1.8],
      hasta: [x, SUELO + 0.1, Z_DEL_LETRERO + 0.6],
      radio: 0.07,
      arco: 0.5,
      material: 'estaño',
    },
  ];
});

const MEMORIAS: readonly Solido[] = [
  {
    id: 'estante-de-instrucciones',
    pieza: 'memoria-de-instrucciones',
    forma: 'caja',
    en: [xDe(0), SUELO, -4.6],
    mide: [8, 0.4, 5.6],
    material: 'silicio',
    aparte: [0, 1, 0],
    turno: 0.5,
  },
  {
    id: 'instrucciones-guardadas',
    pieza: 'memoria-de-instrucciones',
    forma: 'caja',
    en: [xDe(0) - 3.4, SUELO + 0.4, -6.4],
    mide: [0.14, 1.5, 1.4],
    material: 'papel',
    copias: { cuantas: [16, 1, 3], paso: [0.45, 0, 1.8] },
    aparte: [0, 3, 0],
    turno: 0.52,
  },
  {
    id: 'estante-de-datos',
    pieza: 'memoria-de-datos',
    forma: 'caja',
    en: [xDe(MEM), SUELO, -2.6],
    mide: [8, 0.4, 7.4],
    material: 'silicio',
    tono: 0.2,
    aparte: [0, 1, 0],
    turno: 0.6,
  },
  {
    id: 'datos-guardados',
    pieza: 'memoria-de-datos',
    forma: 'caja',
    en: [xDe(MEM) - 3.3, SUELO + 0.4, -5.6],
    mide: [0.75, 0.7, 0.75],
    material: 'papel',
    tono: -0.1,
    copias: { cuantas: [8, 1, 7], paso: [0.94, 0, 1] },
    aparte: [0, 3, 0],
    turno: 0.62,
  },
];

/** Los 32 registros con el nombre que les da la ABI, de `x0` a `x31`. */
const NOMBRES =
  'zero ra sp gp tp t0 t1 t2 s0 s1 a0 a1 a2 a3 a4 a5 a6 a7 s2 s3 s4 s5 s6 s7 s8 s9 s10 s11 t3 t4 t5 t6'.split(
    ' ',
  );
const POR_FILA = 8;
const CASILLA = 1.02;

const banco = ({ leidos, escrito }: Momento): readonly Solido[] => [
  {
    id: 'mueble-del-banco',
    pieza: 'banco',
    forma: 'caja',
    en: [xDe(1), SUELO, -4.6],
    mide: [8.6, 0.4, 4.8],
    material: 'silicio',
    aparte: [0, 1, 0],
    turno: 0.4,
  },
  ...NOMBRES.map((nombre, i): Solido => {
    const columna = i % POR_FILA;
    const fila = Math.floor(i / POR_FILA);
    const enUso = leidos.includes(nombre) || escrito === nombre;
    return {
      id: `registro-${nombre}`,
      pieza: 'banco',
      forma: 'caja',
      en: [
        xDe(1) + (columna - (POR_FILA - 1) / 2) * CASILLA,
        SUELO + 0.4,
        -4.6 + (fila - 1.5) * (CASILLA + 0.1),
      ],
      mide: [0.92, enUso ? 0.9 : 0.35, 1],
      material: 'papel',
      tono: fila % 2 === 0 ? 0.2 : -0.05,
      ...(enUso ? { luz: 0.5 } : {}),
      aparte: [0, VUELO + fila * 0.5, 0],
      turno: 0.4,
      impresos: enCodigo(nombre, 0.36),
    };
  }),
];

const BANDEJA: V3 = [xDe(1) + 2.4, SUELO, 1.4];
const DETECTOR: readonly Solido[] = [
  {
    id: 'detector',
    pieza: 'detector',
    forma: 'caja',
    en: [xDe(1) - 1.9, SUELO, 1.2],
    mide: [4, 1, 2.4],
    material: 'silicio',
    tono: 0.6,
    aparte: [0, 2.4, 0],
    turno: 0.2,
  },
  {
    id: 'pregunta-del-detector',
    pieza: 'detector',
    forma: 'caja',
    en: [xDe(1) - 1.9, SUELO + 1, 1.2],
    mide: [3.7, 0.1, 1.2],
    material: 'papel',
    aparte: [0, 3, 0],
    turno: 0.2,
    impresos: enLetra('¿es el mismo?', 0.52),
  },
  {
    id: 'bandeja-de-burbujas',
    pieza: 'detector',
    forma: 'caja',
    en: BANDEJA,
    mide: [3.6, 0.25, 2],
    material: 'silicio',
    tono: 0.3,
    aparte: [0, 1.2, 0],
    turno: 0.2,
  },
];

/** Las burbujas esperan en su bandeja hasta que hacen falta. */
const BURBUJAS = 2;
const burbujas = ({ burbujas: puestos }: Momento): readonly Solido[] =>
  Array.from({ length: BURBUJAS }, (_, i): Solido => {
    const puesto = puestos[i];
    return {
      id: `burbuja-${String(i)}`,
      pieza: 'burbuja',
      forma: 'esfera',
      en:
        puesto === undefined
          ? [BANDEJA[0] + (i - 0.5) * 1.7, SUELO + 0.25, BANDEJA[2]]
          : [xDe(puesto), SUELO + 0.1, CARRIL],
      mide: puesto === undefined ? [1.4, 1.4, 1.4] : [2.4, 2.4, 2.4],
      material: 'vidrio',
      aparte: [0, 2.6, 0],
      turno: 0.15,
    };
  });

/** La ALU de los libros, con su muesca entre las dos entradas. */
const ALU: Solido = {
  id: 'alu',
  pieza: 'alu',
  forma: 'hoja',
  en: [xDe(EX) + 1.4, SUELO + 0.2, -2.6],
  hoja: {
    contorno: [
      [-1.8, -3.4],
      [1.8, -1.6],
      [1.8, 1.6],
      [-1.8, 3.4],
      [-1.8, 0.9],
      [-0.9, 0],
      [-1.8, -0.9],
    ],
    // En la mitad de delante, que los atajos pasan por encima de la otra.
    impresos: enLetra('ALU', 1.1, [0.2, 1.5]),
  },
  grosor: 1,
  material: 'carton',
  tono: -0.3,
  aparte: [0, VUELO, 0],
  turno: 0.1,
};

const Z_DE_ENTRADA = [-4.7, -0.5] as const;
const X_DEL_SELECTOR = xDe(EX) - 2.6;
/** Por dónde entra cada cosa en un selector: el banco, por la izquierda; los atajos, por detrás y por delante. */
const BORNE = { banco: [-1.5, 0], EX: [0.2, -1.3], MEM: [0.2, 1.3] } as const;

const selectores = ({ entradas }: Momento): readonly Solido[] =>
  Z_DE_ENTRADA.flatMap((z, i): readonly Solido[] => {
    const [dx, dz] = BORNE[entradas[i] ?? 'banco'];
    const comun = { pieza: 'selectores' } as const;
    return [
      {
        ...comun,
        id: `selector-${String(i)}`,
        forma: 'cilindro',
        en: [X_DEL_SELECTOR, SUELO, z],
        mide: [1.6, 0.8, 1.6],
        material: 'cobre',
      },
      {
        ...comun,
        id: `aguja-${String(i)}`,
        forma: 'hilo',
        en: [X_DEL_SELECTOR, SUELO + 1, z],
        hasta: [X_DEL_SELECTOR + dx, SUELO + 0.9, z + dz],
        radio: 0.14,
        arco: 0,
        material: 'oro',
      },
      {
        ...comun,
        id: `salida-del-selector-${String(i)}`,
        forma: 'hilo',
        en: [X_DEL_SELECTOR + 0.7, SUELO + 0.5, z],
        hasta: [xDe(EX) - 0.4, SUELO + 0.6, z],
        radio: 0.1,
        arco: 0,
        material: 'cobre',
      },
    ];
  });

/** Los dos atajos van a los dos selectores. Lleva luz el tramo por el que está pasando un número. */
const atajos = ({ entradas }: Momento): readonly Solido[] =>
  (
    [
      { pieza: 'atajo-ex', de: 'EX', x: xDe(EX) + ENTRE_PUESTOS / 2, arco: 3.2 },
      { pieza: 'atajo-mem', de: 'MEM', x: xDe(MEM) + ENTRE_PUESTOS / 2, arco: 6 },
    ] as const
  ).flatMap(({ pieza, de, x, arco }) =>
    Z_DE_ENTRADA.map((z, i): Solido => {
      const [dx, dz] = BORNE[de];
      return {
        id: `${pieza}-${String(i)}`,
        pieza,
        forma: 'hilo',
        en: [x, ALTO_DEL_ARCO + 0.5, CARRIL - 2.4],
        hasta: [X_DEL_SELECTOR + dx, SUELO + 0.9, z + dz],
        radio: 0.11,
        arco,
        material: 'oro',
        ...(entradas[i] === de ? { luz: 0.6 } : {}),
      };
    }),
  );

const buscar = ({ pc, salta }: Momento): readonly Solido[] => [
  {
    id: 'contador-de-programa',
    pieza: 'pc',
    forma: 'caja',
    en: [xDe(0), SUELO, 1.2],
    mide: [5, 0.8, 2.6],
    material: 'laca',
    aparte: [0, VUELO, 0],
    turno: 0.1,
  },
  {
    id: 'numero-del-contador',
    pieza: 'pc',
    forma: 'caja',
    en: [xDe(0), SUELO + 0.8, 1.2],
    mide: [4.2, 0.12, 1.9],
    material: 'papel',
    aparte: [0, VUELO, 0],
    turno: 0.1,
    impresos: enCodigo(String(pc), 1.4),
  },
  {
    id: 'camino-del-salto',
    pieza: 'camino-del-salto',
    forma: 'hilo',
    en: [xDe(EX) + 3.1, SUELO + 0.8, -2.6],
    hasta: [xDe(0), SUELO + 0.8, 0.2],
    radio: 0.12,
    arco: 8,
    material: 'cobre',
    ...(salta ? { luz: 0.6 } : {}),
    aparte: [0, VUELO, 0],
    turno: 0.1,
  },
];

const ESCRIBIR: readonly Solido[] = [
  {
    id: 'prensa-de-escribir',
    pieza: 'camino-de-vuelta',
    forma: 'caja',
    en: [xDe(WB), SUELO, -1.4],
    mide: [3.4, 1.2, 3],
    material: 'silicio',
    tono: 0.4,
    aparte: [0, VUELO, 0],
    turno: 0.4,
  },
  {
    id: 'camino-de-vuelta',
    pieza: 'camino-de-vuelta',
    forma: 'hilo',
    en: [xDe(WB), SUELO + 1.2, -1.8],
    hasta: [xDe(1), SUELO + 1.4, -7],
    radio: 0.14,
    arco: 9.5,
    material: 'cobre',
    aparte: [0, VUELO, 0],
    turno: 0.4,
  },
];

const reloj = (ciclo: number): readonly Solido[] => [
  {
    id: 'reloj',
    pieza: 'reloj',
    forma: 'cilindro',
    en: [0, 0, Z_DEL_RELOJ],
    mide: [4.4, 0.8, 4.4],
    material: 'laca',
  },
  {
    id: 'esfera-del-reloj',
    pieza: 'reloj',
    forma: 'cilindro',
    en: [0, 0.8, Z_DEL_RELOJ],
    mide: [3.8, 0.1, 3.8],
    material: 'papel',
    aparte: [0, 0.6, 0],
    turno: 0.95,
    impresos: [...enLetra('ciclo', 0.6, [0, -0.95]), ...enCodigo(String(ciclo), 1.7, [0, 0.4])],
  },
];

const tarjetas = ({ instrucciones }: Momento): readonly Solido[] =>
  instrucciones.flatMap(({ id, texto, puesto, equipaje }): readonly Solido[] => {
    const comun = { pieza: 'instruccion', material: 'papel', forma: 'caja' } as const;
    const tarjeta: Solido = {
      ...comun,
      id,
      en: [xDe(puesto), SUELO, CARRIL],
      mide: [8.3, 0.18, 3.4],
      tono: 0.4,
      aparte: [0, 1, 0],
      turno: 0.75,
      impresos: enCodigo(texto, 0.66, [0, equipaje === undefined ? 0 : -0.9]),
    };
    if (equipaje === undefined) return [tarjeta];
    return [
      tarjeta,
      {
        ...comun,
        id: `equipaje-de-${id}`,
        en: [xDe(puesto), SUELO + 0.18, CARRIL + 0.75],
        mide: [7.8, 0.14, 1.5],
        tono: -0.35,
        // Sube y se adelanta lo mismo: así no tapa el texto de la instrucción.
        aparte: [0, 2.6, 1.6],
        turno: 0.78,
        impresos: enCodigo(equipaje, 0.56),
      },
    ];
  });

/** La pieza de la que se habla lleva la luz entera, y las que ya se han visto, un rastro. */
function luces({ recorrido, paso }: Estado): ReadonlyMap<string, number> {
  const pasos = lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? [];
  const vistos = paso === null ? [] : pasos.slice(0, paso + 1);
  return new Map(vistos.map(({ pieza }, lugar) => [pieza, lugar === paso ? 1 : 0.1]));
}

const QUIETOS: readonly Solido[] = [...LOSAS, ...ARCOS, ...MEMORIAS, ...DETECTOR, ALU, ...ESCRIBIR];

export function montaje(estado: Estado): Montaje {
  const momento = momentoDe(estado);
  const luz = luces(estado);
  const conLuz = (solido: Solido): Solido => {
    const cuanta = solido.pieza === undefined ? undefined : luz.get(solido.pieza);
    return cuanta === undefined ? solido : { ...solido, luz: Math.max(cuanta, solido.luz ?? 0) };
  };
  const solidos = [
    ...QUIETOS,
    ...reloj(cicloDe(estado)),
    ...buscar(momento),
    ...banco(momento),
    ...burbujas(momento),
    ...selectores(momento),
    ...atajos(momento),
    ...tarjetas(momento),
  ];
  return {
    metros: 0.01,
    pose: { mira: [-0.5, 0.5, 3], distancia: 96, grados: -12, altura: 46 },
    solidos: solidos.map(conLuz),
  };
}
