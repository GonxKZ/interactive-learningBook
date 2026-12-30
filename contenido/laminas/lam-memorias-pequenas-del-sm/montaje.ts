/**
 * Una mesa de trabajo. Las unidades están en medio, con tres carriles delante de ellas, uno por operando. Detrás, los dos
 * bancos de registros, cada uno una cajonera; a la izquierda, la caché de constantes; a la derecha, la puerta por la que
 * se va a la L1. Cada valor de un warp es una regla de 32 casillas, y se la ve ir de un sitio a otro.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Sitio = 'cajon' | 'fuera' | 'se-va' | 'l1' | 'vuelve' | 'carril';

export interface Estado {
  /** El registro que se multiplica: en su cajón o ya en el primer carril. */
  readonly factor: boolean;
  /** El coeficiente, repetido para los 32 carriles. */
  readonly coeficiente: boolean;
  /** El resultado: sin hacer, recién salido de las unidades o en su cajón. */
  readonly resultado: 'nada' | 'sale' | 'cajon';
  /** Por dónde va el valor que no cabe. */
  readonly derrame: Sitio;
  readonly luces: readonly string[];
}

export const REPOSO: Estado = {
  factor: false,
  coeficiente: false,
  resultado: 'nada',
  derrame: 'cajon',
  luces: [],
};
const LISTOS: Estado = { ...REPOSO, factor: true, coeficiente: true };

export const estadoDelPaso = pasosDe<Estado>({
  'una-multiplicacion': [
    { ...REPOSO, factor: true, luces: ['registros'] },
    { ...LISTOS, luces: ['constantes'] },
    { ...LISTOS, resultado: 'sale', luces: ['cuentas'] },
    { ...REPOSO, resultado: 'cajon', luces: ['registros'] },
  ],
  'un-derrame': [
    { ...REPOSO, derrame: 'fuera', luces: ['registros'] },
    { ...REPOSO, derrame: 'se-va', luces: ['carga'] },
    { ...REPOSO, derrame: 'l1', luces: ['l1'] },
    { ...REPOSO, derrame: 'vuelve', luces: ['carga'] },
    { ...REPOSO, derrame: 'carril', luces: ['cuentas'] },
  ],
}) satisfies EstadoDelPaso<Estado>;

const luzDe = ({ luces }: Estado, pieza: string, cuanta = 1): number => (luces.includes(pieza) ? cuanta : 0);

const CARRIL = 0.38;
const CARRILES = 32;
const LARGO = CARRILES * CARRIL;

/** Los 32 valores de un warp, uno por carril. `x` es el centro. */
const regla = (id: string, pieza: string, [x, y, z]: V3, material: Material, mas: Mas = {}): Solido => ({
  ...caja(id, pieza, [x - ((CARRILES - 1) * CARRIL) / 2, y, z], [CARRIL - 0.07, 0.3, 0.72], material, mas),
  copias: { cuantas: [CARRILES, 1, 1], paso: [CARRIL, 1, 1] },
});

/* — Los registros ——————————————————————————————————————————————————————————————————— */

const BANCO = { x: 7.3, ancho: LARGO + 2.4, z: -5.2 } as const;
const PELDANO = { alto: 0.75, fondo: 1.35 } as const;
const [FACTOR, RESULTADO, DERRAMADO] = ['R4', 'R6', 'R7'];

const xDelBanco = (registro: number): number => (registro % 2 === 0 ? -BANCO.x : BANCO.x);
/** Dónde está la regla de un registro cuando está guardada. */
const enSuCajon = (registro: number): V3 => {
  const peldano = Math.floor(registro / 2);
  return [
    xDelBanco(registro) + 0.95,
    0.4 + (peldano + 1) * PELDANO.alto,
    BANCO.z + (1.5 - peldano) * PELDANO.fondo,
  ];
};

