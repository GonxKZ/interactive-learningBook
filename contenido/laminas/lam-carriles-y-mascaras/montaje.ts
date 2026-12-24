/**
 * La memoria está escrita en renglones de dieciséis, que es lo que se hace en una vuelta, así que cada número tiene
 * delante el carril que le toca. Entre la memoria y el registro hay una barrera por carril, que es la máscara: donde hay
 * un 1 está bajada y el número pasa, y donde hay un 0 no pasa nadie. El registro es una escalera, porque `xmm0` es un
 * trozo de `ymm0`, y `ymm0`, un trozo de `zmm0`.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const CARRILES = 16;
/** Veinte `float`: dieciséis en la vuelta de antes y cuatro que sobran. */
const NUMEROS = 20;
const SOBRAN = NUMEROS - CARRILES;

type Encendido = 'los-que-sobran' | 'mascara' | 'ceros' | 'sumador' | 'xmm0' | 'ymm0' | 'zmm0' | 'v0' | null;

export interface Estado {
  /** Si la máscara tiene ya sus unos y sus ceros. */
  readonly mascara: boolean;
  /** Dónde están los cuatro números que sobran: solo en la memoria, ya en el registro o dentro del sumador. */
  readonly numeros: 'memoria' | 'registro' | 'sumador';
  readonly enciende: Encendido;
}

export const REPOSO: Estado = { mascara: true, numeros: 'registro', enciende: null };

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'la-ultima-vuelta': [
    { mascara: false, numeros: 'memoria', enciende: 'los-que-sobran' },
    { mascara: true, numeros: 'memoria', enciende: 'mascara' },
    { mascara: true, numeros: 'registro', enciende: 'xmm0' },
    { mascara: true, numeros: 'sumador', enciende: 'sumador' },
    { mascara: true, numeros: 'registro', enciende: 'ceros' },
  ],
  'tres-nombres': (['xmm0', 'ymm0', 'zmm0', 'v0'] as const).map((enciende): Estado => ({
    ...REPOSO,
    enciende,
  })),
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const PASO = 1.6;
const LADO = 1.45;
const IZQUIERDA = -21;
/** El centro del carril: el 0 está a la izquierda, delante del primer número que sobra. */
const enX = (carril: number): number => IZQUIERDA + (carril + 0.5) * PASO;
const Z = { antes: -8.6, ahora: -6.6, mascara: -3.6, registro: -0.6, sumador: 8 } as const;
const SUELO = 0.4;

const celda = (
  id: string,
  pieza: string | null,
  en: V3,
  texto: string,
  material: Material = 'papel',
  mas: Mas = {},
): Solido =>
  caja(id, pieza, en, [LADO, 0.5, LADO], material, {
    impresos: texto === '' ? [] : [letra(texto, 1)],
    ...mas,
  });

const luzSi = (enciende: Encendido, ...cuales: readonly Encendido[]): number =>
  cuales.includes(enciende) ? 1 : 0;

function memoria({ enciende }: Estado): readonly Solido[] {
  const subir = { aparte: [0, 1.4, -1.6], turno: 0 } as const;
  return [
    caja(
      'memoria',
      'array',
      [enX(7.5), 0, (Z.antes + Z.ahora) / 2],
      [CARRILES * PASO + 0.8, SUELO, 4.6],
      'carton',
      subir,
    ),
    ...Array.from({ length: CARRILES }, (_, i) =>
      celda(`antes-${String(i)}`, 'array/primera-vuelta', [enX(i), SUELO, Z.antes], String(i), 'papel', {
        ...subir,
        tono: -0.35,
      }),
    ),
    ...Array.from({ length: SOBRAN }, (_, i) =>
      celda(
        `sobra-${String(i)}`,
        'array/los-que-sobran',
        [enX(i), SUELO, Z.ahora],
        String(CARRILES + i),
        'papel',
        { ...subir, luz: luzSi(enciende, 'los-que-sobran') },
      ),
    ),
    // Lo que hay detrás del array, que es de otro.
    ...Array.from({ length: CARRILES - SOBRAN }, (_, i) =>
      celda(`ajeno-${String(i)}`, 'array', [enX(SOBRAN + i), SUELO, Z.ahora], '', 'plastico', {
        ...subir,
        tono: 0.1,
      }),
    ),
  ];
}

