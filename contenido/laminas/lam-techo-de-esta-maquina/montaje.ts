/**
 * El tejado es un tejado, visto de lado: por la cuesta manda la memoria, y por el llano, el cálculo. Debajo están los
 * techos de menos, como los pisos de una casa que asoman por la derecha. Cada bucle es una columna puesta en su sitio
 * del eje, y se ve si llega arriba. Los dos ejes van de doble en doble, así que la cuesta sale recta.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Impreso, Montaje, Solido } from '#dominio/montaje/montaje.ts';

/** Lo que lee de la DRAM un núcleo y lo más que calcula, por ciclo. */
const BYTES = 13.7;
const TOPE = 32;

/** Las cuentas y los bytes de cada vuelta, y lo que se ha medido por ciclo. `cartel` es dónde va su nombre. */
const BUCLES = [
  { id: 'triada', nombre: 'tríada', hace: 2, lee: 12, mide: 2.2, corre: 0, cartel: -12.6 },
  // Los dos de en medio tienen la misma intensidad: su sitio es la raya que los separa.
  { id: 'directa', nombre: 'directa', hace: 2, lee: 8, mide: 3.3, corre: -0.42, cartel: -6.3 },
  { id: 'escalar', nombre: 'escalar', hace: 2, lee: 8, mide: 3.3, corre: 0.42, cartel: 0 },
  { id: 'grado-16', nombre: 'grado 16', hace: 32, lee: 4, mide: 31.9, corre: 0, cartel: 10.2 },
] as const;
type Bucle = (typeof BUCLES)[number]['id'];
const TODOS = BUCLES.map(({ id }) => id);

/** Los pisos de debajo del tejado, medidos con el mismo bucle y registros cada vez más anchos. `sale` es su terraza. */
const PISOS = [
  { id: 'de-uno', pieza: 'techos/de-uno', texto: 'de 1 en 1', mide: 4, dice: '4,0', sale: 2.2 },
  { id: 'de-cuatro', pieza: 'techos/de-cuatro', texto: 'de 4 en 4', mide: 15.8, dice: '15,8', sale: 1.1 },
] as const;

type Encendido = 'memoria' | 'esquina' | 'calculo' | (typeof PISOS)[number]['id'] | Bucle;

export interface Estado {
  /** Las columnas que se han levantado ya. */
  readonly bucles: readonly Bucle[];
  readonly enciende: Encendido | null;
  /** Cuántas mejoras se han dado: a registros de cuatro números y a registros de ocho. */
  readonly mejoras: 0 | 1 | 2;
}