/** Dos cajoneras en escalera: en una, los registros pares, y en la otra, los impares. */
function registros(estado: Estado): readonly Solido[] {
  const luz = luzDe(estado, 'registros');
  const bancos = [0, 1].flatMap((resto): readonly Solido[] => {
    const x = resto === 0 ? -BANCO.x : BANCO.x;
    const mas: Mas = { ejemplar: resto === 0 ? 'pares' : 'impares' };
    return [
      caja(
        `banco/${String(resto)}`,
        'banco',
        [x, 0, BANCO.z + 0.4],
        [BANCO.ancho + 0.5, 0.4, 7.2],
        'aluminio',
        {
          ...mas,
          impresos: [
            letra(resto === 0 ? 'pares' : 'impares', 1.1, [0, 2.95], { letra: 'interfaz', tinta: 'claro' }),
          ],
        },
      ),
      ...[0, 1, 2, 3].map((peldano): Solido => {
        const [, y, z] = enSuCajon(2 * peldano + resto);
        return caja(
          `banco/${String(resto)}/${String(peldano)}`,
          'banco',
          [x, 0.4, z],
          [BANCO.ancho, y - 0.4, PELDANO.fondo - 0.05],
          'laca',
          { ...mas, tono: 0.1 * peldano },
        );
      }),
    ];
  });
  const guardados = Array.from({ length: 8 }, (_, registro) => registro).flatMap(
    (registro): readonly Solido[] => {
      const nombre = `R${String(registro)}`;
      const [x, y, z] = enSuCajon(registro);
      const toca = nombre === FACTOR ? estado.factor : nombre === RESULTADO && estado.resultado === 'cajon';
      const esta = nombre !== DERRAMADO || estado.derrame === 'cajon';
      return [
        ...(esta && !(nombre === RESULTADO && estado.resultado === 'cajon')
          ? [regla(`guardado/${nombre}`, 'registros', [x, y, z], 'papel', { luz: toca ? luz : 0 })]
          : []),
        caja(`nombre/${nombre}`, 'registros', [x - LARGO / 2 - 1, y, z], [1.7, 0.12, 1.2], 'papel', {
          luz: toca || (nombre === DERRAMADO && estado.derrame === 'fuera') ? luz : 0,
          impresos: [letra(nombre, 1.1)],
        }),
      ];
    },
  );
  return [...bancos, ...guardados];
}

/* — Las unidades y sus tres carriles ———————————————————————————————————————————————— */

const OPERANDO = [1, 2.2, 3.4] as const;
const UNIDADES = 5;
const SALIDA = 6.5;
const SUELO = 0.3;

function cuentas(estado: Estado): readonly Solido[] {
  const pieza = 'cuentas';
  return [
    caja('mesa', pieza, [0, 0, 3.7], [LARGO + 3.6, SUELO, 7.2], 'ceramica'),
    ...OPERANDO.map((z, i) =>
      caja(`carril/${String(i)}`, pieza, [0.1, SUELO, z], [LARGO + 0.4, 0.12, 1], 'aluminio', {
        tono: -0.2,
      }),
    ),
    ...OPERANDO.map((z, i) =>
      caja(`carril/${String(i)}/numero`, pieza, [-LARGO / 2 - 0.95, SUELO, z], [1.1, 0.2, 1], 'papel', {
        impresos: [letra(String(i + 1), 0.95)],
      }),
    ),
    {
      ...caja(
        'unidades',
        pieza,
        [-((CARRILES - 1) * CARRIL) / 2, SUELO, UNIDADES],
        [CARRIL - 0.07, 0.9, 1.3],
        'cobre',
        {
          luz: luzDe(estado, pieza),
        },
      ),
      copias: { cuantas: [CARRILES, 1, 1], paso: [CARRIL, 1, 1] },
    },
    caja('salida', pieza, [0.1, SUELO, SALIDA], [LARGO + 0.4, 0.12, 1], 'aluminio', { tono: -0.2 }),
  ];
}

/** Una por operando, al lado de su carril: guarda el último que ha pasado por él. */
const reutilizacion = (): readonly Solido[] =>
  OPERANDO.map((z, i) =>
    caja(`reutiliza/${String(i)}`, 'reutilizacion', [LARGO / 2 + 1.15, SUELO, z], [1.3, 0.5, 0.95], 'oro', {
      ejemplar: String(i + 1),
    }),
  );

/* — Lo de alrededor ————————————————————————————————————————————————————————————————— */

const CONSTANTES = { x: -14.4, z: 2.6 } as const;
const PUERTA = { x: 11.6, z: 3.7 } as const;
const L1 = { x: 21.4, z: 3.7, alto: 1 } as const;

function constantes(estado: Estado): readonly Solido[] {
  const pieza = 'constantes';
  const { x, z } = CONSTANTES;
  return [
    caja('constantes', pieza, [x, 0, z], [6.6, 0.6, 5], 'tungsteno'),
    caja('constantes/valor', pieza, [x, 0.6, z - 0.7], [5, 0.5, 2.4], 'papel', {
      luz: luzDe(estado, pieza),
      impresos: [letra('0,25', 1.6)],
    }),
    caja('constantes/nombre', pieza, [x, 0.6, z + 1.55], [6, 0.12, 1.5], 'papel', {
      impresos: [letra('constantes', 0.95, [0, 0], { letra: 'interfaz' })],
    }),
  ];
}

