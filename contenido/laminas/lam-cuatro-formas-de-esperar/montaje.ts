/**
 * Cuatro sitios iguales, uno por manera de esperar. En todos hay un hilo que espera, E, y otro que avisa, A, y a la derecha
 * está el sitio por el que se sigue. Lo que cambia es dónde pasa el rato E: dando vueltas alrededor de la variable o
 * dormido en una cama del sistema operativo, que está al fondo.
 *
 * De quien mira algo sale un cordel hasta lo que mira, y quien duerme no tiene ninguno. En la condición, tener cogido el
 * cerrojo es estar subido a la tarima, y solo desde ahí se toca el dato.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, dePie, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const FORMAS = ['girar', 'atomico', 'semaforo', 'condicion'] as const;
type Forma = (typeof FORMAS)[number];
type QueDuerme = Exclude<Forma, 'girar'>;

/** Dónde está quien espera. */
type Sitio = 'gira' | 'duerme' | 'en-pie' | 'mira' | 'con-el-cerrojo' | 'sigue';

export interface Estado {
  readonly espera: Readonly<Record<Forma, Sitio>>;
  /** Dónde ha llegado ya el aviso. */
  readonly avisadas: readonly Forma[];
  /** En la condición, quien avisa tiene cogido el cerrojo. */
  readonly avisaConElCerrojo?: boolean;
  /** Los cordeles tendidos: quién mira qué, y a qué llega quien avisa. */
  readonly cordeles: readonly string[];
  /** Lo que se enciende, por el `id` del sólido. */
  readonly luces: readonly string[];
}

