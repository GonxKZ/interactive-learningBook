/**
 * `fisica.o` entero en una tira, a escala: cada sección empieza donde empieza en el archivo y mide lo que mide. De las
 * que hay que leer sale un pliego de papel que las amplía, con los cuatro huecos del código vacíos de verdad. Delante,
 * lo que dice la cabecera y el sitio de `.bss`, que no ocupa ni un byte de la tira.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Camino =
  | 'cabecera-tabla'
  | 'tabla-notas'
  | 'tabla-simbolos'
  | 'tabla-bss'
  | 'nota-hueco'
  | 'nota-simbolo'
  | 'simbolo-nombre'
  | 'simbolo-codigo';
export interface Estado {
  /** Las piezas de las que se habla. */
  readonly mira: readonly string[];
  readonly caminos: readonly Camino[];
  /** El renglón de cada pliego que se está leyendo, por su id. */
  readonly lee?: readonly string[];
  /** El hueco del salto a `hypotf`, con la distancia ya escrita. */
  readonly relleno?: boolean;
}
export const REPOSO: Estado = { mira: [], caminos: ['cabecera-tabla', 'tabla-bss'] };
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'rellenar-un-hueco': [
    { mira: ['cabecera'], caminos: ['cabecera-tabla'] },
    { mira: [], caminos: ['tabla-notas'], lee: ['entrada-3'] },
    { mira: [], caminos: ['nota-hueco', 'nota-simbolo'], lee: ['nota-3'] },
    { mira: [], caminos: ['simbolo-nombre'], lee: ['simbolo-8'] },
    { mira: [], caminos: ['simbolo-nombre'], lee: ['nombre-3'] },
    { mira: [], caminos: ['nota-hueco'], lee: ['orden-3'], relleno: true },
  ],
  'llamar-desde-fuera': [
    { mira: [], caminos: ['tabla-simbolos'], lee: ['entrada-11'] },
    { mira: ['simbolos'], caminos: [] },
    { mira: [], caminos: [], lee: ['nombre-0'] },
    { mira: [], caminos: ['simbolo-codigo'], lee: ['simbolo-5'] },
    { mira: [], caminos: [], lee: ['orden-0'] },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const CLARO = 0.35;
const SUELO = 0.4;
const CUERPO = 1.3;
/** El de los rótulos: tocando una sección se lee el suyo sin tener que acercarse más. */
const DE_ROTULO = 1.65;

/* — La tira, a escala ————————————————————————————————————————————————————————————— */

const LARGO = 47;
const TOTAL = 1600;
const byteX = (n: number): number => (n / TOTAL - 0.5) * LARGO;
const TIRA_Z = 6.6;
const TIRA_FONDO = 2.8;
/** Lo que dice `readelf` de cada sección: dónde empieza y cuánto mide. La tabla va aparte, entrada a entrada. */
const SECCIONES = {
  cabecera: [[0, 64]],
  codigo: [[64, 127]],
  constantes: [[192, 8]],
  marcos: [
    [240, 64],
    [616, 48],
  ],
  simbolos: [[304, 216]],
  notas: [[520, 96]],
  nombres: [[664, 161]],
} as const;
type Seccion = keyof typeof SECCIONES;
const TABLA = { desde: 832, entradas: 12, mide: 64 } as const;
const entradaX = (n: number): number => byteX(TABLA.desde + (n + 0.5) * TABLA.mide);

function tira({ mira, lee = [] }: Estado): readonly Solido[] {
  const mas: Mas = { aparte: [0, 1, 0], turno: 0.1 };
  const trozo = (id: string, pieza: string, desde: number, mide: number, resto: Mas): Solido =>
    caja(
      id,
      pieza,
      [byteX(desde + mide / 2), SUELO, TIRA_Z],
      [(mide / TOTAL) * LARGO - 0.06, 0.9, TIRA_FONDO],
      'papel',
      { ...mas, ...resto },
    );
  return [
    // Los huecos entre dos secciones y las que no se dibujan se ven como el fondo de la tira. No es de ninguna.
    caja('tira', null, [0, 0, TIRA_Z], [LARGO + 0.6, SUELO, TIRA_FONDO + 0.6], 'carton', {
      tono: -0.2,
    }),
    ...Object.entries(SECCIONES).flatMap(([pieza, trozos], i) =>
      trozos.map(([desde, mide]) =>
        trozo(`trozo-${String(desde)}`, pieza, desde, mide, {
          luz: mira.includes(pieza) ? 1 : 0,
          tono: i % 2 === 0 ? 0 : -0.16,
        }),
      ),
    ),
    ...Array.from({ length: TABLA.entradas }, (_, n) =>
      trozo(`entrada-${String(n)}`, 'tabla', TABLA.desde + n * TABLA.mide, TABLA.mide, {
        luz: lee.includes(`entrada-${String(n)}`) || mira.includes('tabla') ? 1 : 0,
        tono: n % 2 === 0 ? CLARO : 0,
        impresos: [letra(String(n), CUERPO)],
      }),
    ),
  ];
}

/* — Los pliegos ——————————————————————————————————————————————————————————————————— */

interface Renglon {
  readonly id: string;
  readonly pieza: string;
  readonly texto: string;
  /** Los cuatro bytes a cero, que son un hueco en el papel. */
  readonly hueco?: boolean;
}
interface Pliego {
  readonly pieza: Seccion;
  readonly rotulo: string;
  readonly ancho: number;
  readonly renglones: readonly Renglon[];
}
const renglones = (pieza: string, id: string, textos: readonly string[]): readonly Renglon[] =>
  textos.map((texto, i) => ({ id: `${id}-${String(i)}`, pieza, texto }));
const PLIEGOS: readonly Pliego[] = [
  {
    pieza: 'codigo',
    rotulo: '.text',
    ancho: 13.2,
    renglones: [
      { id: 'orden-0', pieza: 'codigo/avanza', texto: 'f3 0f 10 0d', hueco: true },
      { id: 'orden-1', pieza: 'codigo/avanza', texto: 'f3 0f 59 0d', hueco: true },
      { id: 'orden-2', pieza: 'codigo/avanza', texto: 'ff 05', hueco: true },
      { id: 'orden-3', pieza: 'codigo/rapidez', texto: 'e9', hueco: true },
    ],
  },
  {
    pieza: 'constantes',
    rotulo: '.rodata',
    ancho: 6.6,
    renglones: renglones('constantes', 'constante', ['−9,8', '−0,9']),
  },
  {
    pieza: 'simbolos',
    rotulo: '.symtab',
    ancho: 9.4,
    renglones: [
      { id: 'simbolo-5', pieza: 'simbolos/definidos', texto: '5 .text 0' },
      { id: 'simbolo-6', pieza: 'simbolos/definidos', texto: '6 .bss 0' },
      { id: 'simbolo-7', pieza: 'simbolos/definidos', texto: '7 .text 70' },
      { id: 'simbolo-8', pieza: 'simbolos/hypotf', texto: '8 0 0' },
    ],
  },
  {
    pieza: 'notas',
    rotulo: '.rela',
    ancho: 6.2,
    renglones: renglones('notas', 'nota', ['0a 3', '4e 4', '5c 6', '7b 8']),
  },
  {
    pieza: 'nombres',
    rotulo: '.strtab',
    ancho: 9.8,
    renglones: renglones('nombres', 'nombre', ['avanza', 'pasos_dados', 'rapidez', 'hypotf']),
  },
];
const ENTRE_PLIEGOS = 0.55;
const ANCHO_DE_TODOS =
  PLIEGOS.reduce((suma, { ancho }) => suma + ancho, 0) + ENTRE_PLIEGOS * (PLIEGOS.length - 1);
const ROTULO_Z = -7.15;
const RENGLON = 2.05;
const renglonZ = (i: number): number => ROTULO_Z + 0.5 + (i + 1) * RENGLON;
const FRENTE = renglonZ(3) + 1.25;

const pliegoX = (cual: Seccion): number => {
  let desde = -ANCHO_DE_TODOS / 2;
  for (const { pieza, ancho } of PLIEGOS) {
    if (pieza === cual) return desde + ancho / 2;
    desde += ancho + ENTRE_PLIEGOS;
  }
  return 0;
};
/** Un vasito por byte, aquí y en `.bss`. */
const BYTES = [0, 1, 2, 3] as const;
const HUECO = 3.4;
const huecoX = (ancho: number): number => ancho / 2 - HUECO / 2 - 0.35;

function pliegos({ mira, lee = [], relleno = false }: Estado): readonly Solido[] {
  return PLIEGOS.flatMap(({ pieza, rotulo, ancho, renglones: suyos }, turno): readonly Solido[] => {
    const x = pliegoX(pieza);
    const mas: Mas = { aparte: [0, 1.4, 0], turno: 0.3 + turno * 0.1 };
    const luz = mira.includes(pieza) ? 0.5 : 0;
    return [
      caja(
        `pliego-${pieza}`,
        pieza,
        [x, 0, (ROTULO_Z - 1.35 + FRENTE) / 2],
        [ancho, SUELO, FRENTE - ROTULO_Z + 1.35],
        'carton',
        { luz: luz * 0.6 },
      ),
      caja(`rotulo-${pieza}`, pieza, [x, SUELO, ROTULO_Z], [ancho - 0.5, 0.12, 2.1], 'carton', {
        ...mas,
        tono: CLARO,
        luz,
        impresos: [letra(rotulo, DE_ROTULO)],
      }),
      ...suyos.flatMap(({ id, pieza: deQuien, texto, hueco = false }, i): readonly Solido[] => {
        const luce = lee.includes(id) ? 1 : luz;
        const mide = hueco ? ancho - HUECO - 1.2 : ancho - 0.6;
        const z = renglonZ(i);
        // `rapidez` es otra función: su renglón va algo más grueso.
        const alto = deQuien === 'codigo/rapidez' ? 0.75 : 0.5;
        return [
          caja(id, deQuien, [x - (ancho - 0.6 - mide) / 2, SUELO, z], [mide, alto, RENGLON - 0.16], 'papel', {
            ...mas,
            luz: luce,
            impresos: [letra(texto, CUERPO)],
          }),
          ...(hueco
            ? BYTES.map(
                (byte) =>
                  ({
                    id: `hueco-${String(i)}-${String(byte)}`,
                    pieza: deQuien,
                    forma: 'vaso',
                    en: [x + huecoX(ancho) + (byte - 1.5) * (HUECO / 4), SUELO, z],
                    mide: [HUECO / 4 - 0.06, alto, 1.3],
                    pared: 0.09,
                    lleno: relleno && i === 3 ? 1 : 0,
                    material: 'papel',
                    ...mas,
                    luz: luce,
                  }) satisfies Solido,
              )
            : []),
        ];
      }),
    ];
  });
}

/** Lo que tapa la tira por detrás. Ahí el papel ya va derecho, y no asoma por encima de las secciones de al lado. */
const TAPADO = 0.8;
/** De cada sección que se amplía, el papel que va de su sitio en la tira a su pliego. */
const lupas = ({ mira }: Estado): readonly Solido[] =>
  PLIEGOS.map(({ pieza, ancho }) => {
    const x = pliegoX(pieza);
    const [[desde, mide]] = SECCIONES[pieza];
    const de = byteX(desde);
    const a = Math.max(byteX(desde + mide) - 0.06, de + 0.2);
    const fondo = TIRA_Z - TIRA_FONDO / 2 - 0.3;
    return {
      id: `lupa-${pieza}`,
      pieza,
      forma: 'hoja',
      en: [0, 0, 0],
      hoja: {
        contorno: [
          [x - ancho / 2, FRENTE],
          [x + ancho / 2, FRENTE],
          [a, fondo - TAPADO],
          [a, fondo],
          [de, fondo],
          [de, fondo - TAPADO],
        ],
      },
      grosor: 0.08,
      material: 'papel',
      tono: -0.2,
      luz: mira.includes(pieza) ? 0.4 : 0,
    } satisfies Solido;
  });

/* — Delante de la tira ———————————————————————————————————————————————————————————— */

const DELANTE_Z = 11;
const BSS_X = entradaX(5);

function delante({ mira }: Estado): readonly Solido[] {
  const mas: Mas = { aparte: [0, 1, 0.6], turno: 0.8 };
  return [
    tarjeta(
      'cabecera',
      'cabecera',
      [byteX(32) + 5.6, SUELO, DELANTE_Z],
      { renglones: ['ELF, tabla en 832'], cuerpo: CUERPO, fondo: 2.3, grosor: 0.5 },
      { ...mas, luz: mira.includes('cabecera') ? 1 : 0 },
    ),
    tarjeta(
      'bss',
      'variables',
      [BSS_X - 3.6, SUELO, DELANTE_Z],
      { renglones: ['.bss'], cuerpo: CUERPO, fondo: 2.3, grosor: 0.5, ancho: 5 },
      { ...mas, luz: mira.includes('variables') ? 1 : 0 },
    ),
    // Los cuatro bytes de `pasos_dados`. No están en la tira: solo está apuntado que harán falta.
    ...BYTES.map(
      (byte) =>
        ({
          id: `reservado-${String(byte)}`,
          pieza: 'variables',
          forma: 'vaso',
          en: [BSS_X - 0.2 + byte * (HUECO / 4 + 0.15), SUELO, DELANTE_Z],
          mide: [HUECO / 4, 0.6, 1.5],
          pared: 0.09,
          lleno: 0,
          material: 'papel',
          ...mas,
        }) satisfies Solido,
    ),
  ];
}

/* — Quién señala a quién ——————————————————————————————————————————————————————————— */

/** Un punto en el filo de un renglón, delante o detrás de él: por ahí los hilos no pasan por encima de ninguna letra. */
const alFilo = (cual: Seccion, corre: number, i: number, lado: -1 | 1): V3 => [
  pliegoX(cual) + corre,
  SUELO + (lado === 1 ? 0.14 : 0.45),
  renglonZ(i) + (lado === 1 ? 1.1 : -0.95),
];

function flechas({ caminos, mira, lee = [] }: Estado): readonly Solido[] {
  const luz = mira.length + lee.length > 0 ? 1 : 0;
  const una = (id: string, camino: Camino, pieza: string, de: V3, a: V3, arco: number): readonly Solido[] => {
    const tendida = caminos.includes(camino);
    return flecha(id, pieza, de, a, { arco, radio: 0.12, tendida }, { luz: tendida ? luz : 0 });
  };
  const deLaTabla = (n: number, cual: Seccion): readonly [V3, V3] => [
    [entradaX(n), SUELO + 0.9, TIRA_Z - 1.1],
    [pliegoX(cual) + 1.4, SUELO + 0.1, FRENTE - 0.15],
  ];
  return [
    ...una(
      'cabecera-a-la-tabla',
      'cabecera-tabla',
      'cabecera',
      [byteX(32) + 11.2, SUELO + 0.5, DELANTE_Z - 0.5],
      [entradaX(0), SUELO + 0.9, TIRA_Z + 1],
      1,
    ),
    ...una(
      'tabla-a-bss',
      'tabla-bss',
      'tabla',
      [entradaX(5), SUELO + 0.9, TIRA_Z + 1],
      [BSS_X - 0.4, SUELO + 0.5, DELANTE_Z - 0.9],
      0.6,
    ),
    ...una('tabla-a-las-notas', 'tabla-notas', 'tabla', ...deLaTabla(3, 'notas'), 1.2),
    ...una('tabla-a-los-simbolos', 'tabla-simbolos', 'tabla', ...deLaTabla(11, 'simbolos'), 1.6),
    ...una(
      'nota-a-su-hueco',
      'nota-hueco',
      'notas',
      alFilo('notas', -1.6, 3, 1),
      alFilo('codigo', huecoX(13.2), 3, 1),
      0.1,
    ),
    ...una(
      'nota-a-su-simbolo',
      'nota-simbolo',
      'notas',
      // Los dos renglones están uno al lado de otro: basta con salvar los márgenes.
      [pliegoX('notas') - 2.4, SUELO + 0.5, renglonZ(3)],
      [pliegoX('simbolos') + 3.9, SUELO + 0.5, renglonZ(3)],
      0.5,
    ),
    ...una(
      'simbolo-a-su-nombre',
      'simbolo-nombre',
      'simbolos',
      alFilo('simbolos', 2.6, 3, 1),
      alFilo('nombres', -3.4, 3, 1),
      0.1,
    ),
    ...una(
      'simbolo-a-su-codigo',
      'simbolo-codigo',
      'simbolos/definidos',
      alFilo('simbolos', -3.2, 0, -1),
      alFilo('codigo', 2, 0, -1),
      0.4,
    ),
  ];
}

const solidos = (estado: Estado): readonly Solido[] => [
  ...lupas(estado),
  ...tira(estado),
  ...pliegos(estado),
  ...delante(estado),
  ...flechas(estado),
];

const POSE = conCamara(solidos(REPOSO), { grados: 0, altura: 56 }).pose;
// La misma en todos los pasos, para que el dibujo no dé saltos.
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: solidos(estado) });