/** Una barrera por carril. Sin máscara todavía, todas están bajadas y sin número. */
function mascara({ mascara: puesta, enciende }: Estado): readonly Solido[] {
  return [
    caja('riel', 'mascara', [enX(7.5), 0, Z.mascara], [CARRILES * PASO + 0.8, SUELO, 1.9], 'carton'),
    ...Array.from({ length: CARRILES }, (_, i): Solido => {
      const pasa = i < SOBRAN;
      const cierra = puesta && !pasa;
      return caja(
        `barrera-${String(i)}`,
        pasa ? 'mascara/unos' : 'mascara/ceros',
        // Levantada queda un poco echada hacia atrás, para que se lea desde arriba.
        [enX(i), cierra ? SUELO + (LADO / 2) * Math.sin(Math.PI / 3) : SUELO, Z.mascara],
        [LADO, 0.3, LADO],
        cierra ? 'laca' : 'oro',
        {
          giro: [cierra ? 60 : 0, 0, 0],
          luz: luzSi(enciende, 'mascara', pasa ? null : 'ceros') * (puesta ? 1 : 0),
          impresos: puesta ? [letra(pasa ? '1' : '0', 1.3, [0, 0], cierra ? { tinta: 'claro' } : {})] : [],
          aparte: [0, 1.4, 0],
          turno: 0.3,
        },
      );
    }),
  ];
}

/** Cada nombre es un escalón más ancho, y asoma por delante con lo que mide. */
const ESCALONES = [
  { id: 'zmm0', pieza: 'zmm0', carriles: 16, bits: '512 bits', alto: 0.4, asoma: 5.2, material: 'aluminio' },
  { id: 'ymm0', pieza: 'zmm0/ymm0', carriles: 8, bits: '256', alto: 0.8, asoma: 3.6, material: 'estaño' },
  { id: 'xmm0', pieza: 'zmm0/ymm0/xmm0', carriles: 4, bits: '128', alto: 1.2, asoma: 2, material: 'cobre' },
] as const;

function registro({ numeros, enciende }: Estado): readonly Solido[] {
  const detras = Z.registro - 1.1;
  return [
    ...ESCALONES.map(({ id, pieza, carriles, bits, alto, asoma, material }, i) => {
      const ancho = carriles * PASO + 0.16;
      const fondo = asoma + 1.4;
      return caja(
        `escalon-${id}`,
        pieza,
        [IZQUIERDA + (carriles * PASO) / 2, alto - 0.4, detras + fondo / 2],
        [ancho, 0.4, fondo],
        material,
        {
          luz: luzSi(enciende, id),
          impresos: [letra(`${id}  ${bits}`, 0.95, [0, fondo / 2 - 0.8])],
          aparte: [0, i * 1.3, i * 1.1],
          turno: 0.6,
        },
      );
    }),
    ...Array.from({ length: CARRILES }, (_, i) => {
      const escalon = i < 4 ? 2 : i < 8 ? 1 : 0;
      return caja(
        `carril-${String(i)}`,
        i === 0 ? 'zmm0/ymm0/xmm0/carril' : (ESCALONES[escalon]?.pieza ?? 'zmm0'),
        [enX(i), 0.4 * (escalon + 1), Z.registro],
        [LADO, 0.12, LADO],
        'papel',
        {
          tono: i % 2 === 0 ? 0 : -0.12,
          luz: luzSi(enciende, 'xmm0') * (i < 4 ? 0.4 : 0),
          // Al sumarlos se copian: el registro no se queda vacío.
          impresos: numeros === 'sumador' && i < SOBRAN ? [letra(String(CARRILES + i), 0.85)] : [],
          aparte: [0, escalon * 1.3, escalon * 1.1],
          turno: 0.6,
        },
      );
    }),
    // Los cuatro que sobran: van de la memoria al registro, y del registro a sumarse.
    ...Array.from({ length: SOBRAN }, (_, i): Solido => {
      // Mientras no se lee, la copia está escondida dentro de su casilla, y al leerse sale de ella.
      const enCamino = numeros === 'memoria';
      const sitios: Readonly<Record<Estado['numeros'], V3>> = {
        memoria: [enX(i), SUELO + 0.05, Z.ahora],
        registro: [enX(i), 1.32, Z.registro],
        sumador: [enX(i), SUELO + 1, Z.sumador - 0.5],
      };
      return caja(
        `numero-${String(i)}`,
        i === 0 ? 'zmm0/ymm0/xmm0/carril' : 'zmm0/ymm0/xmm0',
        sitios[numeros],
        [LADO - 0.2, 0.35, LADO - 0.2],
        'dato',
        {
          luz: enCamino ? 0 : enciende === 'xmm0' || enciende === 'sumador' ? 0.9 : 0.4,
          impresos: enCamino ? [] : [letra(String(CARRILES + i), 0.85)],
          aparte: [0, 3, 2.2],
          turno: 0.6,
        },
      );
    }),
  ];
}