export const REPOSO: Estado = { bucles: TODOS, enciende: null, mejoras: 0 };

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'donde-cae-cada-uno': [
    { bucles: [], enciende: 'memoria', mejoras: 0 },
    { bucles: [], enciende: 'esquina', mejoras: 0 },
    { bucles: [], enciende: 'calculo', mejoras: 0 },
    { bucles: ['triada'], enciende: 'triada', mejoras: 0 },
    { bucles: ['triada', 'directa'], enciende: 'directa', mejoras: 0 },
    { bucles: TODOS, enciende: 'grado-16', mejoras: 0 },
  ],
  'los-techos': [
    { bucles: TODOS, enciende: 'de-uno', mejoras: 0 },
    { bucles: TODOS, enciende: 'de-cuatro', mejoras: 1 },
    { bucles: TODOS, enciende: 'calculo', mejoras: 2 },
    { bucles: TODOS, enciende: 'escalar', mejoras: 2 },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const enX = (cuentasPorByte: number): number => Math.log2(cuentasPorByte) * 3.4;
const enY = (porCiclo: number): number => 0.6 + Math.log2(porCiclo) * 1.85;

const IZQUIERDA = enX(0.1);
const ESQUINA = enX(TOPE / BYTES);
/** Hasta dónde llega el eje, y hasta dónde asoman los pisos con lo que llevan escrito. */
const DERECHA = 12.4;
const ASOMA = 19.4;
const FONDO = 5;
const GRUESO = 0.45;

const luzSi = (enciende: Encendido | null, cual: Encendido): number => (enciende === cual ? 1 : 0);

function tejado({ enciende }: Estado): readonly Solido[] {
  const [bajo, alto] = [enY(BYTES * 0.1), enY(TOPE)];
  const [ancho, sube] = [ESQUINA - IZQUIERDA, alto - bajo];
  const arriba = { aparte: [0, 3.4, 0], turno: 0 } as const;
  const enElLlano = (x: number): number => x - (ESQUINA + ASOMA) / 2;
  const suelta = enciende === 'esquina';
  return [
    caja(
      'cuesta',
      'tejado/memoria',
      [(IZQUIERDA + ESQUINA) / 2, (bajo + alto) / 2, -FONDO / 2],
      [Math.hypot(ancho, sube), GRUESO, FONDO],
      'cobre',
      {
        ...arriba,
        giro: [0, 0, (Math.atan2(sube, ancho) * 180) / Math.PI],
        luz: luzSi(enciende, 'memoria'),
        impresos: [
          letra('la memoria', 1.5, [0, -0.9], { letra: 'interfaz' }),
          letra('13,7 bytes por ciclo', 1.35, [0, 1], { letra: 'interfaz' }),
        ],
      },
    ),
    caja(
      'llano',
      'tejado/calculo',
      [(ESQUINA + ASOMA) / 2, alto, -FONDO / 2],
      [ASOMA - ESQUINA, GRUESO, FONDO],
      'cobre',
      {
        ...arriba,
        tono: 0.2,
        luz: luzSi(enciende, 'calculo'),
        impresos: [
          letra('el cálculo', 1.3, [enElLlano((ESQUINA + DERECHA) / 2 + 0.7), 0.2], { letra: 'interfaz' }),
          letra('de 8 en 8', 1.35, [enElLlano((DERECHA + ASOMA) / 2 + 0.2), -0.5]),
          letra('32', 1.3, [enElLlano((DERECHA + ASOMA) / 2 + 0.2), 1.2]),
        ],
      },
    ),
    {
      id: 'caballete',
      pieza: 'tejado/esquina',
      forma: 'cilindro',
      en: [ESQUINA, alto + 0.25, -FONDO - 0.1],
      mide: [0.85, FONDO + 0.2, 0.85],
      giro: [90, 0, 0],
      material: 'oro',
      luz: suelta ? 1 : 0,
      ...arriba,
    },
    // De la esquina al eje cae una plomada, que dice en qué número está.
    {
      id: 'plomada',
      pieza: 'tejado/esquina',
      forma: 'hilo',
      en: [ESQUINA, alto + 0.2, 0.35],
      hasta: [ESQUINA, suelta ? 0.6 : alto - 0.4, 0.35],
      radio: 0.06,
      material: 'oro',
      luz: suelta ? 1 : 0,
      ...arriba,
    },
    {
      id: 'plomo',
      pieza: 'tejado/esquina',
      forma: 'esfera',
      en: [ESQUINA, suelta ? 0.05 : alto - 0.9, 0.35],
      mide: [0.6, 0.6, 0.6],
      material: 'oro',
      luz: suelta ? 1 : 0,
      ...arriba,
    },
    tarjeta(
      'donde-cae',
      'tejado/esquina',
      [ESQUINA, REGLA.grueso, REGLA.z],
      { renglones: ['2,3'], cuerpo: 1.25, ancho: 2.8, fondo: 1.5, grosor: 0.2, material: 'oro' },
      { luz: suelta ? 1 : 0 },
    ),
  ];
}

function pisos({ enciende, mejoras }: Estado): readonly Solido[] {
  return [
    ...PISOS.flatMap(({ id, pieza, texto, mide, dice, sale }, i) => {
      const empieza = enX(mide / BYTES);
      const y = enY(mide) - 0.25;
      const comun = { aparte: [0, 1.2 * (i + 1), 0], turno: 0.3, luz: luzSi(enciende, id) } as const;
      const fondo = FONDO - 0.4 + sale;
      return [
        caja(
          `piso-${id}`,
          pieza,
          [(empieza + DERECHA) / 2, y, -FONDO / 2],
          [DERECHA - empieza, 0.25, FONDO - 0.8],
          'papel',
          comun,
        ),
        // Cada terraza sale un poco más que la de encima, para que se lea desde arriba.
        caja(
          `terraza-${id}`,
          pieza,
          [(DERECHA + ASOMA) / 2, y, sale - fondo / 2],
          [ASOMA - DERECHA, 0.25, fondo],
          'papel',
          {
            ...comun,
            tono: -0.06,
            impresos: [letra(texto, 1.3, [0, fondo / 2 - 2.25]), letra(dice, 1.25, [0, fondo / 2 - 0.85])],
          },
        ),
      ];
    }),
    ...mejora('a-cuatro', 'techos/de-cuatro', [4, 15.8], '× 4', mejoras > 0, enciende === 'de-cuatro'),
    ...mejora('a-ocho', 'tejado/calculo', [15.8, TOPE], '× 2', mejoras > 1, enciende === 'calculo'),
  ];
}

/** De un piso al siguiente, por fuera: lo que se gana con registros más anchos. */
function mejora(
  id: string,
  pieza: string,
  [de, a]: readonly [number, number],
  texto: string,
  dada: boolean,
  ahora: boolean,
): readonly Solido[] {
  const x = ASOMA + 0.5;
  const luz = dada && ahora ? 1 : 0;
  return [
    ...flecha(
      id,
      pieza,
      [x, enY(de), -0.6],
      [x, enY(a), -0.6],
      { tendida: dada, arco: 0, radio: 0.11 },
      { luz },
    ),
    ...(dada
      ? [
          caja(`${id}/cuanto`, pieza, [x + 1.9, (enY(de) + enY(a)) / 2, -0.7], [2.9, 0.15, 1.7], 'papel', {
            giro: [90, 0, 0],
            luz,
            impresos: [letra(texto, 1.2)],
          }),
        ]
      : []),
  ];
}

const CARTEL = { z: 6, fondo: 2.8 } as const;

function columnas({ bucles, enciende }: Estado): readonly Solido[] {
  return BUCLES.flatMap(({ id, nombre, hace, lee, mide, corre, cartel }) => {
    const pieza = `bucles/${id}`;
    const puesta = bucles.includes(id);
    const x = enX(hace / lee) + corre;
    const comun = { aparte: [0, 0, 1.6], turno: 0.6, luz: luzSi(enciende, id) } as const;
    return [
      caja(`columna-${id}`, pieza, [x, 0, 0.8], [0.8, puesta ? enY(mide) : 0.2, 0.8], 'estaño', comun),
      // Pasa por debajo de la regla, para no tachar ningún número.
      {
        id: `hilo-${id}`,
        pieza,
        forma: 'hilo' as const,
        en: [x, 0.1, 1.3],
        hasta: [cartel, 0.1, CARTEL.z - CARTEL.fondo / 2 + 0.2],
        radio: 0.07,
        material: 'cobre' as const,
        ...comun,
      },
      caja(`cartel-${id}`, pieza, [cartel, 0.65, CARTEL.z], [5.9, 0.25, CARTEL.fondo], 'papel', {
        ...comun,
        giro: [18, 0, 0],
        impresos: [
          letra(nombre, 1.1, [0, -0.65], { letra: 'interfaz' }),
          letra(puesta ? String(mide).replace('.', ',') : '…', 1.15, [0, 0.7]),
        ],
      }),
    ];
  });
}

const REGLA = { z: 2.5, fondo: 1.6, grueso: 0.35 } as const;

/** Las dos reglas: lo que se hace con cada byte, en el suelo, y lo que sale por ciclo, de pie. */
function reglas(): readonly Solido[] {
  const enElSuelo = [
    [0.125, '1/8'],
    [0.25, '1/4'],
    [0.5, '1/2'],
    [1, '1'],
    [4, '4'],
    [8, '8'],
  ] as const;
  const centro = (IZQUIERDA + DERECHA) / 2;
  const alto = enY(TOPE) + 1.2;
  const dePie = (cual: number): Impreso => letra(String(cual), 1, [0, alto / 2 - enY(cual)]);
  return [
    caja(
      'regla-del-suelo',
      null,
      [centro, 0, REGLA.z],
      [DERECHA - IZQUIERDA, REGLA.grueso, REGLA.fondo],
      'papel',
      { impresos: enElSuelo.map(([cual, texto]) => letra(texto, 1, [enX(cual) - centro, 0])) },
    ),
    tarjeta('que-mide-la-del-suelo', null, [(DERECHA + ASOMA) / 2 + 0.6, 0, REGLA.z + 0.1], {
      renglones: ['cuentas', 'por byte'],
      cuerpo: 0.98,
      ancho: 6,
      letra: 'interfaz',
      grosor: 0.2,
    }),
    caja('regla-de-pie', null, [IZQUIERDA - 2.2, alto / 2, -0.4], [2.3, 0.2, alto], 'papel', {
      giro: [90, 0, 0],
      impresos: [1, 2, 4, 8, 16, 32].map(dePie),
    }),
    caja('que-mide-la-de-pie', null, [IZQUIERDA - 4.1, alto / 2, -0.4], [9.6, 0.2, 1.4], 'papel', {
      giro: [90, 0, 90],
      impresos: [letra('cuentas por ciclo', 0.9, [0, 0], { letra: 'interfaz' })],
    }),
  ];
}

const postes = (): readonly Solido[] =>
  [
    [IZQUIERDA + 0.6, enY(BYTES * 0.1) + 0.1],
    [ESQUINA, enY(TOPE)],
    [ASOMA - 0.5, enY(TOPE)],
  ].map(([x = 0, alto = 0], i) =>
    caja(`poste-${String(i)}`, null, [x, 0, -FONDO + 0.5], [0.7, alto, 0.7], 'papel', { tono: -0.2 }),
  );

function solidosDe(estado: Estado): readonly Solido[] {
  const enElSuelo: readonly Solido[] = [
    ...reglas(),
    ...columnas(estado),
    caja('fondo-del-suelo', null, [0, 0, -FONDO], [0.1, 0.1, 0.1], 'carton'),
  ];
  return [
    bandeja('suelo', null, enElSuelo, { margen: 0.6 }),
    ...reglas(),
    ...postes(),
    ...pisos(estado),
    ...columnas(estado),
    ...tejado(estado),
  ];
}

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -12, altura: 30 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
