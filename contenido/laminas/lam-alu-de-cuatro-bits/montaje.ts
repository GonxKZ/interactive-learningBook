/**
 * Una ALU de cuatro cifras, con las cuatro columnas en el orden en que se escriben: la que menos pesa, a la derecha.
 *
 * Cada columna baja desde sus dos cifras hasta la del resultado. El acarreo la cruza de lado, por encima, y el código
 * de operación llega a todas a la vez desde la derecha. `frente` dice hasta dónde ha llegado la orden nueva; más
 * allá se ve todavía lo de la anterior.
 */
import { cable } from '#dominio/circuitos/en-relieve.ts';
import type { DeQuien, Punto } from '#dominio/circuitos/en-relieve.ts';
import { caja } from '#dominio/circuitos/siluetas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Bit = 0 | 1;
const bit = (condicion: boolean): Bit => (condicion ? 1 : 0);
const cifraDe = (numero: number, lugar: number): Bit => bit(Math.floor(numero / 2 ** lugar) % 2 === 1);

const LUGARES = [0, 1, 2, 3] as const;

export interface Orden {
  readonly a: number;
  readonly b: number;
  /** 0 suma, 1 resta, 2 hace la Y y 3 hace la O. */
  readonly op: number;
}

interface Columna {
  readonly a: Bit;
  readonly b: Bit;
  readonly invierte: Bit;
  readonly entra: Bit;
  readonly suma: Bit;
  readonly sale: Bit;
  readonly y: Bit;
  readonly o: Bit;
  readonly elige: Bit;
}

/** Lo que calcula cada parte de la ALU, columna a columna y empezando por la derecha. */
export function alu({ a, b, op }: Orden) {
  const [op1, op0] = [cifraDe(op, 1), cifraDe(op, 0)];
  let acarreo = op0;
  let antesDelUltimo: Bit = op0;
  const columnas = LUGARES.map((lugar): Columna => {
    const [deA, deB, entra] = [cifraDe(a, lugar), cifraDe(b, lugar), acarreo];
    const invierte = bit(deB !== op0);
    const unos = deA + invierte + entra;
    const [suma, sale] = [bit(unos % 2 === 1), bit(unos >= 2)];
    const [y, o] = [bit(deA + deB === 2), bit(deA + deB > 0)];
    antesDelUltimo = acarreo;
    acarreo = sale;
    return { a: deA, b: deB, invierte, entra, suma, sale, y, o, elige: op1 === 0 ? suma : op0 === 0 ? y : o };
  });
  return {
    op1,
    op0,
    columnas,
    cero: bit(columnas.every(({ elige }) => elige === 0)),
    acarreo,
    desborda: bit(acarreo !== antesDelUltimo),
  };
}

/** `puertas` son las XOR, las Y y las O, que contestan todas a la vez. */
const FRENTES = ['codigo', 'puertas', 'sumas', 'elige', 'banderas'] as const;
export type Frente = (typeof FRENTES)[number];

export interface Estado {
  readonly antes: Orden;
  readonly ahora: Orden;
  readonly frente: Frente;
}

const CINCO_MAS_TRES: Orden = { a: 5, b: 3, op: 0 };
const CINCO_MENOS_TRES: Orden = { ...CINCO_MAS_TRES, op: 1 };
const SEIS_Y_TRES: Orden = { a: 6, b: 3, op: 2 };

export const REPOSO: Estado = { antes: CINCO_MAS_TRES, ahora: CINCO_MAS_TRES, frente: 'banderas' };

/** Un estado por cada paso escrito en la lámina. */
export const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'cinco-menos-tres': FRENTES.map((frente) => ({ antes: CINCO_MAS_TRES, ahora: CINCO_MENOS_TRES, frente })),
  'y-de-seis-y-tres': (['codigo', 'puertas', 'sumas', 'banderas'] as const).map((frente) => ({
    antes: CINCO_MAS_TRES,
    ahora: SEIS_Y_TRES,
    frente,
  })),
};

/** Cómo está en cada paso de los recorridos de la lámina, contados desde 0. Uno que no conoce es un error. */
export function estadoDelPaso(recorrido: string, paso: number): Estado {
  const estado = PASOS[recorrido]?.[paso];
  if (estado === undefined)
    throw new RangeError(`El montaje no conoce el paso ${String(paso + 1)} de «${recorrido}»`);
  return estado;
}

