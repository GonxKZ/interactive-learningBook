/**
 * Un viaje es una maleta que recorre cinco tarimas. Las tres primeras están en alto, y detrás del pago hay un escalón que
 * se baja y no se sube. Por delante de las altas pasa un camino de vuelta, con una parada que cancela cada cosa. En las
 * bajas no lo hay, y cada paso lleva encima el hilo con el que se repite.
 *
 * Al fondo está quien manda, con la libreta en la que apunta por dónde va. Lo que pone en ella y lo que ha pasado de
 * verdad van por separado, porque el corte cae justo entre las dos cosas. El servicio que no contesta se queda de cartón,
 * y a quien se avisa es una ficha que está al pie del camino de vuelta y que va adonde haga falta.
 *
 * Lo que queda en cada caso es lo que da la saga de `ejemplos/patrones-de-la-nube/viaje`, cortada donde se dice.
 *
 * Una unidad es un centímetro de papel.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Paso = 1 | 2 | 3 | 4 | 5;
const PASOS_DEL_VIAJE = [
  { paso: 1, pieza: 'compensables/vuelo', dice: 'vuelo', material: 'laca', tono: 0.35 },
  { paso: 2, pieza: 'compensables/hotel', dice: 'hotel', material: 'laca', tono: 0.35 },
  { paso: 3, pieza: 'pivote', dice: 'pago', material: 'cobre', tono: -0.2 },
  { paso: 4, pieza: 'reintentables/billete', dice: 'billete', material: 'plastico', tono: 0.4 },
  { paso: 5, pieza: 'reintentables/correo', dice: 'correo', material: 'plastico', tono: 0.4 },
] as const satisfies readonly {
  paso: Paso;
  pieza: IdPieza;
  dice: string;
  material: Material;
  tono: number;
}[];

export interface Estado {
  /** Los pasos que se han dado de verdad, estén apuntados o no. */
  readonly dados: 0 | Paso;
  /** Lo que pone en la libreta. */
  readonly apuntados: 0 | Paso;
  readonly hacia: 'delante' | 'atrás';
  readonly banco: 'sí' | 'no' | null;
  /** Si quien manda está en marcha. */
  readonly manda: boolean;
  /** Dónde está la maleta: en una tarima, en la primera parada del camino de vuelta, o al final. */
  readonly maleta: Paso | 'C2' | 'vuelta';
  /** El hotel no tiene ninguna cama libre. */
  readonly lleno?: boolean;
  /** El servicio que no contesta. */
  readonly caido?: 2 | 4;
  /** Por qué intento va el paso que no sale. */
  readonly intento?: number;
  /** Adónde ha ido la persona a la que se avisa. */
  readonly acude?: 2 | 4;
  /** Cuántas veces ha cobrado el banco, si no es una. */
  readonly cobros?: 2;
  /** Los correos que han salido, si no son los que tocan. */
  readonly correos?: 1 | 2;
  readonly luces: readonly string[];
}

const van = (paso: Paso, luces: readonly string[] = []): Estado => ({
  dados: paso,
  apuntados: paso,
  hacia: 'delante',
  banco: paso >= 3 ? 'sí' : null,
  manda: true,
  maleta: paso,
  luces,
});