/** Ocho carriles de ancho: al registro entero le hace falta entrar en dos veces. */
function sumador({ enciende, numeros }: Estado): readonly Solido[] {
  const mas = { aparte: [0, 0, 2.4], turno: 0.8 } as const;
  const luz = luzSi(enciende, 'sumador');
  return [
    caja('sumador', 'sumador', [enX(3.5), 0, Z.sumador], [8 * PASO + 0.8, SUELO + 0.5, 4], 'tungsteno', {
      ...mas,
      luz: luz * 0.5,
      impresos: [letra('suma de 256 bits', 1.05, [0, 1.25])],
    }),
    ...Array.from({ length: 8 }, (_, i) =>
      caja(
        `suma-${String(i)}`,
        'sumador',
        [enX(i), SUELO + 0.5, Z.sumador - 0.5],
        [LADO, 0.12, LADO],
        'papel',
        { ...mas, luz, impresos: numeros === 'sumador' && i < SOBRAN ? [] : [letra('+', 1.1)] },
      ),
    ),
    ...['1.ª mitad', '2.ª mitad'].map((texto, i) =>
      caja(`mitad-${String(i)}`, 'sumador', [enX(10.2), 0, Z.sumador - 1.2 + i * 3], [6, 0.3, 2.7], 'papel', {
        ...mas,
        luz: i === 0 ? luz : luz * 0.25,
        impresos: [
          letra(texto, 1.05, [0, -0.6], { letra: 'interfaz' }),
          letra(`ciclo ${String(i + 1)}`, 1.05, [0, 0.65], { letra: 'interfaz' }),
        ],
      }),
    ),
  ];
}

const DERECHA = 9;
/** SVE y RISC-V, dibujados con 256 bits: ocho carriles. */
const otroX = (carril: number): number => DERECHA + (carril + 0.5) * PASO;

function otros({ enciende }: Estado): readonly Solido[] {
  const mas = { aparte: [2.4, 0, 0], turno: 0.5 } as const;
  const fila = (
    id: string,
    pieza: string,
    y: number,
    z: number,
    que: (i: number) => { readonly pieza?: string; readonly texto?: string; readonly material?: Material },
  ): readonly Solido[] =>
    Array.from({ length: 8 }, (_, i) => {
      const { pieza: suya = pieza, texto = '', material = 'papel' } = que(i);
      return caja(`${id}-${String(i)}`, suya, [otroX(i), y, z], [LADO, 0.14, LADO], material, {
        ...mas,
        tono: i % 2 === 0 ? 0 : -0.12,
        impresos: texto === '' ? [] : [letra(texto, 0.9)],
      });
    });
  const placa = (
    id: string,
    pieza: string,
    [carriles, alto, z, fondo]: readonly [number, number, number, number],
    texto: string,
    material: Material,
    luz = 0,
  ): Solido =>
    caja(
      id,
      pieza,
      [DERECHA + (carriles * PASO) / 2, alto, z],
      [carriles * PASO + 0.16, 0.4, fondo],
      material,
      { ...mas, luz, impresos: [letra(texto, 0.9, [0, fondo / 2 - 0.75])] },
    );
  const escribe = (i: number) => (i < SOBRAN ? { texto: String(CARRILES + i) } : {});
  return [
    placa('placa-p1', 'p1', [8, 0, -7, 3.6], 'p1  un bit por byte', 'carton'),
    // De los cuatro bits de cada carril cuenta el primero.
    ...Array.from({ length: 32 }, (_, i) =>
      caja(
        `bit-${String(i)}`,
        'p1',
        [DERECHA + (i + 0.5) * (PASO / 4), 0.4, -7.7],
        [PASO / 4 - 0.08, 0.3, 1.2],
        i % 4 === 0 && i < 4 * SOBRAN ? 'oro' : 'papel',
        { ...mas, luz: i % 4 === 0 && i < 4 * SOBRAN ? 0.2 : 0 },
      ),
    ),
    placa('placa-z0', 'z0', [8, 0, -0.9, 6], 'z0  128, 256…', 'aluminio'),
    placa('placa-v0', 'z0/v0', [4, 0.4, -1.65, 4.4], 'v0  128', 'cobre', luzSi(enciende, 'v0')),
    ...fila('sve', 'z0', 0.4, -3, (i) => ({ ...(i < 4 && { pieza: 'z0/v0' }), ...escribe(i) })).map(
      (una, i) => (i < 4 ? { ...una, en: [una.en[0], 0.8, una.en[2]] as const } : una),
    ),
    placa('placa-v8', 'v8', [8, 0, 6.8, 3.8], 'v8  VLEN bits', 'aluminio'),
    ...fila('rvv', 'v8', 0.4, 6, escribe),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...memoria(estado),
  ...mascara(estado),
  ...registro(estado),
  ...sumador(estado),
  ...otros(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -8, altura: 46 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