/** Lo que se ve en cada parte, según hasta dónde haya llegado la orden. */
export function seVe({ antes, ahora, frente }: Estado): ReturnType<typeof alu> {
  const [viejo, nuevo] = [alu(antes), alu(ahora)];
  const llega = (hasta: Frente) => (FRENTES.indexOf(frente) >= FRENTES.indexOf(hasta) ? nuevo : viejo);
  const banderas = llega('banderas');
  return {
    op1: llega('codigo').op1,
    op0: llega('codigo').op0,
    columnas: nuevo.columnas.map((columna, lugar) => {
      const puertas = llega('puertas').columnas[lugar] ?? columna;
      const sumas = llega('sumas').columnas[lugar] ?? columna;
      return {
        ...columna,
        invierte: puertas.invierte,
        y: puertas.y,
        o: puertas.o,
        // El uno que falta para restar entra en la primera cifra a la vez que cambia el código.
        entra: lugar === 0 ? llega('codigo').op0 : sumas.entra,
        suma: sumas.suma,
        sale: sumas.sale,
        elige: (llega('elige').columnas[lugar] ?? columna).elige,
      };
    }),
    cero: banderas.cero,
    // Es el hilo que sale del último sumador, sin ninguna puerta en medio.
    acarreo: llega('sumas').acarreo,
    desborda: banderas.desborda,
  };
}

const SUELO = 0.5;
const CABLE = 1.25;
const PUENTE = 3.1;
/** Por encima de los demás puentes: `b` rodea su XOR sin taparla ni tocar el hilo del código. */
const ALTO = 3.6;
const CODIGO_A_LAS_XOR = -9.2;
/** Los tres hilos que cruzan por encima de las cajas pasan por donde no tapan ni el nombre ni el valor. */
const ACARREO = 0.45;
const CODIGO_A_ELEGIR = { op0: 10.2, op1: 10.9 } as const;
const ANCHO = 12.6;
const DERECHA = 17;
/** Dónde está cada fila, del fondo hacia quien mira. */
const FILA = { datos: -13, invierte: -7.5, cuentas: -0.5, elige: 7.5, sale: 12.5 } as const;

const TECLAS: Pick<DeQuien, 'aparte' | 'turno'> = { aparte: [0, 3, 0], turno: 1 };
const CAJAS: Pick<DeQuien, 'aparte' | 'turno'> = { aparte: [0, 6, 0], turno: 0.6 };
const HILOS: Pick<DeQuien, 'aparte' | 'turno'> = { aparte: [0, 12, 0], turno: 0 };

const alRas = (...puntos: readonly Punto[]): readonly V3[] => puntos.map(([x, z]) => [x, CABLE, z]);
const porEncima = ([x0, z0]: Punto, [x1, z1]: Punto): readonly V3[] => [
  [x0, CABLE, z0],
  [x0, PUENTE, z0],
  [x1, PUENTE, z1],
  [x1, CABLE, z1],
];

/** Sube, se aparta hasta ese carril, avanza por él y baja donde tiene que llegar. */
const rodeando = ([x0, z0]: Punto, carril: number, [x1, z1]: Punto): readonly V3[] => [
  [x0, CABLE, z0],
  [x0, ALTO, z0],
  [carril, ALTO, z0],
  [carril, ALTO, z1 - 1.6],
  [x1, CABLE, z1],
];