const alrededor = (estado: Estado): readonly Solido[] => [
  {
    ...caja('carga', 'carga', [PUERTA.x, 0, PUERTA.z - 2.4], [1.8, 1.3, 1.2], 'laca', {
      luz: luzDe(estado, 'carga'),
    }),
    copias: { cuantas: [1, 1, 4], paso: [1, 1, 1.6] },
  },
  caja('l1', 'l1', [L1.x, 0, L1.z], [15, L1.alto, 7.2], 'laca', {
    tono: -0.2,
    luz: luzDe(estado, 'l1', 0.6),
    impresos: [letra('L1 y compartida', 1.15, [0, 2.3], { letra: 'interfaz', tinta: 'claro' })],
  }),
  ...[-2.2, -0.7].map((z, i) =>
    caja(`l1/hueco/${String(i)}`, 'l1', [L1.x, L1.alto, L1.z + z], [LARGO + 0.6, 0.1, 1.05], 'resina'),
  ),
  {
    ...caja('texturas', 'texturas', [18.2, 0, BANCO.z], [1.8, 1.1, 3], 'aluminio'),
    copias: { cuantas: [4, 1, 1], paso: [2.1, 1, 1] },
  },
];

/** Las reglas que van de un sitio a otro. */
function enCamino(estado: Estado): readonly Solido[] {
  const { factor, coeficiente, resultado, derrame, luces } = estado;
  const calcula = luces.includes('cuentas') ? 1 : 0;
  const suelo = SUELO + 0.12;
  const [r4, r6, r7] = [enSuCajon(4), enSuCajon(6), enSuCajon(7)];
  const sitios: Readonly<Record<Sitio, V3>> = {
    cajon: r7,
    fuera: [r7[0], r7[1] + 1.3, r7[2] + 0.5],
    'se-va': [PUERTA.x - 1.6, 1.9, PUERTA.z - 1.5],
    l1: [L1.x, L1.alto + 0.1, L1.z - 0.7],
    vuelve: [PUERTA.x + 2.6, 1.9, PUERTA.z],
    carril: [0, suelo, OPERANDO[0]],
  };
  const suPieza: Readonly<Record<Sitio, string>> = {
    cajon: 'registros',
    fuera: 'registros',
    'se-va': 'carga',
    l1: 'l1',
    vuelve: 'carga',
    carril: 'cuentas',
  };
  return [
    regla(
      'viaja/factor',
      factor ? 'cuentas' : 'registros',
      factor ? [0, suelo, OPERANDO[0]] : [r4[0], r4[1] + 0.02, r4[2]],
      'papel',
      { luz: factor ? Math.max(calcula, luzDe(estado, 'registros')) : 0 },
    ),
    ...(coeficiente
      ? [
          regla('viaja/coeficiente', calcula > 0 ? 'cuentas' : 'constantes', [0, suelo, OPERANDO[1]], 'oro', {
            luz: Math.max(calcula, luzDe(estado, 'constantes')),
          }),
        ]
      : []),
    ...(resultado === 'nada'
      ? []
      : [
          regla(
            'viaja/resultado',
            resultado === 'cajon' ? 'registros' : 'cuentas',
            resultado === 'cajon' ? r6 : [0, suelo, SALIDA],
            'papel',
            { luz: 1 },
          ),
        ]),
    ...(derrame === 'cajon'
      ? []
      : [regla('viaja/derrame', suPieza[derrame], sitios[derrame], 'papel', { luz: 1 })]),
    // De ida, sale de los registros; de vuelta, de la L1.
    ...flecha(
      'viaja/ida',
      'carga',
      [r7[0] + 3, r7[1] + 0.5, r7[2]],
      [r7[0] + 3, 2.3, PUERTA.z - 2.1],
      { arco: 1.6, radio: 0.14, tendida: derrame === 'se-va' },
      { luz: 1 },
    ),
    ...flecha(
      'viaja/vuelta',
      'carga',
      [L1.x + 3, L1.alto + 0.4, L1.z - 0.7],
      [PUERTA.x + 7.4, 2.3, PUERTA.z],
      { arco: 2, radio: 0.14, tendida: derrame === 'vuelve' },
      { luz: 1 },
    ),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...registros(estado),
  ...cuentas(estado),
  ...reutilizacion(),
  ...constantes(estado),
  ...alrededor(estado),
  ...enCamino(estado),
];

const MIRAR = { grados: -10, altura: 46, metros: 1e-4 } as const;
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), MIRAR);

export function montaje(estado: Estado): Montaje {
  return { ...conCamara(solidosDe(estado), MIRAR), pose: POSE };
}
