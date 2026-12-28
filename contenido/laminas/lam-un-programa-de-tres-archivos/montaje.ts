/**
 * Lo tuyo va al fondo, de izquierda a derecha: los tres archivos, el compilador y los dos objetos. A la derecha todo
 * entra en el enlazador, y de él sale hacia la izquierda el ejecutable. Lo del sistema está delante. Lo que un archivo
 * pide y no tiene son cuatro vasitos vacíos, uno por cada byte a cero. En el ejecutable están los mismos, llenos.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** Las piezas y los renglones de los que se habla. */
  readonly mira: readonly string[];
  /** Los hilos que se encienden. Los que no están siempre, además, solo se tienden entonces. */
  readonly caminos?: readonly string[];
}
export const REPOSO: Estado = { mira: [] };
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  avanza: [
    { mira: ['presenta-avanza'] },
    { mira: ['llama-avanza'], caminos: ['llama-a-su-presentacion'] },
    { mira: ['falta-avanza'] },
    { mira: ['define-avanza', 'falta-avanza'], caminos: ['mismo-nombre'] },
    { mira: ['enlazador'], caminos: ['entra-principal', 'entra-fisica', 'sale-de-ld'] },
    { mira: ['llamada', 'copia-avanza'], caminos: ['trescientos-bytes'] },
  ],
  hypotf: [
    { mira: ['llama-hypotf'] },
    { mira: ['falta-hypotf'] },
    { mira: ['enlazador', 'parada-hypotf'], caminos: ['sale-de-ld'] },
    { mira: ['necesita-libm'] },
    { mira: ['cargador', 'necesita-libm'], caminos: ['lee-lo-que-falta'] },
    { mira: ['libm', 'parada-hypotf'], caminos: ['llega-a-hypotf'] },
  ],
  'pasos-dados': [
    { mira: ['presenta-pasos_dados'] },
    { mira: ['falta-pasos_dados'] },
    { mira: ['define-pasos_dados', 'falta-pasos_dados'], caminos: ['misma-variable'] },
    { mira: ['enlazador'], caminos: ['entra-principal', 'entra-fisica'] },
    { mira: ['lectura'] },
  ],
  'lo-que-desaparece': [
    { mira: ['gravedad'] },
    { mira: ['particula'] },
    { mira: ['rebote'] },
    { mira: ['objeto-fisica', 'define-avanza', 'define-rapidez', 'define-pasos_dados', 'falta-hypotf'] },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const CLARO = 0.35;
const SUELO = 0.4;
const CUERPO = 1.3;
/** El de los programas y las bibliotecas, que son bloques sueltos. */
const DE_BLOQUE = 1.5;
const RENGLON = 1.78;

/* — Las mesas: un cartón con su título y sus renglones ———————————————————————————— */

interface Renglon {
  readonly id: string;
  readonly pieza: string;
  readonly texto: string;
  /** Los cuatro bytes del final, donde va una dirección. Vacíos, son un hueco. */
  readonly bytes?: Bytes;
}
type Bytes = readonly [string, string, string, string];
const SIN_RELLENAR: Bytes = ['', '', '', ''];
interface Mesa {
  readonly pieza: string;
  readonly titulo: string;
  /** Su esquina de detrás, a la izquierda. */
  readonly en: readonly [x: number, z: number];
  /** Los renglones que ocupa, sin contar el título. */
  readonly filas: number;
  readonly columnas: readonly { readonly ancho: number; readonly renglones: readonly (Renglon | null)[] }[];
}

const DETRAS = -12.4;
const fondoDe = (filas: number): number => (filas + 1) * RENGLON + 0.35;
const ENTRE = 0.6;
const EXE_Z = 2.3;
const OBJETOS_X = 9.4;
const SEGUNDO = DETRAS + fondoDe(3) + ENTRE;

const CABECERA: Mesa = {
  pieza: 'cabecera',
  titulo: 'particulas.h',
  en: [-23.3, DETRAS],
  filas: 6,
  columnas: [
    {
      ancho: 10.6,
      renglones: [
        { id: 'gravedad', pieza: 'cabecera/gravedad', texto: 'GRAVEDAD' },
        { id: 'particula', pieza: 'cabecera/particula', texto: 'particula' },
        // Aquí van sus 28 bytes.
        null,
        { id: 'presenta-avanza', pieza: 'cabecera/presentaciones', texto: 'avanza' },
        { id: 'presenta-rapidez', pieza: 'cabecera/presentaciones', texto: 'rapidez' },
        { id: 'presenta-pasos_dados', pieza: 'cabecera/presentaciones', texto: 'pasos_dados' },
      ],
    },
  ],
};
const PRINCIPAL: Mesa = {
  pieza: 'principal',
  titulo: 'principal.c',
  en: [-11.1, DETRAS],
  filas: 3,
  columnas: [
    {
      ancho: 9.8,
      renglones: [
        { id: 'llama-avanza', pieza: 'principal', texto: 'avanza();' },
        { id: 'llama-printf', pieza: 'principal', texto: 'printf();' },
        { id: 'usa-pasos', pieza: 'principal', texto: 'pasos_dados' },
      ],
    },
  ],
};
const FISICA: Mesa = {
  pieza: 'fisica',
  titulo: 'fisica.c',
  en: [-11.1, SEGUNDO],
  filas: 2,
  columnas: [
    {
      ancho: 9.8,
      renglones: [
        { id: 'rebote', pieza: 'fisica/rebote', texto: 'rebote 0.9' },
        { id: 'llama-hypotf', pieza: 'fisica', texto: 'hypotf();' },
      ],
    },
  ],
};
const OBJETO_PRINCIPAL: Mesa = {
  pieza: 'objeto-principal',
  titulo: 'principal.o',
  en: [OBJETOS_X, DETRAS],
  filas: 3,
  columnas: [
    {
      ancho: 13,
      renglones: [
        { id: 'falta-printf', pieza: 'objeto-principal/falta-printf', texto: 'printf', bytes: SIN_RELLENAR },
        { id: 'falta-avanza', pieza: 'objeto-principal/falta-avanza', texto: 'avanza', bytes: SIN_RELLENAR },
        {
          id: 'falta-pasos_dados',
          pieza: 'objeto-principal/falta-pasos',
          texto: 'pasos_dados',
          bytes: SIN_RELLENAR,
        },
      ],
    },
  ],
};
const OBJETO_FISICA: Mesa = {
  pieza: 'objeto-fisica',
  titulo: 'fisica.o',
  en: [OBJETOS_X, SEGUNDO],
  filas: 4,
  columnas: [
    {
      ancho: 13,
      renglones: [
        { id: 'define-avanza', pieza: 'objeto-fisica/avanza', texto: 'avanza' },
        { id: 'define-pasos_dados', pieza: 'objeto-fisica/pasos', texto: 'pasos_dados' },
        { id: 'define-rapidez', pieza: 'objeto-fisica', texto: 'rapidez' },
        { id: 'falta-hypotf', pieza: 'objeto-fisica/falta-hypotf', texto: 'hypotf', bytes: SIN_RELLENAR },
      ],
    },
  ],
};
/** Las paradas quedan del lado de `ld`, que las construye, y las bibliotecas que faltan, del lado del cargador. */
const EJECUTABLE: Mesa = {
  pieza: 'ejecutable',
  titulo: 'particulas',
  en: [-23.3, EXE_Z],
  filas: 3,
  columnas: [
    {
      ancho: 9.2,
      renglones: [
        { id: 'necesita-libm', pieza: 'ejecutable/necesita', texto: 'libm.so.6' },
        { id: 'necesita-libc', pieza: 'ejecutable/necesita', texto: 'libc.so.6' },
      ],
    },
    {
      ancho: 12.6,
      renglones: [
        { id: 'llamada', pieza: 'ejecutable/llamada', texto: 'e8', bytes: ['2c', '01', '00', '00'] },
        { id: 'copia-avanza', pieza: 'ejecutable/avanza', texto: '12b0 avanza' },
        { id: 'lectura', pieza: 'ejecutable/lectura', texto: '48 8d 05', bytes: ['94', '2d', '00', '00'] },
      ],
    },
    {
      ancho: 7,
      renglones: [
        { id: 'parada-printf', pieza: 'ejecutable/paradas', texto: 'printf' },
        { id: 'parada-hypotf', pieza: 'ejecutable/paradas', texto: 'hypotf' },
      ],
    },
  ],
};
const MESAS = [CABECERA, PRINCIPAL, FISICA, OBJETO_PRINCIPAL, OBJETO_FISICA, EJECUTABLE] as const;

const anchoDe = ({ columnas }: Mesa): number =>
  columnas.reduce((suma, { ancho }) => suma + ancho, 0) + (columnas.length - 1) * 0.3 + 0.8;
const centroDe = (mesa: Mesa): number => mesa.en[0] + anchoDe(mesa) / 2;
const frenteDe = ({ en, filas }: Mesa): number => en[1] + fondoDe(filas);

const BYTE = 1.35;
const HUECO = 4 * BYTE;
/** Dónde cae cada renglón, por su id: su centro y lo que mide a lo ancho. */
const SITIOS = new Map(
  MESAS.flatMap(({ en: [desde, z], columnas }) =>
    columnas.flatMap(({ ancho, renglones }, columna) => {
      const izquierda =
        desde + 0.4 + columnas.slice(0, columna).reduce((suma, otra) => suma + otra.ancho + 0.3, 0);
      return renglones.flatMap((renglon, fila): readonly [string, { en: V3; mide: number }][] => {
        if (renglon === null) return [];
        const mide = ancho - (renglon.bytes === undefined ? 0 : HUECO + 0.15);
        return [[renglon.id, { en: [izquierda + mide / 2, SUELO, z + (fila + 1.5) * RENGLON + 0.15], mide }]];
      });
    }),
  ),
);
const sitio = (id: string): { readonly en: V3; readonly mide: number } =>
  SITIOS.get(id) ?? { en: [0, 0, 0], mide: 0 };

/** Dónde va cada uno de los cuatro bytes de un renglón, detrás de lo que lleva escrito. */
const bytesX = (id: string, lugar: number): V3 => {
  const { en, mide } = sitio(id);
  return [en[0] + mide / 2 + 0.15 + (lugar + 0.5) * BYTE, SUELO, en[2]];
};

/** Un byte de una dirección: un vasito vacío o, si ya se sabe, lleno y con lo que vale. */
function vasito(id: string, pieza: string, dice: string, en: V3, mas: Mas): readonly Solido[] {
  const [x, y, z] = en;
  return [
    {
      id,
      pieza,
      forma: 'vaso',
      en,
      mide: [BYTE - 0.06, 0.5, 1.45],
      pared: 0.09,
      lleno: dice === '' ? 0 : 1,
      material: 'papel',
      ...mas,
    },
    ...(dice === ''
      ? []
      : [
          caja(`${id}/dice`, pieza, [x, y + 0.5, z], [BYTE - 0.16, 0.06, 1.3], 'papel', {
            ...mas,
            impresos: [letra(dice, 1.15)],
          }),
        ]),
  ];
}

function mesas({ mira }: Estado): readonly Solido[] {
  return MESAS.flatMap((mesa, turno) => {
    const { pieza, titulo, en, filas, columnas } = mesa;
    const [x, ancho, fondo] = [centroDe(mesa), anchoDe(mesa), fondoDe(filas)];
    const mas: Mas = { aparte: [0, 1.1, 0], turno: turno * 0.12 };
    const luz = mira.includes(pieza) ? 0.6 : 0;
    return [
      caja(`mesa-${pieza}`, pieza, [x, 0, en[1] + fondo / 2], [ancho, SUELO, fondo], 'carton', { luz }),
      caja(
        `titulo-${pieza}`,
        pieza,
        [x, SUELO, en[1] + RENGLON / 2 + 0.1],
        [ancho - 0.8, 0.12, 1.6],
        'carton',
        { ...mas, tono: CLARO, luz, impresos: [letra(titulo, CUERPO)] },
      ),
      ...columnas.flatMap(({ renglones }) =>
        renglones.flatMap((renglon): readonly Solido[] => {
          if (renglon === null) return [];
          const { id, pieza: deQuien, texto, bytes = [] } = renglon;
          const { en: donde, mide } = sitio(id);
          const luce = mira.includes(id) ? 1 : 0;
          return [
            caja(id, deQuien, donde, [mide, 0.5, RENGLON - 0.12], 'papel', {
              ...mas,
              luz: luce,
              impresos: [letra(texto, CUERPO)],
            }),
            ...bytes.flatMap((byte, lugar) =>
              vasito(`${id}-${String(lugar)}`, deQuien, byte, bytesX(id, lugar), { ...mas, luz: luce }),
            ),
          ];
        }),
      ),
    ];
  });
}

/** Los 28 bytes de la `struct`, a escala, con los tres que quedan vacíos detrás de `viva`. */
function particula({ mira }: Estado): readonly Solido[] {
  const { en, mide } = sitio('particula');
  const byte = (mide - 0.2) / 28;
  const luz = mira.includes('particula') ? 0.7 : 0;
  return [0, 4, 8, 12, 16, 20, 24].map((desde, i) => {
    const largo = desde === 20 ? 1 : 4;
    return caja(
      `campo-${String(desde)}`,
      'cabecera/particula',
      [en[0] - mide / 2 + 0.1 + (desde + largo / 2) * byte, SUELO, en[2] + RENGLON * 0.95],
      [largo * byte - 0.06, 0.45, 1.2],
      'papel',
      { luz, tono: i % 2 === 0 ? 0 : -0.16, aparte: [0, 1.1, 0], turno: 0 },
    );
  });
}

/* — Los programas ——————————————————————————————————————————————————————————————— */

const CLANG_X = (centroDe(FISICA) + anchoDe(FISICA) / 2 + OBJETOS_X) / 2;
const CLANG_Z = [
  (DETRAS + frenteDe(PRINCIPAL)) / 2,
  (SEGUNDO + (frenteDe(FISICA) + frenteDe(OBJETO_FISICA)) / 2) / 2,
] as const;
/** Lejos de `fisica.o`, para que se vea la flecha que entra. */
const LD: V3 = [19.5, 0, frenteDe(OBJETO_FISICA) + 3.3];
const ALTO_DE_LD = 1.4;
const ARRANQUE: V3 = [19.5, 0, LD[2] + 3.2];
/** Lo que ya estaba en el sistema, en una fila delante del ejecutable. */
const SISTEMA_Z = frenteDe(EJECUTABLE) + 2;
const CARGADOR: V3 = [sitio('necesita-libm').en[0], 0, SISTEMA_Z];
const LIBC: V3 = [sitio('copia-avanza').en[0], 0, SISTEMA_Z];
const LIBM: V3 = [sitio('parada-hypotf').en[0] - 0.4, 0, SISTEMA_Z];

function programas({ mira }: Estado): readonly Solido[] {
  const mas: Mas = { aparte: [0, 1.4, 0], turno: 0.5 };
  const bloque = (id: string, pieza: string, en: V3, mide: V3, texto: string, resto: Mas = {}): Solido =>
    caja(id, pieza, en, mide, 'papel', {
      ...mas,
      luz: mira.includes(pieza) ? 1 : 0,
      impresos: [letra(texto, DE_BLOQUE)],
      ...resto,
    });
  return [
    // El mismo programa, dos veces: en cada una solo ve un archivo.
    ...CLANG_Z.map((z, i) =>
      bloque(`compilador-${String(i)}`, 'compilador', [CLANG_X, 0, z], [6, 2, 4], 'clang', {
        ejemplar: String(i + 1),
      }),
    ),
    bloque('enlazador', 'enlazador', LD, [8.6, ALTO_DE_LD, 2.8], 'ld'),
    // Cinco objetos que ya venían hechos.
    ...[0, 1, 2, 3, 4].map((i) =>
      bloque(
        `arranque-${String(i)}`,
        'arranque',
        [ARRANQUE[0] + (i % 2) * 0.14, i * 0.28, ARRANQUE[2]],
        [8.2, 0.27, 2.7],
        'arranque',
        { tono: i % 2 === 0 ? 0 : -0.14, ...(i < 4 && { impresos: [] }) },
      ),
    ),
    bloque('cargador', 'cargador', CARGADOR, [9.2, 1.4, 2.3], 'cargador'),
    bloque('libc', 'libc', LIBC, [8.4, 0.8, 2.3], 'libc.so.6'),
    bloque('libm', 'libm', LIBM, [8.4, 0.8, 2.3], 'libm.so.6'),
  ];
}

/* — De dónde a dónde ————————————————————————————————————————————————————————————— */

const borde = (id: string, lado: -1 | 1): V3 => {
  const { en, mide } = sitio(id);
  return [en[0] + lado * (mide / 2 - 0.3), en[1] + 0.5, en[2]];
};

/** En el cartón, justo delante de un renglón. */
const delanteDe = (id: string): V3 => {
  const [x, y, z] = sitio(id).en;
  return [x, y, z + 1.25];
};

function flechas({ caminos = [] }: Estado): readonly Solido[] {
  /** Las del camino están siempre. */
  const siempre = (id: string, pieza: string, de: V3, a: V3, arco: number): readonly Solido[] =>
    flecha(id, pieza, de, a, { arco, radio: 0.1 }, { luz: caminos.includes(id) ? 1 : 0 });
  const entonces = (id: string, pieza: string, de: V3, a: V3, arco: number): readonly Solido[] =>
    flecha(
      id,
      pieza,
      de,
      a,
      { arco, radio: 0.12, tendida: caminos.includes(id) },
      { luz: caminos.includes(id) ? 1 : 0 },
    );
  const derecha = (mesa: Mesa): number => mesa.en[0] + anchoDe(mesa);
  return [
    ...CLANG_Z.flatMap((z, i) => {
      const [de, a] = i === 0 ? [PRINCIPAL, OBJETO_PRINCIPAL] : [FISICA, OBJETO_FISICA];
      return [
        ...siempre(`lee-${String(i)}`, de.pieza, [derecha(de) - 0.2, SUELO, z], [CLANG_X - 2.9, 1.2, z], 0.5),
        ...siempre(
          `escribe-${String(i)}`,
          'compilador',
          [CLANG_X + 2.9, 1.2, z],
          [a.en[0] + 0.2, SUELO, z],
          0.5,
        ),
      ];
    }),
    // El de detrás baja por fuera del otro. Es largo, y va con `ld` para que `principal.o` se pueda mirar de cerca.
    ...siempre(
      'entra-principal',
      'enlazador',
      [derecha(OBJETO_PRINCIPAL) - 0.2, SUELO, frenteDe(OBJETO_PRINCIPAL) - 0.6],
      [derecha(OBJETO_FISICA) + 0.3, ALTO_DE_LD, LD[2] - 1.1],
      0.3,
    ),
    ...siempre(
      'entra-fisica',
      'objeto-fisica',
      [LD[0] - 1, SUELO, frenteDe(OBJETO_FISICA) - 0.1],
      [LD[0] - 1, ALTO_DE_LD, LD[2] - 1.1],
      0.5,
    ),
    ...siempre(
      'entra-arranque',
      'arranque',
      [LD[0] - 3.6, 1.4, ARRANQUE[2] - 1.1],
      [LD[0] - 3.6, ALTO_DE_LD, LD[2] + 1.1],
      0.4,
    ),
    ...siempre(
      'sale-de-ld',
      'enlazador',
      [LD[0] - 4.2, 0.9, LD[2]],
      [derecha(EJECUTABLE) - 0.2, SUELO, LD[2]],
      0.5,
    ),
    ...siempre(
      'lee-lo-que-falta',
      'cargador',
      [CARGADOR[0], 1.4, CARGADOR[2] - 1],
      delanteDe('necesita-libc'),
      0.5,
    ),
    ...entonces(
      'llama-a-su-presentacion',
      'principal',
      borde('llama-avanza', -1),
      borde('presenta-avanza', 1),
      0.8,
    ),
    ...entonces(
      'mismo-nombre',
      'objeto-principal/falta-avanza',
      borde('falta-avanza', -1),
      borde('define-avanza', -1),
      1.2,
    ),
    ...entonces(
      'misma-variable',
      'objeto-principal/falta-pasos',
      borde('falta-pasos_dados', -1),
      borde('define-pasos_dados', -1),
      1.2,
    ),
    ...entonces(
      'trescientos-bytes',
      'ejecutable/llamada',
      // Desde el último de los cuatro bytes, por fuera de sus números.
      [bytesX('llamada', 3)[0] + BYTE / 2, SUELO + 0.5, sitio('llamada').en[2]],
      borde('copia-avanza', 1),
      0.8,
    ),
    // La casilla de la parada acaba llevando ahí.
    ...entonces(
      'llega-a-hypotf',
      'ejecutable/paradas',
      delanteDe('parada-hypotf'),
      [sitio('parada-hypotf').en[0], 0.8, LIBM[2] - 0.9],
      0.7,
    ),
  ];
}

const solidos = (estado: Estado): readonly Solido[] => [
  ...mesas(estado),
  ...particula(estado),
  ...programas(estado),
  ...flechas(estado),
];

const POSE = conCamara(solidos(REPOSO), { grados: 0, altura: 58 }).pose;
// La misma en todos los pasos, para que el dibujo no dé saltos.
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: solidos(estado) });