function columna(lugar: number, ve: Columna, { op0, op1 }: { readonly op0: Bit; readonly op1: Bit }) {
  const x = DERECHA - ANCHO * lugar;
  const entera = `cifra-${lugar}`;
  const de = (cual: string, donde: Pick<DeQuien, 'aparte' | 'turno'>): DeQuien => ({
    pieza: cual === '' ? entera : `${entera}/${cual}`,
    ...donde,
  });
  const [deA, deB] = [x - 2.8, x + 1.6];
  const hilo = (id: string, puntos: readonly V3[], vale: Bit, quien: DeQuien): readonly Solido[] =>
    cable(`${entera}-${id}`, puntos, vale, quien);
  return [
    {
      id: `${entera}-base`,
      pieza: entera,
      forma: 'caja' as const,
      en: [x, 0, 0] as const,
      mide: [ANCHO - 1, SUELO, 30] as const,
      material: 'carton' as const,
      tono: lugar % 2 === 0 ? 0.1 : -0.15,
    },
    caja(
      `${entera}-a`,
      { rotulo: `a${lugar}`, vale: ve.a },
      { en: [deA, FILA.datos], mide: [3, 3] },
      de('', TECLAS),
    ),
    caja(
      `${entera}-b`,
      { rotulo: `b${lugar}`, vale: ve.b },
      { en: [deB, FILA.datos], mide: [3, 3] },
      de('', TECLAS),
    ),
    caja(
      `${entera}-xor`,
      { rotulo: 'XOR', vale: ve.invierte },
      { en: [deB, FILA.invierte], mide: [3.4, 3] },
      de('invierte', CAJAS),
    ),
    caja(
      `${entera}-sumador`,
      { rotulo: 'suma', vale: ve.suma },
      { en: [x - 2.8, FILA.cuentas], mide: [4.6, 4.4] },
      de('sumador', CAJAS),
    ),
    caja(
      `${entera}-y`,
      { rotulo: 'Y', vale: ve.y },
      { en: [x + 1.6, FILA.cuentas], mide: [2.6, 4.4] },
      de('hace-y', CAJAS),
    ),
    caja(
      `${entera}-o`,
      { rotulo: 'O', vale: ve.o },
      { en: [x + 4.6, FILA.cuentas], mide: [2.6, 4.4] },
      de('hace-o', CAJAS),
    ),
    caja(
      `${entera}-elige`,
      { rotulo: 'elige', vale: ve.elige },
      { en: [x, FILA.elige], mide: [7, 3] },
      de('elige', CAJAS),
    ),
    caja(
      `${entera}-sale`,
      { rotulo: `s${lugar}`, vale: ve.elige },
      { en: [x, FILA.sale], mide: [3, 3] },
      de('', TECLAS),
    ),
    ...hilo('a-a-suma', alRas([deA, -11.5], [deA, -2.7]), ve.a, de('', HILOS)),
    ...hilo('b-a-xor', alRas([deB, -11.5], [deB, -9]), ve.b, de('', HILOS)),
    ...hilo(
      'xor-a-suma',
      alRas([deB, -6], [deB, -4.6], [x - 1.4, -4.6], [x - 1.4, -2.7]),
      ve.invierte,
      de('invierte', HILOS),
    ),
    ...hilo('a-a-y', porEncima([deA, -5.2], [x + 1, -2.7]), ve.a, de('', HILOS)),
    ...hilo('a-a-o', porEncima([deA, -5.2], [x + 4, -2.7]), ve.a, de('', HILOS)),
    ...hilo('b-a-y', rodeando([deB, -9.9], x + 3.9, [x + 2.2, -2.7]), ve.b, de('', HILOS)),
    ...hilo('b-a-o', rodeando([deB, -9.9], x + 4.9, [x + 5.2, -2.7]), ve.b, de('', HILOS)),
    ...hilo('suma-a-elige', alRas([x - 2.8, 1.7], [x - 2.2, 6]), ve.suma, de('sumador', HILOS)),
    ...hilo('y-a-elige', alRas([x + 1.6, 1.7], [x + 0.6, 6]), ve.y, de('hace-y', HILOS)),
    ...hilo('o-a-elige', alRas([x + 4.6, 1.7], [x + 2.6, 6]), ve.o, de('hace-o', HILOS)),
    ...hilo('elige-a-sale', alRas([x, 9], [x, 11]), ve.elige, de('elige', HILOS)),
    // El código llega por encima, de derecha a izquierda, y baja en cada columna.
    ...cable(
      `op0-baja-${lugar}`,
      [
        [deB + 1.1, PUENTE, CODIGO_A_LAS_XOR],
        [deB + 1.1, CABLE, -9],
      ],
      op0,
      DEL_CODIGO,
    ),
    ...cable(
      `op0-a-elige-${lugar}`,
      [
        [x + 2.4, PUENTE, CODIGO_A_ELEGIR.op0],
        [x + 2.4, CABLE, 9],
      ],
      op0,
      DEL_CODIGO,
    ),
    ...cable(
      `op1-a-elige-${lugar}`,
      [
        [x - 2.4, PUENTE, CODIGO_A_ELEGIR.op1],
        [x - 2.4, CABLE, 9],
      ],
      op1,
      DEL_CODIGO,
    ),
  ];
}

const DEL_CODIGO: DeQuien = { pieza: 'codigo-de-operacion', ...HILOS };
const CODIGO_EN = 29;
const IZQUIERDA = DERECHA - ANCHO * 3;
const BANDERAS_EN = IZQUIERDA - 11;