/** El viaje hecho. Así se ve de qué trata cada tarima. */
export const REPOSO: Estado = van(5);
const SIN_SALDO: Estado = { ...van(2), banco: 'no', maleta: 3 };
const CANCELADO: Estado = {
  ...van(1),
  dados: 0,
  apuntados: 0,
  hacia: 'atrás',
  maleta: 'vuelta',
  luces: ['C1', 'C2'],
};
/** Cobrado y sin apuntar: quien manda se ha apagado justo en medio. */
const COBRADO: Estado = { ...van(3, ['3']), apuntados: 2 };
const HOTEL_LLENO: Estado = { ...van(1), maleta: 2, lleno: true };
const SIN_BILLETE: Estado = { ...van(3), caido: 4 };
const SIN_CANCELAR: Estado = { ...SIN_SALDO, hacia: 'atrás', maleta: 'C2', caido: 2 };
/** Con el correo delante del pago. Ya ha salido cuando el banco dice que no. */
const CORREO_FUERA: Estado = { ...van(2), apuntados: 3, maleta: 5, correos: 1 };

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  sale: [van(1, ['1']), van(2, ['2']), van(3, ['3']), van(4, ['4', 'repite-4']), van(5, ['5'])],
  'no-paga': [
    van(1, ['1']),
    van(2, ['2']),
    { ...SIN_SALDO, luces: ['3'] },
    { ...SIN_SALDO, hacia: 'atrás', luces: ['registro'] },
    { ...CANCELADO, banco: 'no' },
  ],
  corte: [{ ...COBRADO, manda: false }, { ...COBRADO, luces: ['registro'] }, van(3, ['3']), van(4, ['4'])],
  'sin-clave': [
    { ...COBRADO, manda: false },
    { ...COBRADO, luces: ['registro'] },
    { ...van(3, ['3']), cobros: 2 },
  ],
  'hotel-lleno': [
    van(1, ['1']),
    { ...HOTEL_LLENO, luces: ['2'] },
    { ...HOTEL_LLENO, hacia: 'atrás', luces: ['registro'] },
    { ...CANCELADO, lleno: true, luces: ['C1'] },
  ],
  'no-contesta': [
    { ...SIN_BILLETE, luces: ['4', 'repite-4'] },
    { ...SIN_BILLETE, intento: 20, luces: ['registro'] },
    { ...SIN_BILLETE, intento: 20, acude: 4, luces: ['persona'] },
    van(4, ['4', 'repite-4']),
  ],
  'no-se-puede-cancelar': [
    { ...SIN_CANCELAR, luces: ['C2'] },
    { ...SIN_CANCELAR, intento: 20, luces: ['registro'] },
    { ...SIN_CANCELAR, intento: 20, acude: 2, luces: ['persona'] },
    { ...CANCELADO, banco: 'no' },
  ],
  'correo-antes': [
    { ...CORREO_FUERA, luces: ['5'] },
    { ...CORREO_FUERA, banco: 'no', maleta: 3, luces: ['3'] },
    { ...CANCELADO, banco: 'no', correos: 1 },
    { ...CANCELADO, banco: 'no', correos: 2, luces: ['5'] },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

// — Las medidas ———————————————————————————————————————————————————————————————————————————————————————————————————

const ENTRE = 5.5;
const TARIMA = { ancho: 5.1, fondo: 8 } as const;
const [ALTA, BAJA] = [2.2, 0.5];
const xDe = (paso: Paso): number => (paso - 3) * ENTRE;
const altoDe = (paso: Paso): number => (paso <= 3 ? ALTA : BAJA);
/** De atrás adelante, en cada tarima: la cosa, la maleta y el letrero. */
const FONDO_DE = { cosa: -2.1, maleta: 0.35, letrero: 2.45 } as const;
const VUELTA = { z: 7.1, fondo: 5.2, alto: 0.8 } as const;

const luzDe = ({ luces }: Estado, ...nombres: readonly string[]): number =>
  nombres.some((uno) => luces.includes(uno)) ? 1 : 0;

// — Las tarimas ———————————————————————————————————————————————————————————————————————————————————————————————————

/** Lo que se oscurece el cartón de un servicio que no contesta. */
const SIN_COLOR = -0.3;

/** Las cinco, cada una con su letrero, y el hilo que lleva a la siguiente. El del pago baja el escalón. */
const tarimas = (estado: Estado): readonly Solido[] =>
  PASOS_DEL_VIAJE.flatMap(({ paso, pieza, dice, material, tono }) => {
    const [x, y] = [xDe(paso), altoDe(paso)];
    const caido = estado.caido === paso;
    const luz = caido ? 0 : luzDe(estado, String(paso));
    const siguiente = PASOS_DEL_VIAJE.find((uno) => uno.paso === paso + 1);
    return [
      caja(
        `tarima-${String(paso)}`,
        pieza,
        [x, BASE, 0],
        [TARIMA.ancho, y - BASE, TARIMA.fondo],
        caido ? 'carton' : material,
        { tono: caido ? SIN_COLOR : tono, luz: 0.25 * luz, turno: 0 },
      ),
      tarjeta(
        `tarima-${String(paso)}-dice`,
        pieza,
        [x, y, FONDO_DE.letrero],
        {
          renglones: [`T${String(paso)}`, caido ? 'caído' : dice],
          cuerpo: 1,
          ancho: 4.6,
          grosor: 0.2,
          material: caido ? 'carton' : 'papel',
        },
        { luz, aparte: [0, 0.6, 0], turno: 0.3 },
      ),
      ...(siguiente === undefined
        ? []
        : flecha(
            `tarima-${String(paso)}-sigue`,
            pieza,
            [x + TARIMA.ancho / 2 - 0.5, y, FONDO_DE.maleta],
            [xDe(siguiente.paso) - TARIMA.ancho / 2 + 0.5, altoDe(siguiente.paso), FONDO_DE.maleta],
            { arco: 0.7, radio: 0.1 },
            { luz: 0, turno: 0.2 },
          )),
    ];
  });

/** Las bases que juntan las dos de antes del pago y las dos de después. */
const BASE = 0.2;
const bases = (): readonly Solido[] =>
  (
    [
      ['compensables', 1, 'laca', 0.1],
      ['reintentables', 4, 'plastico', 0.7],
    ] as const
  ).map(([pieza, primera, material, tono]) =>
    caja(
      `base-${pieza}`,
      pieza,
      [xDe(primera) + ENTRE / 2, 0, 0],
      [ENTRE + TARIMA.ancho + 0.3, BASE, TARIMA.fondo + 0.5],
      material,
      { tono, turno: 0 },
    ),
  );

/** Los de después del pago se repiten hasta que salen. */
const repite = (estado: Estado): readonly Solido[] =>
  PASOS_DEL_VIAJE.filter(({ paso }) => paso > 3).flatMap(({ paso, pieza }) =>
    flecha(
      `repite-${String(paso)}`,
      pieza,
      [xDe(paso) + 2.1, BAJA, FONDO_DE.cosa - 1.4],
      [xDe(paso) - 2.1, BAJA, FONDO_DE.cosa - 1.4],
      { arco: 3, radio: 0.12 },
      { luz: luzDe(estado, `repite-${String(paso)}`), turno: 0.4 },
    ),
  );

// — Lo que hay en cada una ————————————————————————————————————————————————————————————————————————————————————————

/** Los diez sitios de una tarima, en dos filas de cinco. El que se aparta es siempre el mismo. */
const SITIOS = Array.from({ length: 10 }, (_, i) => i);
const EL_NUESTRO = 7;
const sitioEn = (paso: Paso, i: number): readonly [number, number] => [
  xDe(paso) + ((i % 5) - 2) * 0.92,
  FONDO_DE.cosa + (i < 5 ? -0.75 : 0.75),
];

/** Diez asientos y diez camas. La reserva quita uno de cada, y desde fuera ya se ve. */
function reservas(estado: Estado): readonly Solido[] {
  const suyo = (paso: 1 | 2, i: number): Mas & { material: Material } => {
    const cogido = i === EL_NUESTRO && estado.dados >= paso;
    return {
      material: cogido ? 'cobre' : 'papel',
      tono: cogido ? 0.2 : 0,
      luz: cogido ? luzDe(estado, String(paso)) : 0,
      aparte: [0, 0.8, 0],
      turno: 0.4,
    };
  };
  const deOtro: Mas & { material: Material } = {
    ...suyo(2, EL_NUESTRO + 1),
    material: 'plastico',
    tono: 0.5,
  };
  return SITIOS.flatMap((i) => {
    const [x1, z1] = sitioEn(1, i);
    const [x2, z2] = sitioEn(2, i);
    const { material: delAsiento, ...unAsiento } = suyo(1, i);
    const { material: deLaCama, ...unaCama } = estado.lleno === true ? deOtro : suyo(2, i);
    return [
      caja(
        `asiento-${String(i)}`,
        'compensables/vuelo',
        [x1, ALTA, z1],
        [0.72, 0.35, 0.75],
        delAsiento,
        unAsiento,
      ),
      caja(
        `respaldo-${String(i)}`,
        'compensables/vuelo',
        [x1, ALTA + 0.35, z1 - 0.3],
        [0.72, 0.55, 0.15],
        delAsiento,
        unAsiento,
      ),
      caja(`cama-${String(i)}`, 'compensables/hotel', [x2, ALTA, z2], [0.72, 0.28, 1.25], deLaCama, unaCama),
      caja(
        `almohada-${String(i)}`,
        'compensables/hotel',
        [x2, ALTA + 0.28, z2 - 0.4],
        [0.56, 0.14, 0.32],
        'carton',
        { aparte: [0, 0.8, 0], turno: 0.4 },
      ),
    ];
  });
}

/** El datáfono, con lo que contesta el banco, y las monedas, que solo están si se ha cobrado. */
function pago({ banco, dados, luces, cobros }: Estado): readonly Solido[] {
  const pieza = 'pivote';
  const luz = luces.includes('3') ? 1 : 0;
  const z = FONDO_DE.cosa;
  const cobrado = dados >= 3;
  return [
    caja('datafono', pieza, [-1, ALTA, z], [2.6, 0.6, 3], 'plastico', {
      tono: 0.1,
      aparte: [0, 0.8, 0],
      turno: 0.4,
    }),
    caja('datafono-dice', pieza, [-1, ALTA + 0.6, z - 0.55], [2, 0.12, 1.5], 'papel', {
      impresos: banco === null ? [] : [letra(banco, 1.1)],
      luz: banco === null ? 0 : luz,
      aparte: [0, 0.8, 0],
      turno: 0.4,
    }),
    {
      ...caja('datafono-teclas', pieza, [-1.6, ALTA + 0.6, z + 0.65], [0.42, 0.12, 0.3], 'carton', {
        aparte: [0, 0.8, 0],
        turno: 0.4,
      }),
      copias: { cuantas: [3, 1, 2], paso: [0.6, 0, 0.48] },
    },
    // El segundo montón solo está si se ha cobrado dos veces.
    ...[0, 1, 2, 3, 4, 5].map((i): Solido => {
      const enSuSitio = cobrado && i < 3 * (cobros ?? 1);
      return {
        id: `moneda-${String(i)}`,
        pieza,
        forma: 'cilindro',
        en: [1.5, enSuSitio ? ALTA + 0.28 * (i % 3) : 0.05, z + (i < 3 ? 0 : 1.65)],
        mide: enSuSitio ? [1.5, 0.24, 1.5] : [0.1, 0.05, 0.1],
        material: 'oro',
        tono: i % 2 === 0 ? 0.1 : -0.1,
        luz: enSuSitio ? luz : 0,
        aparte: [0, 0.8, 0],
        turno: 0.4,
      };
    }),
  ];
}

/** El billete, con su talón, y el sobre. Mientras no estén hechos se ve su sitio en cartón. */
function papeles(estado: Estado): readonly Solido[] {
  const z = FONDO_DE.cosa;
  const correos = estado.correos ?? (estado.dados >= 5 ? 1 : 0);
  const hecho = (paso: 4 | 5): boolean => (paso === 5 ? correos > 0 : estado.dados >= paso);
  const mas = (paso: 4 | 5): Mas => ({
    luz: hecho(paso) ? luzDe(estado, String(paso)) : 0,
    aparte: [0, 0.8, 0],
    turno: 0.4,
  });
  const deQue = (paso: 4 | 5): Material => (hecho(paso) ? 'papel' : 'carton');
  const [xBillete, xSobre] = [xDe(4), xDe(5)];
  const solapa = (lado: -1 | 1): Solido =>
    caja(
      `sobre-solapa-${lado < 0 ? 'izquierda' : 'derecha'}`,
      'reintentables/correo',
      [xSobre + lado * 0.95, BAJA + 0.25, z - 0.62],
      [2.3, 0.05, 0.12],
      'ceramica',
      { ...mas(5), tono: -0.3, giro: [0, lado * 32, 0] },
    );
  return [
    caja('billete', 'reintentables/billete', [xBillete - 0.65, BAJA, z], [2.9, 0.2, 2.1], deQue(4), {
      ...mas(4),
      impresos: hecho(4) ? [letra('Ana', 1.1)] : [],
    }),
    caja(
      'billete-talon',
      'reintentables/billete',
      [xBillete + 1.5, BAJA, z],
      [1.2, 0.2, 2.1],
      deQue(4),
      mas(4),
    ),
    caja('sobre', 'reintentables/correo', [xSobre, BAJA, z], [4, 0.25, 2.6], deQue(5), mas(5)),
    solapa(-1),
    solapa(1),
    {
      id: 'sobre-sello',
      pieza: 'reintentables/correo',
      forma: 'cilindro',
      en: [xSobre, BAJA + 0.25, z + 0.05],
      mide: hecho(5) ? [0.7, 0.14, 0.7] : [0.1, 0.02, 0.1],
      material: 'cobre',
      ...mas(5),
    },
    // El primero no se puede recoger. Encima va el que dice que no.
    ...(correos === 2
      ? [
          caja(
            'segundo-sobre',
            'reintentables/correo',
            [xSobre + 0.3, BAJA + 0.42, z + 0.45],
            [3.5, 0.25, 2.2],
            'papel',
            { ...mas(5), giro: [0, -12, 0], impresos: [letra('perdón', 0.85)] },
          ),
        ]
      : []),
  ];
}

// — El camino de vuelta ———————————————————————————————————————————————————————————————————————————————————————————

/** Desde el pago hasta el principio, con una parada delante de cada tarima que deshace lo que se hizo en ella. */
function vuelta(estado: Estado): readonly Solido[] {
  const pieza = 'compensaciones';
  const { z, fondo, alto } = VUELTA;
  const luzDeLaParada = (paso: 1 | 2): number => luzDe(estado, `C${String(paso)}`);
  const encima = alto + 0.25;
  const paradas = ([2, 1] as const).flatMap((paso) => [
    tarjeta(
      `parada-${String(paso)}`,
      pieza,
      [xDe(paso), alto, z - 0.85],
      { renglones: [`C${String(paso)}`, 'cancela'], cuerpo: 0.95, ancho: 4.3, grosor: 0.25 },
      { luz: luzDeLaParada(paso), aparte: [0, 0.6, 0], turno: 0.4 },
    ),
    // Sube a la tarima de su paso, que es lo que anula.
    ...flecha(
      `parada-${String(paso)}-anula`,
      pieza,
      [xDe(paso) - 1.8, encima, z - 2.1],
      [xDe(paso) - 1.8, ALTA, TARIMA.fondo / 2 - 0.4],
      { arco: 0.5, radio: 0.1 },
      { luz: luzDeLaParada(paso), turno: 0.4 },
    ),
  ]);
  return [
    caja('vuelta', pieza, [-7.6, 0, z], [12, alto, fondo], 'carton', { tono: -0.05, turno: 0 }),
    ...paradas,
    ...flecha(
      'vuelta-baja',
      pieza,
      [-1.4, ALTA, TARIMA.fondo / 2 - 0.4],
      [xDe(2) + 2.3, encima, z - 0.85],
      { arco: 0.6, radio: 0.12 },
      { luz: luzDeLaParada(2), turno: 0.3 },
    ),
    ...flecha(
      'vuelta-sigue',
      pieza,
      [xDe(2) - 2.2, encima, z - 0.85],
      [xDe(1) + 2.3, encima, z - 0.85],
      { arco: 0.4, radio: 0.12 },
      { luz: Math.min(luzDeLaParada(1), luzDeLaParada(2)), turno: 0.3 },
    ),
  ];
}

/** Lo que se lee al pie de las dos tarimas bajas, donde no hay camino. */
const noSeVuelve = (estado: Estado): Solido =>
  tarjeta(
    'no-se-vuelve',
    'pivote',
    [xDe(4) + ENTRE / 2, 0, VUELTA.z],
    { renglones: ['desde aquí', 'no se vuelve'], cuerpo: 1.05, letra: 'interfaz', grosor: 0.15 },
    { luz: estado.dados === 3 ? luzDe(estado, '3') : 0, turno: 0 },
  );

// — Las personas y la libreta ——————————————————————————————————————————————————————————————————————————————————————

/** Una ficha de parchís: el pie, el cuerpo y la cabeza. Tumbada si se ha apagado. */
function peon(
  id: string,
  pieza: IdPieza,
  [x, y, z]: V3,
  material: Material,
  { dePie = true, luz = 0 }: { dePie?: boolean; luz?: number } = {},
): readonly Solido[] {
  const ancho = 2.4;
  const partes = [
    { cual: 'pie', forma: 'cilindro', desde: 0, mide: [ancho, 0.5, ancho] },
    { cual: 'cuerpo', forma: 'cilindro', desde: 0.5, mide: [1.3, 1.7, 1.3] },
    { cual: 'cabeza', forma: 'esfera', desde: 2, mide: [1.65, 1.65, 1.65] },
  ] as const;
  return partes.map(({ cual, forma, desde, mide }) => ({
    id: `${id}-${cual}`,
    pieza,
    forma,
    en: dePie ? [x, y + desde, z] : [x - 1.6 + desde, y + ancho / 2, z],
    mide,
    material,
    luz,
    turno: 0.1,
    // Tumbado, lo que era alto queda hacia la derecha.
    ...(!dePie && { giro: [0, 0, -90] as const }),
  }));
}

function quienManda(estado: Estado): readonly Solido[] {
  const { manda, apuntados, hacia, maleta, intento } = estado;
  // Está más cerca de las tarimas que la libreta, y así lo que pide no pasa por encima de lo que apunta.
  const [x, z] = [-6.8, -6.6];
  const libro = { x: 3.4, z: -9.2, hoja: 6.7 } as const;
  const luz = luzDe(estado, 'registro');
  const pagina = (
    cual: 'cuantos' | 'hacia',
    lado: -1 | 1,
    renglones: readonly string[],
    cuerpo: number,
  ): Solido =>
    tarjeta(
      `libreta-${cual}`,
      'coordinador/registro',
      [libro.x + (lado * libro.hoja) / 2, 0.25, libro.z],
      { renglones, cuerpo, ancho: libro.hoja - 0.15, fondo: 4.4, grosor: 0.3 },
      { luz, giro: [0, 0, lado * 3], aparte: [0, 0.8, 0], turno: 0.3 },
    );
  const alPaso = maleta === 'vuelta' ? 1 : maleta === 'C2' ? 2 : maleta;
  return [
    ...peon('coordinador', 'coordinador', [x, 0, z], 'cobre', { dePie: manda }),
    caja(
      'libreta-tapas',
      'coordinador/registro',
      [libro.x, 0, libro.z],
      [2 * libro.hoja + 0.4, 0.22, 4.8],
      'laca',
      {
        tono: 0.1,
        turno: 0,
      },
    ),
    pagina('cuantos', -1, ['van', String(apuntados)], 1.3),
    pagina('hacia', 1, intento === undefined ? ['hacia', hacia] : ['intento', String(intento)], 1.3),
    ...flecha(
      'coordinador-pide',
      'coordinador',
      [x + 0.9, 1.4, z + 0.7],
      [xDe(alPaso), altoDe(alPaso), -TARIMA.fondo / 2 + 0.3],
      { arco: 1.2, radio: 0.1, tendida: manda && maleta !== 'vuelta' },
      { luz: 0, turno: 0.2 },
    ),
  ];
}

/** El viaje. Está donde haya llegado de verdad, no donde diga la libreta. */
function maleta({ maleta: donde, luces }: Estado): readonly Solido[] {
  const pieza = 'coordinador/registro';
  const [x, y, z]: V3 =
    donde === 'vuelta' || donde === 'C2'
      ? [xDe(donde === 'C2' ? 2 : 1) - 1.2, VUELTA.alto, VUELTA.z + 1.9]
      : [xDe(donde) - 0.2, altoDe(donde), FONDO_DE.maleta];
  const luz = luces.includes('C1') || luces.includes('C2') ? 0.6 : 0;
  return [
    caja('maleta', pieza, [x, y, z], [1.7, 1.1, 0.75], 'electrodo', { tono: -0.2, luz, turno: 0.5 }),
    {
      ...caja('maleta-correa', pieza, [x - 0.45, y, z], [0.18, 1.14, 0.8], 'plastico', { turno: 0.5 }),
      copias: { cuantas: [2, 1, 1], paso: [0.9, 0, 0] },
    },
    {
      id: 'maleta-asa',
      pieza,
      forma: 'hilo',
      en: [x - 0.35, y + 1.1, z],
      hasta: [x + 0.35, y + 1.1, z],
      radio: 0.08,
      arco: 0.45,
      material: 'plastico',
      turno: 0.5,
    },
  ];
}

/** A quien se avisa si algo no sale ni repitiéndolo. Espera al pie del camino de vuelta, y va adonde esté el atasco. */
function persona({ acude, luces }: Estado): readonly Solido[] {
  const pieza = 'persona';
  const z = 12.6;
  const x = acude === undefined ? xDe(1) + ENTRE / 2 - 2.6 : xDe(acude) - 1.2;
  const luz = luces.includes(pieza) ? 1 : 0;
  // Del camino de vuelta o, si el atasco está después del pago, de la tarima en la que está.
  const avisa: V3 =
    acude === 4 ? [x, BAJA, TARIMA.fondo / 2 - 0.2] : [x, VUELTA.alto, VUELTA.z + VUELTA.fondo / 2 - 0.2];
  return [
    ...peon('persona', pieza, [x, 0, z], 'electrodo', { luz }),
    tarjeta(
      'persona-dice',
      pieza,
      [x + 5.4, 0, z + 0.2],
      { renglones: ['una persona'], cuerpo: 1, letra: 'interfaz', grosor: 0.2 },
      { luz, turno: 0 },
    ),
    ...flecha(
      'persona-aviso',
      pieza,
      avisa,
      [x, 2.6, z - 0.9],
      { arco: acude === 4 ? 1.8 : 0.8, radio: 0.09, material: 'estaño' },
      { luz, turno: 0.2 },
    ),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...bases(),
  ...tarimas(estado),
  ...repite(estado),
  ...reservas(estado),
  ...pago(estado),
  ...papeles(estado),
  ...vuelta(estado),
  noSeVuelve(estado),
  ...quienManda(estado),
  ...maleta(estado),
  ...persona(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: 8, altura: 46 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 0.01,
  pose: POSE,
  solidos: solidosDe(estado),
});