export const REPOSO: Estado = {
  espera: { girar: 'gira', atomico: 'duerme', semaforo: 'duerme', condicion: 'duerme' },
  avisadas: [],
  cordeles: ['mira-girar'],
  luces: [],
};
/** Cuando el aviso ha llegado antes, y a quien espera le queda preguntar. */
const LLEGAN: Estado = {
  espera: { girar: 'mira', atomico: 'mira', semaforo: 'mira', condicion: 'mira' },
  avisadas: FORMAS,
  cordeles: [],
  luces: [],
};

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'llega-el-aviso': [
    {
      ...REPOSO,
      avisadas: ['girar'],
      cordeles: ['mira-girar', 'avisa-girar'],
      luces: ['vale-girar', 'avisa-girar'],
    },
    {
      ...REPOSO,
      espera: { ...REPOSO.espera, girar: 'sigue', atomico: 'en-pie' },
      avisadas: ['girar', 'atomico'],
      cordeles: ['avisa-atomico', 'despierta-atomico'],
      luces: ['despierta-atomico', 'cama-atomico', 'e-atomico'],
    },
    {
      ...REPOSO,
      espera: { ...REPOSO.espera, girar: 'sigue', atomico: 'sigue', semaforo: 'mira' },
      avisadas: ['girar', 'atomico', 'semaforo'],
      cordeles: ['avisa-semaforo', 'mira-semaforo'],
      luces: ['vale-semaforo', 'ficha', 'avisa-semaforo'],
    },
    {
      espera: { girar: 'sigue', atomico: 'sigue', semaforo: 'sigue', condicion: 'duerme' },
      avisadas: FORMAS,
      avisaConElCerrojo: true,
      cordeles: ['avisa-condicion'],
      luces: ['cerrojo', 'a-condicion', 'avisa-condicion'],
    },
    {
      espera: { girar: 'sigue', atomico: 'sigue', semaforo: 'sigue', condicion: 'en-pie' },
      avisadas: FORMAS,
      cordeles: ['despierta-condicion'],
      luces: ['despierta-condicion', 'cama-condicion', 'e-condicion'],
    },
    {
      espera: { girar: 'sigue', atomico: 'sigue', semaforo: 'sigue', condicion: 'con-el-cerrojo' },
      avisadas: FORMAS,
      cordeles: ['mira-condicion'],
      luces: ['vale-condicion', 'mira-condicion'],
    },
  ],
  'el-aviso-llega-antes': [
    { ...LLEGAN, cordeles: ['mira-girar'], luces: ['vale-girar', 'mira-girar'] },
    {
      ...LLEGAN,
      espera: { ...LLEGAN.espera, girar: 'sigue' },
      cordeles: ['mira-atomico'],
      luces: ['vale-atomico', 'mira-atomico'],
    },
    {
      ...LLEGAN,
      espera: { ...LLEGAN.espera, girar: 'sigue', atomico: 'sigue' },
      cordeles: ['mira-semaforo'],
      luces: ['vale-semaforo', 'ficha', 'mira-semaforo'],
    },
    {
      ...LLEGAN,
      espera: { girar: 'sigue', atomico: 'sigue', semaforo: 'sigue', condicion: 'con-el-cerrojo' },
      cordeles: ['mira-condicion'],
      luces: ['vale-condicion', 'mira-condicion'],
    },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/* ---- Las medidas ---- */

const ENTRE = 8.3;
const xDe = (forma: Forma): number => (FORMAS.indexOf(forma) - 1.5) * ENTRE;
const ANCHO = FORMAS.length * ENTRE - 0.4;
const SUELO = 0.4;
/** La variable y lo que tiene alrededor, desde el centro de su sitio. */
const Z_VARIABLE = -1.8;
/** El camino de quien da vueltas. */
const RADIO = 2.85;
const DE_FRENTE = 3.7;
const CARRETE = { ancho: 2.2, alto: 1.6 } as const;
/** La repisa del fondo, donde duerme quien está en manos del sistema. */
const REPISA = { alto: 1.2, fondo: 3.8, z: -7.9 } as const;
const CAMA = { ancho: 5.6, alto: 0.4 } as const;

const luzDe = ({ luces }: Estado, id: string): number => (luces.includes(id) ? 1 : 0);

/** Un punto del camino que rodea la variable, en vueltas desde la derecha y hacia quien mira. */
const enElCamino = (forma: Forma, vueltas: number): readonly [x: number, z: number] => [
  xDe(forma) + RADIO * Math.cos(2 * Math.PI * vueltas),
  Z_VARIABLE + RADIO * Math.sin(2 * Math.PI * vueltas),
];

/* ---- Los hilos ---- */

/** Un carrete con su letra. Dormido, está tumbado y enseña la letra a quien mira. */
function carrete(
  id: string,
  pieza: string,
  dice: string,
  [x, y, z]: V3,
  { tumbado, luz }: { readonly tumbado: boolean; readonly luz: number },
): readonly Solido[] {
  const { ancho, alto } = CARRETE;
  const disco = (cual: string, aLoLargo: number, mide: V3, mas: Mas = {}): Solido => ({
    id: `${id}-${cual}`,
    pieza,
    forma: 'cilindro',
    en: tumbado ? [x, y + ancho / 2, z - alto / 2 + aLoLargo] : [x, y + aLoLargo, z],
    mide,
    giro: tumbado ? [90, 0, 0] : [0, 0, 0],
    material: 'carton',
    tono: 0.1,
    luz,
    ...mas,
  });
  return [
    disco('abajo', 0, [ancho, 0.24, ancho]),
    ...[0, 1, 2, 3].map((i): Solido => ({
      ...disco(`vuelta-${String(i)}`, 0.27 + i * 0.27, [ancho - 0.7, 0.24, ancho - 0.7]),
      material: 'cobre',
    })),
    disco('arriba', alto - 0.24, [ancho, 0.24, ancho], {
      impresos: [letra(dice, 1.6, [0, 0], { letra: 'interfaz' })],
    }),
  ];
}

function sitioDeE({ espera }: Estado, forma: Forma): V3 {
  const x = xDe(forma);
  switch (espera[forma]) {
    case 'gira': {
      const [enX, enZ] = enElCamino(forma, 0.47);
      return [enX, SUELO + 0.15, enZ];
    }
    case 'duerme':
    case 'en-pie':
      return [x, REPISA.alto + CAMA.alto, REPISA.z - 0.6];
    case 'mira': {
      const [enX, enZ] = enElCamino(forma, 0.12);
      // En la condición va delante de las dos cosas, para no taparlas.
      return forma === 'condicion' ? [x, SUELO, 1.9] : [enX + 0.3, SUELO + 0.15, enZ];
    }
    case 'con-el-cerrojo':
      return LA_TARIMA;
    case 'sigue':
      return [x + 2.3, SUELO + 0.1, DE_FRENTE];
  }
}

const sitioDeA = ({ avisaConElCerrojo = false }: Estado, forma: Forma): V3 =>
  forma === 'condicion' && avisaConElCerrojo ? LA_TARIMA : [xDe(forma) - 2.4, SUELO, DE_FRENTE];

const deQuienEsLaCama = (forma: QueDuerme): string =>
  ({ atomico: 'atomico/futex', semaforo: 'semaforo', condicion: 'condicion/cola' })[forma];

function losHilos(estado: Estado, forma: Forma): readonly Solido[] {
  const donde = estado.espera[forma];
  const enLaCama = donde === 'duerme' || donde === 'en-pie';
  const pieza = enLaCama && forma !== 'girar' ? deQuienEsLaCama(forma) : forma;
  return [
    ...carrete(`e-${forma}`, pieza, 'E', sitioDeE(estado, forma), {
      tumbado: donde === 'duerme',
      luz: luzDe(estado, `e-${forma}`),
    }),
    ...carrete(`a-${forma}`, forma, 'A', sitioDeA(estado, forma), {
      tumbado: false,
      luz: luzDe(estado, `a-${forma}`),
    }),
  ];
}

/* ---- Lo que hay en cada sitio ---- */

const elSitio = ({ espera }: Estado, forma: Forma, nombre: string): readonly Solido[] => [
  caja(forma, forma, [xDe(forma), 0, 1], [ENTRE - 0.4, SUELO, 12.4], 'carton'),
  caja(`nombre-${forma}`, forma, [xDe(forma), SUELO, 6.3], [ENTRE - 0.9, 0.12, 1.6], 'papel', {
    impresos: [letra(nombre, 1.2, [0, 0], { letra: 'interfaz' })],
  }),
  {
    id: `sigue-${forma}`,
    pieza: forma,
    forma: 'cilindro',
    en: [xDe(forma) + 2.3, SUELO, DE_FRENTE],
    mide: [3, 0.1, 3],
    material: 'papel',
    tono: -0.2,
    impresos: espera[forma] === 'sigue' ? [] : [letra('sigue', 0.95, [0, 0], { letra: 'interfaz' })],
  },
];

/** Lo que vale una variable, con su nombre encima. */
const laVariable = (
  estado: Estado,
  forma: Forma,
  pieza: string,
  { x, nombre, vale }: { readonly x: number; readonly nombre: string; readonly vale: string },
): Solido =>
  caja(`vale-${forma}`, pieza, [x, SUELO, Z_VARIABLE], [3.3, 0.9, 2.9], 'papel', {
    impresos: [letra(nombre, 1.08, [0, -0.74]), letra(vale, 1.03, [0, 0.7])],
    luz: luzDe(estado, `vale-${forma}`),
    aparte: [0, 0.8, 0],
    turno: 0.3,
  });

const llegado = ({ avisadas }: Estado, forma: Forma): boolean => avisadas.includes(forma);
const cierto = (estado: Estado, forma: Forma): string => (llegado(estado, forma) ? 'true' : 'false');

/** Un camino sin fin alrededor de la variable. */
const girar = (estado: Estado): readonly Solido[] => [
  // Un aro: un disco y, dentro, otro del color del suelo.
  ...[
    { id: 'camino', ancho: 2 * RADIO + 1.2, alto: 0.12, material: 'cobre' } as const,
    { id: 'camino/dentro', ancho: 2 * RADIO - 1.2, alto: 0.16, material: 'carton' } as const,
  ].map(({ id, ancho, alto, material }): Solido => ({
    ...{ id, pieza: 'girar', forma: 'cilindro', material },
    ...{ en: [xDe('girar'), SUELO, Z_VARIABLE], mide: [ancho, alto, ancho] },
  })),
  laVariable(estado, 'girar', 'girar/variable', {
    x: xDe('girar'),
    nombre: 'ya',
    vale: cierto(estado, 'girar'),
  }),
];

/** Las veces que se mira antes de dormir: en las doce primeras se hace una pausa, y en las otras se cede el procesador. */
const MIRADAS = { todas: 16, conPausa: 12 } as const;
const atomico = (estado: Estado): readonly Solido[] => [
  ...Array.from({ length: MIRADAS.todas }, (_, i): Solido => {
    const [x, z] = enElCamino('atomico', 0.25 + (i + 0.5) / MIRADAS.todas);
    return {
      id: `mirada-${String(i)}`,
      pieza: 'atomico/gira-un-poco',
      forma: 'cilindro',
      en: [x, SUELO, z],
      mide: [0.75, i < MIRADAS.conPausa ? 0.2 : 0.4, 0.75],
      material: i < MIRADAS.conPausa ? 'papel' : 'cobre',
    };
  }),
  laVariable(estado, 'atomico', 'atomico', {
    x: xDe('atomico'),
    nombre: 'ya',
    vale: cierto(estado, 'atomico'),
  }),
];

/** La cuenta, con tres huecos delante para los avisos que lleguen. */
function semaforo(estado: Estado): readonly Solido[] {
  const x = xDe('semaforo');
  const hay = llegado(estado, 'semaforo') && estado.espera.semaforo !== 'sigue';
  const disco = (id: string, i: number, y: number, mide: V3, material: Material, luz = 0): Solido => ({
    id,
    pieza: 'semaforo/cuenta',
    forma: 'cilindro',
    en: [x + (i - 1) * 1.35, y, Z_VARIABLE + 2.3],
    mide,
    material,
    luz,
  });
  return [
    laVariable(estado, 'semaforo', 'semaforo/cuenta', { x, nombre: 'cuenta', vale: hay ? '1' : '0' }),
    ...[0, 1, 2].map((i) => disco(`hueco-${String(i)}`, i, SUELO, [1.15, 0.06, 1.15], 'silicio')),
    // Mientras no hay avisos está debajo del suelo.
    disco(
      'ficha',
      0,
      hay ? SUELO + 0.06 : 0.1,
      hay ? [1, 0.35, 1] : [0.3, 0.1, 0.3],
      'oro',
      hay ? luzDe(estado, 'ficha') : 0,
    ),
  ];
}

const X_CONDICION = xDe('condicion');
const TARIMA = { x: X_CONDICION + 2, alto: 0.7, z: Z_VARIABLE } as const;
const LA_TARIMA: V3 = [TARIMA.x, SUELO + TARIMA.alto, TARIMA.z];

const condicion = (estado: Estado): readonly Solido[] => {
  const cogido = estado.avisaConElCerrojo === true || estado.espera.condicion === 'con-el-cerrojo';
  return [
    laVariable(estado, 'condicion', 'condicion/dato', {
      x: X_CONDICION - 2,
      nombre: 'ya',
      vale: cierto(estado, 'condicion'),
    }),
    caja('cerrojo', 'condicion/cerrojo', [TARIMA.x, SUELO, TARIMA.z], [3.3, TARIMA.alto, 2.9], 'oro', {
      impresos: cogido ? [] : [letra('m', 1.1, [0, -0.74]), letra('libre', 1, [0, 0.68])],
      luz: luzDe(estado, 'cerrojo'),
      aparte: [0, 0.8, 0],
      turno: 0.3,
    }),
  ];
};

/* ---- La repisa del sistema ---- */

const laRepisa = (estado: Estado): readonly Solido[] => [
  caja('repisa', null, [0, 0, REPISA.z], [ANCHO, REPISA.alto, REPISA.fondo], 'resina'),
  caja('letrero', null, [xDe('girar'), REPISA.alto, REPISA.z], [ENTRE - 1.4, 0.12, 3.2], 'papel', {
    impresos: [
      letra('sistema', 1.15, [0, -0.75], { letra: 'interfaz' }),
      letra('operativo', 1.15, [0, 0.75], { letra: 'interfaz' }),
    ],
  }),
  ...FORMAS.flatMap((forma) =>
    forma === 'girar'
      ? []
      : [
          caja(
            `cama-${forma}`,
            deQuienEsLaCama(forma),
            [xDe(forma), REPISA.alto, REPISA.z],
            [CAMA.ancho, CAMA.alto, 3.2],
            'papel',
            {
              luz: luzDe(estado, `cama-${forma}`),
              tono: -0.1,
              impresos:
                estado.espera[forma] === 'duerme'
                  ? [letra('duerme', 1.1, [0, 1], { letra: 'interfaz' })]
                  : [],
            },
          ),
        ],
  ),
];

/* ---- Los cordeles ---- */

/** De qué pieza es cada uno: de aquella a la que llega. Así, al mirarla se ve también de quién sale. */
const CORDELES = {
  girar: { mira: 'girar/variable', avisa: 'girar/variable', despierta: 'girar' },
  atomico: { mira: 'atomico', avisa: 'atomico', despierta: 'atomico/futex' },
  semaforo: { mira: 'semaforo/cuenta', avisa: 'semaforo/cuenta', despierta: 'semaforo' },
  condicion: { mira: 'condicion/dato', avisa: 'condicion/cerrojo', despierta: 'condicion/cola' },
} as const satisfies Readonly<Record<Forma, unknown>>;

function losCordeles(estado: Estado): readonly Solido[] {
  const cordel = (id: string, pieza: string, de: V3, a: V3, arco: number): readonly Solido[] =>
    flecha(
      id,
      pieza,
      de,
      a,
      { tendida: estado.cordeles.includes(id), arco, radio: 0.11, material: 'electrodo' },
      { luz: luzDe(estado, id) },
    );
  return FORMAS.flatMap((forma) => {
    const variable = forma === 'condicion' ? X_CONDICION - 2 : xDe(forma);
    const encima = SUELO + 0.9;
    const [ex, ey, ez] = sitioDeE(estado, forma);
    const [ax, ay, az] = sitioDeA(estado, forma);
    const alto = CARRETE.alto * 0.55;
    const aLaDerecha = ax > variable;
    const { mira, avisa, despierta } = CORDELES[forma];
    // Por la izquierda de la variable. En la condición, por el hueco que queda entre las dos cosas.
    const porDonde =
      forma === 'condicion' ? { sale: 0.95, llega: 0.95, arco: 1.4 } : { sale: 0, llega: -2.2, arco: 2.4 };
    return [
      ...cordel(
        `mira-${forma}`,
        mira,
        [ex, ey + alto, ez],
        [variable + (ex < variable ? -1.4 : 1.4), encima, Z_VARIABLE],
        0.5,
      ),
      ...cordel(
        `avisa-${forma}`,
        avisa,
        [ax, ay + alto, az],
        [variable + (aLaDerecha ? 1.4 : -1.3), encima, Z_VARIABLE + (aLaDerecha ? 0 : 1.2)],
        0.8,
      ),
      ...(forma === 'girar'
        ? []
        : cordel(
            `despierta-${forma}`,
            despierta,
            [ax + porDonde.sale, ay + alto, az],
            [xDe(forma) + porDonde.llega, REPISA.alto + CAMA.alto, REPISA.z + 1.2],
            porDonde.arco,
          )),
    ];
  });
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...laRepisa(estado),
  ...elSitio(estado, 'girar', 'girar'),
  ...elSitio(estado, 'atomico', 'atómico'),
  ...elSitio(estado, 'semaforo', 'semáforo'),
  ...elSitio(estado, 'condicion', 'condición'),
  ...girar(estado),
  ...atomico(estado),
  ...semaforo(estado),
  ...condicion(estado),
  ...FORMAS.flatMap((forma) => losHilos(estado, forma)),
  ...losCordeles(estado),
  dePie('leyenda', null, [0, 0, 8.6], [ANCHO, 1.7, 0.3], 'carton', {
    renglones: ['E espera y A avisa'],
    cuerpo: 1.15,
    letra: 'interfaz',
    echada: 38,
    tono: -0.2,
  }),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), { grados: -6, altura: 48 });

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