function codigo({ op1, op0 }: { readonly op1: Bit; readonly op0: Bit }): readonly Solido[] {
  const tecla = (id: string, z: number, vale: Bit): Solido =>
    caja(id, { rotulo: id, vale }, { en: [CODIGO_EN, z], mide: [3.4, 3.4] }, { ...DEL_CODIGO, ...TECLAS });
  const altos = (z: number, hasta: number): readonly V3[] => [
    [CODIGO_EN - 3, PUENTE, z],
    [hasta, PUENTE, z],
  ];
  return [
    tecla('op1', 10.3, op1),
    tecla('op0', 4.6, op0),
    ...cable(
      'op0-a-las-xor',
      [
        [CODIGO_EN - 1.7, CABLE, 4.6],
        [CODIGO_EN - 3, PUENTE, CODIGO_A_LAS_XOR],
        [IZQUIERDA + 2.7, PUENTE, CODIGO_A_LAS_XOR],
      ],
      op0,
      DEL_CODIGO,
    ),
    ...cable(
      'op0-sale',
      [[CODIGO_EN - 1.7, CABLE, 4.6], ...altos(CODIGO_A_ELEGIR.op0, IZQUIERDA + 2.4)],
      op0,
      DEL_CODIGO,
    ),
    ...cable(
      'op1-sale',
      [[CODIGO_EN - 1.7, CABLE, 10.3], ...altos(CODIGO_A_ELEGIR.op1, IZQUIERDA - 2.4)],
      op1,
      DEL_CODIGO,
    ),
    ...cable(
      'op0-entra-de-acarreo',
      [
        [CODIGO_EN - 1.7, CABLE, 4.6],
        [CODIGO_EN - 3, PUENTE, 2.7],
        [DERECHA - 1.1, PUENTE, 2.7],
        [DERECHA - 1.1, CABLE, 1.7],
      ],
      op0,
      DEL_CODIGO,
    ),
  ];
}

/** El acarreo, de cada sumador al de su izquierda. El de la última cifra ya no tiene adónde ir. */
function acarreos(columnas: readonly Columna[]): readonly Solido[] {
  return columnas.slice(0, -1).flatMap(({ sale }, lugar) => {
    const desde = DERECHA - ANCHO * lugar - 5.1;
    const hasta = DERECHA - ANCHO * (lugar + 1) - 0.5;
    return cable(`acarreo-${lugar}`, porEncima([desde, ACARREO], [hasta, ACARREO]), sale, {
      pieza: `cifra-${lugar}/sumador`,
      ...HILOS,
    });
  });
}

function banderas(ve: ReturnType<typeof alu>): readonly Solido[] {
  const ultima = ve.columnas.at(-1);
  const [entra, sale] = [ultima?.entra ?? 0, ultima?.sale ?? 0];
  const bandera = (pieza: string, rotulo: string, z: number, vale: Bit): Solido =>
    caja(pieza, { rotulo, vale }, { en: [BANDERAS_EN, z], mide: [7, 3.4] }, { pieza, ...TECLAS });
  const de = (pieza: string): DeQuien => ({ pieza, ...HILOS });
  const saleDeLaUltima = IZQUIERDA - 5.1;
  return [
    bandera('acarreo-final', 'acarreo', -7, ve.acarreo),
    bandera('aviso-de-desbordamiento', 'no cabe', -0.5, ve.desborda),
    bandera('detector-de-cero', 'cero', 12.5, ve.cero),
    ...cable(
      'acarreo-se-va',
      alRas([saleDeLaUltima, -0.5], [saleDeLaUltima - 1, -7], [BANDERAS_EN + 3.5, -7]),
      sale,
      de('acarreo-final'),
    ),
    ...cable(
      'sale-al-aviso',
      alRas([saleDeLaUltima, -0.5], [BANDERAS_EN + 3.5, -0.5]),
      sale,
      de('aviso-de-desbordamiento'),
    ),
    ...cable(
      'entra-al-aviso',
      [
        [IZQUIERDA - 0.5, PUENTE, ACARREO],
        [IZQUIERDA - 0.5, PUENTE, 2.6],
        [BANDERAS_EN + 3.5, PUENTE, 2.6],
        [BANDERAS_EN + 3.5, CABLE, 0.6],
      ],
      entra,
      de('aviso-de-desbordamiento'),
    ),
    ...ve.columnas.flatMap(({ elige }, lugar) => {
      const x = DERECHA - ANCHO * lugar;
      return cable(
        `sale-${lugar}-al-detector`,
        [
          [x, CABLE, 14],
          [x, CABLE, 15.2 + lugar * 0.6],
          [BANDERAS_EN + 2.4 - lugar * 1.2, CABLE, 15.2 + lugar * 0.6],
          [BANDERAS_EN + 2.4 - lugar * 1.2, CABLE, 14.2],
        ],
        elige,
        de('detector-de-cero'),
      );
    }),
  ];
}

export function montaje(estado: Estado): Montaje {
  const ve = seVe(estado);
  return {
    metros: 0.004,
    pose: { mira: [-1.6, 1, 0.2], distancia: 125, grados: -16, altura: 52 },
    solidos: [
      { id: 'cartulina', forma: 'caja', en: [-2.4, -0.4, 0.8], mide: [68, 0.4, 35], material: 'papel' },
      ...ve.columnas.flatMap((una, lugar) => columna(lugar, una, ve)),
      ...codigo(ve),
      ...acarreos(ve.columnas),
      ...banderas(ve),
    ],
  };
}
