/**
 * Cinco caminos que salen de la misma fila de colores y llegan a la misma multiplicación. Cada tabla del camino es una de
 * las instrucciones que se ejecutan por color, contando las de mezclar, así que de un vistazo se ve cuál queda más lejos.
 *
 * Encima de cada camino está lo que hay en la memoria, en renglones de ocho bytes. Lo que se pide aparte va sobre una
 * plancha verde. A la derecha la multiplicación está pegada a la fila, y mezcla dieciséis colores a la vez.
 *
 * Una unidad es un centímetro de papel.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, medidaDe, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Las cinco, de la que queda más lejos a la que queda más cerca, y cuántas instrucciones cuesta cada color. */
export const CAMINOS = {
  function: { x: -9, ancho: 4.7, tablas: 23, nombre: 'std::function' },
  virtual: { x: -4, ancho: 4.7, tablas: 19, nombre: 'virtual' },
  puntero: { x: 1.15, ancho: 4.7, tablas: 17, nombre: 'puntero' },
  enum: { x: 6.75, ancho: 5.6, tablas: 1.3, nombre: 'enum' },
  plantilla: { x: 12.7, ancho: 5.4, tablas: 1.3, nombre: 'plantilla' },
} as const;
export type Forma = keyof typeof CAMINOS;
export const FORMAS = [
  'function',
  'virtual',
  'puntero',
  'enum',
  'plantilla',
] as const satisfies readonly Forma[];

export interface Estado {
  /** Por dónde va la llamada en la segunda forma: el puntero, el objeto, la tabla o la multiplicación. */
  readonly llega: 1 | 2 | 3 | 4;
  readonly luces: readonly string[];
}

export const REPOSO: Estado = { llega: 4, luces: [] };

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'dos-lecturas': [
    { llega: 1, luces: ['puntero-de-la-capa'] },
    { llega: 2, luces: ['direccion-de-la-tabla'] },
    { llega: 3, luces: ['con'] },
    { llega: 4, luces: ['codigo-virtual'] },
  ],
  'cada-vez-mas-cerca': FORMAS.map((forma): Estado => ({ ...REPOSO, luces: [forma] })),
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

// — Las medidas ———————————————————————————————————————————————————————————————————————————————————————————————————

/** Lo que mide un byte a lo ancho. Un renglón son ocho, y en uno caben dos filas de la fila de colores. */
const BYTE = 0.47;
const RENGLON = 8;
const HONDO = 1.55;
/** Lo que mide de fondo una instrucción. */
const TABLA = 0.7;
/** El color por el que va cada bucle de los que mezclan de uno en uno. */
const EN_CURSO = 7;

const BANDEJA = { z: 1.95, fondo: 5.8, alto: 0.3 } as const;
const EMPIEZA = -1.1;
const CODIGO = { ancho: 4.2, alto: 0.7, fondo: 4 } as const;
const codigoEn = (forma: Forma): number => EMPIEZA - CAMINOS[forma].tablas * TABLA - 0.1 - CODIGO.fondo / 2;
const delanteDelCodigo = (forma: Forma): number => codigoEn(forma) + CODIGO.fondo / 2;
/** El `enum` lleva a la derecha la palanca con la que se elige, y por eso va corrido. */
const xDelCodigo = (forma: Forma): number => CAMINOS[forma].x - (forma === 'enum' ? 0.55 : 0);

const CUERPO = 0.97;
const SUELO = 0.12;
const GRUESO = 0.5;
const luzDe = ({ luces }: Estado, ...nombres: readonly string[]): number =>
  nombres.some((uno) => luces.includes(uno)) ? 1 : 0;

/** Lo que alza cada cosa al despiezar. */
const ALZA = { aparte: [0, 0.9, 0], turno: 0.4 } as const;

/** Una ficha con el margen justo, para que quepa en su camino. */
function rotulo(
  id: string,
  pieza: IdPieza,
  en: V3,
  texto: string,
  { cuerpo = 0.85, material = 'papel', ...mas }: Mas & { cuerpo?: number; material?: Material } = {},
): Solido {
  const [ancho] = medidaDe({ renglones: [texto], cuerpo });
  return caja(id, pieza, en, [ancho - 0.7 * cuerpo, 0.15, 1.45 * cuerpo], material, {
    impresos: [letra(texto, cuerpo)],
    ...mas,
  });
}

/** Unos bytes de un renglón, desde el que se diga, con lo que hay en ellos. */
const bytes = (
  id: string,
  pieza: IdPieza,
  /** El centro del renglón. */
  [x, y, z]: V3,
  { desde = 0, cuantos = RENGLON, dice = '' }: { desde?: number; cuantos?: number; dice?: string },
  { material = 'papel', alto = GRUESO, ...mas }: Mas & { material?: Material; alto?: number } = {},
): Solido =>
  caja(
    id,
    pieza,
    [x + (desde + cuantos / 2 - RENGLON / 2) * BYTE, y, z],
    [cuantos * BYTE - 0.06, alto, HONDO - 0.1],
    material,
    {
      impresos: dice === '' ? [] : [letra(dice, dice.length < 4 && cuantos === RENGLON ? 1.25 : CUERPO)],
      ...ALZA,
      ...mas,
    },
  );

/** La plancha que lleva debajo lo que está junto en la memoria. */
const plancha = (
  id: string,
  pieza: IdPieza,
  [x, y, z]: V3,
  renglones: number,
  material: Material,
  tono: number,
): Solido =>
  caja(id, pieza, [x, y, z], [RENGLON * BYTE + 0.3, 0.15, renglones * HONDO + 0.2], material, {
    tono,
    turno: 0.3,
  });

// — La fila ———————————————————————————————————————————————————————————————————————————————————————————————————————

/** Un trozo de un paisaje: arriba, el cielo y el sol; abajo, la tierra y la hierba. */
const PAISAJE = [
  ['oxido', -0.35],
  ['oxido', -0.2],
  ['electrodo', 0.3],
  ['cobre', 0.3],
  ['electrodo', 0.3],
  ['oxido', -0.2],
  ['oxido', -0.35],
  ['oxido', -0.2],
  ['ceramica', -0.1],
  ['ceramica', 0.1],
  ['laca', 0.7],
  ['laca', 0.5],
  ['laca', 0.7],
  ['laca', 0.4],
  ['ceramica', 0.1],
  ['ceramica', -0.1],
] as const satisfies readonly (readonly [Material, number])[];

export const deUnoEnUno = (forma: Forma): boolean => CAMINOS[forma].tablas > 2;
const colorEn = (forma: Forma, i: number): V3 => [
  CAMINOS[forma].x + ((i % RENGLON) - (RENGLON - 1) / 2) * BYTE,
  BANDEJA.alto,
  i < RENGLON ? -0.42 : 0.42,
];
/** El color al que le toca. Mientras se busca adónde saltar, todavía no se ha mezclado el anterior. */
const leToca = ({ llega }: Estado, forma: Forma): number =>
  forma === 'virtual' && llega < 4 ? EN_CURSO - 1 : EN_CURSO;

/** La misma en los cinco caminos. Los que ya se han mezclado están más oscuros, y los que se están mezclando, más altos. */
function fila(estado: Estado): readonly Solido[] {
  const pieza = 'fila';
  return [
    caja('fila-bandeja', pieza, [0.2, 0, BANDEJA.z], [31.4, BANDEJA.alto, BANDEJA.fondo], 'plastico', {
      tono: 0.35,
      turno: 0,
    }),
    ...FORMAS.flatMap((forma) =>
      PAISAJE.map(([material, tono], i): Solido => {
        const uno = deUnoEnUno(forma);
        const suyo = leToca(estado, forma);
        return caja(
          `fila-${forma}-${String(i)}`,
          pieza,
          colorEn(forma, i),
          [BYTE - 0.04, uno && i !== suyo ? 0.3 : 0.6, 0.8],
          material,
          { tono: uno && i < suyo ? tono - 0.7 : tono, aparte: [0, 0.6, 0], turno: 0.2 },
        );
      }),
    ),
    tarjeta(
      'fila-leyenda',
      pieza,
      [9.9, 0, -17],
      {
        renglones: ['cada tabla', 'es una', 'instrucción', 'por color'],
        cuerpo: 1.35,
        letra: 'interfaz',
        grosor: 0.2,
        material: 'carton',
      },
      { turno: 0 },
    ),
  ];
}

// — Los caminos y la multiplicación ———————————————————————————————————————————————————————————————————————————————

/** Lo que es igual en los cinco: el nombre, las tablas y cuántas son. */
function camino(estado: Estado, forma: Forma): readonly Solido[] {
  const { x, ancho, tablas, nombre } = CAMINOS[forma];
  const luz = luzDe(estado, forma);
  const enteras = Math.floor(tablas);
  const resto = tablas - enteras;
  const tabla = (id: string, desde: number, cuanto: number): Solido =>
    caja(
      id,
      forma,
      [x, 0, EMPIEZA - (desde + cuanto / 2) * TABLA],
      [ancho - 0.3, SUELO, cuanto * TABLA - 0.1],
      'carton',
      { tono: 0.15, luz: 0.5 * luz, turno: 0 },
    );
  return [
    rotulo(`${forma}-nombre`, forma, [x - (forma === 'function' ? 1.5 : 0), BANDEJA.alto, 2.05], nombre, {
      luz,
      aparte: [0, 0.4, 0],
      turno: 0.1,
    }),
    { ...tabla(`${forma}-tablas`, 0, 1), copias: { cuantas: [1, 1, enteras], paso: [0, 0, -TABLA] } },
    ...(resto === 0 ? [] : [tabla(`${forma}-trozo`, enteras, resto)]),
    // Es de lo mismo que las tablas, porque es lo que cuenta.
    rotulo(`${forma}-cuantas`, forma, [x, BANDEJA.alto, 3.8], String(tablas).replace('.', ','), {
      cuerpo: 1.25,
      material: 'carton',
      tono: 0.15,
      luz,
      aparte: [0, 0.4, 0],
      turno: 0.1,
    }),
  ];
}

const FORMULA = 'f*t';
const CUERPO_DE_FORMULA = 1.3;

/** La misma multiplicación, una vez por camino. En los dos últimos, un peine que llega a los dieciséis colores. */
function multiplicacion(estado: Estado, forma: Forma): readonly Solido[] {
  const pieza = 'codigo';
  const [x, z] = [xDelCodigo(forma), codigoEn(forma)];
  const mas = { luz: luzDe(estado, `codigo-${forma}`), aparte: [0, 1.2, 0], turno: 0.7 } as const;
  const alPrincipio = 0.75;
  const largo = alPrincipio - delanteDelCodigo(forma);
  return [
    caja(`codigo-${forma}`, pieza, [x, 0, z], [CODIGO.ancho, CODIGO.alto, CODIGO.fondo], 'cobre', mas),
    rotulo(`codigo-${forma}-dice`, pieza, [x, CODIGO.alto, z + (forma === 'plantilla' ? 0.35 : 0)], FORMULA, {
      cuerpo: CUERPO_DE_FORMULA,
      ...mas,
    }),
    ...(deUnoEnUno(forma)
      ? []
      : [
          {
            ...caja(
              `codigo-${forma}-peine`,
              pieza,
              [colorEn(forma, 0)[0], BANDEJA.alto + 0.61, alPrincipio - largo / 2],
              [0.13, 0.13, largo],
              'cobre',
              mas,
            ),
            copias: { cuantas: [RENGLON, 1, 1] as const, paso: [BYTE, 0, 0] as const },
          },
          caja(
            `codigo-${forma}-mango`,
            pieza,
            [CAMINOS[forma].x, CODIGO.alto, delanteDelCodigo(forma) - 0.2],
            [RENGLON * BYTE, 0.35, 0.4],
            'cobre',
            mas,
          ),
        ]),
  ];
}

/** Desde el color que se está mezclando hasta lo primero que hay que mirar. */
function pregunta(estado: Estado, forma: Forma, a: V3, arco: number): readonly Solido[] {
  const [x, y, z] = colorEn(forma, leToca(estado, forma));
  const luz = Math.max(luzDe(estado, forma), forma === 'virtual' ? luzDe(estado, 'puntero-de-la-capa') : 0);
  return flecha(
    `${forma}-pregunta`,
    forma,
    [x, y + 0.6, z - 0.2],
    a,
    { arco, radio: 0.09 },
    { luz, turno: 0.2 },
  );
}

/** Desde lo último que se mira hasta la multiplicación. */
const salta = (
  id: string,
  pieza: IdPieza,
  de: V3,
  forma: Forma,
  luz: number,
  { arco = 0.6, tendida = true }: { arco?: number; tendida?: boolean } = {},
): readonly Solido[] =>
  flecha(
    id,
    pieza,
    de,
    [xDelCodigo(forma), CODIGO.alto - 0.1, delanteDelCodigo(forma)],
    { arco, radio: 0.09, tendida },
    { luz: tendida ? luz : 0, turno: 0.6 },
  );

// — Lo que hay en la memoria, forma por forma ——————————————————————————————————————————————————————————————————————

/** El borde de atrás y el de delante de un renglón que tiene el centro en `z`. */
const atras = (z: number): number => z - HONDO / 2 + 0.15;
const delante = (z: number): number => z + HONDO / 2 - 0.1;

function conFunction(estado: Estado): readonly Solido[] {
  const luz = luzDe(estado, 'function');
  const { x } = CAMINOS.function;
  // Fuera del camino, porque solo hace falta a veces, y más atrás, para no dar sombra a lo que dicen los renglones.
  const torre = [x - 4.3, -10.2] as const;
  const y = SUELO + 0.15;
  const renglon = (i: number): number => -2.7 - i * HONDO;
  const centro = renglon(1.5);
  const hueco = (id: string, i: number, desde: number): Solido => ({
    ...bytes(
      id,
      'function/bufer',
      [x, y, renglon(i)],
      { desde, cuantos: 1 },
      { material: 'carton', alto: 0.15, tono: 0.2 },
    ),
    copias: { cuantas: [RENGLON - desde, 1, 1], paso: [BYTE, 0, 0] },
  });
  return [
    // De papel, como los renglones, igual que la de las tablas es de cartón.
    caja('function-escala', 'function', [torre[0], 0, centro + 0.6], [4.3, 0.2, 4], 'papel', {
      impresos: ['cada', 'renglón', '8 bytes'].map((dice, i) =>
        letra(dice, 0.95, [0, (i - 1) * 1.2], { letra: 'interfaz' }),
      ),
      turno: 0,
    }),
    plancha('function-base', 'function', [x, SUELO, centro], 4, 'plastico', 0.6),
    bytes('function-dato', 'function/bufer', [x, y, renglon(0)], { cuantos: 4, dice: '128' }, { luz }),
    hueco('function-hueco-0', 0, 4),
    hueco('function-hueco-1', 1, 0),
    bytes('function-gestor', 'function/gestor', [x, y, renglon(2)], { dice: 'copiar' }, { luz }),
    bytes('function-invocador', 'function/invocador', [x, y, renglon(3)], { dice: 'llamar' }, { luz }),
    // Por fuera de los renglones, para no pasar por encima de lo que dicen.
    ...pregunta(estado, 'function', [x + (RENGLON * BYTE) / 2 + 0.05, y + 0.3, renglon(3)], 0),
    ...salta('function-salta', 'function/invocador', [x, y + GRUESO, atras(renglon(3))], 'function', luz, {
      arco: 1,
    }),
    // Lo que no cabe: ocho pisos, cada uno como el `std::function` entero. Son 256 bytes.
    plancha('function-plancha', 'function/fuera', [torre[0], SUELO, torre[1]], 4, 'laca', 0.3),
    ...Array.from({ length: 8 }, (_, piso) =>
      caja(
        `function-piso-${String(piso)}`,
        'function/fuera',
        [torre[0], y + piso * 0.3, torre[1]],
        [RENGLON * BYTE - 0.06, 0.27, 4 * HONDO - 0.1],
        'electrodo',
        {
          tono: piso % 2 === 0 ? 0.35 : 0,
          luz: 0.5 * luz,
          aparte: [0, 0.35 * piso, 0],
          turno: 0.5,
        },
      ),
    ),
    caja('function-si-no', 'function/fuera', [torre[0], y + 2.4, torre[1]], [3.7, 0.15, 3.2], 'papel', {
      impresos: [letra('si no', 1.12, [0, -0.72]), letra('cabe', 1.12, [0, 0.72])],
      luz,
      aparte: [0, 2.6, 0],
      turno: 0.5,
    }),
    ...flecha(
      'function-fuera',
      'function/bufer',
      [x - (RENGLON * BYTE) / 2 + 0.4, y + 0.2, renglon(1)],
      [torre[0] + 0.8, y + 0.4, torre[1] + 2 * HONDO],
      { arco: 0.4, radio: 0.09, material: 'estaño' },
      { luz, turno: 0.4 },
    ),
  ];
}

function conVirtual(estado: Estado): readonly Solido[] {
  const { x } = CAMINOS.virtual;
  const { llega } = estado;
  const toda = luzDe(estado, 'virtual');
  const luz = (cual: string): number => Math.max(toda, luzDe(estado, cual));
  const y = SUELO + 0.15;
  const puntero = -2.65;
  const objeto = [-5.1, -5.1 - HONDO] as const;
  const tabla = [-9.1, -9.1 - HONDO, -9.1 - 2 * HONDO] as const;
  // Por la derecha, encima del relleno, que no dice nada.
  const lado = x + (RENGLON / 2 - 1) * BYTE;
  return [
    bytes(
      'virtual-puntero',
      'virtual/puntero',
      [x, SUELO, puntero],
      { dice: 'objeto' },
      { luz: luz('puntero-de-la-capa') },
    ),
    ...pregunta(estado, 'virtual', [x + 1.2, SUELO + GRUESO, delante(puntero)], 0.3),
    ...flecha(
      'virtual-al-objeto',
      'virtual/puntero',
      [x, SUELO + GRUESO, atras(puntero)],
      [x, y + GRUESO, delante(objeto[0])],
      { arco: 0.5, radio: 0.09 },
      { luz: luz('puntero-de-la-capa'), turno: 0.4 },
    ),
    plancha('virtual-plancha', 'virtual/objeto', [x, SUELO, (objeto[0] + objeto[1]) / 2], 2, 'laca', 0.3),
    bytes(
      'virtual-de-quien',
      'virtual/objeto/tabla',
      [x, y, objeto[0]],
      { dice: 'tabla' },
      { luz: luz('direccion-de-la-tabla') },
    ),
    bytes(
      'virtual-dato',
      'virtual/objeto/dato',
      [x, y, objeto[1]],
      { cuantos: 4, dice: '128' },
      { luz: toda },
    ),
    {
      ...bytes(
        'virtual-relleno',
        'virtual/objeto/dato',
        [x, y, objeto[1]],
        { desde: 4, cuantos: 1 },
        { material: 'carton', alto: 0.15, tono: -0.2 },
      ),
      copias: { cuantas: [4, 1, 1], paso: [BYTE, 0, 0] },
    },
    ...flecha(
      'virtual-a-la-tabla',
      'virtual/objeto/tabla',
      [lado, y + GRUESO, atras(objeto[0]) + 0.1],
      [lado, y + GRUESO, delante(tabla[0])],
      { arco: 0.5, radio: 0.09, tendida: llega >= 2 },
      { luz: llega >= 2 ? luz('direccion-de-la-tabla') : 0, turno: 0.5 },
    ),
    plancha('virtual-lomo', 'virtual/tabla', [x, SUELO, tabla[1]], 3, 'oxido', -0.5),
    ...tabla
      .slice(0, 2)
      .map((z, i) =>
        bytes(`virtual-destruye-${String(i)}`, 'virtual/tabla', [x, y, z], { dice: '~' }, { luz: toda }),
      ),
    bytes('virtual-con', 'virtual/tabla/con', [x, y, tabla[2]], { dice: 'con' }, { luz: luz('con') }),
    ...salta(
      'virtual-salta',
      'virtual/tabla/con',
      [x, y + GRUESO, atras(tabla[2])],
      'virtual',
      Math.max(luz('con'), luzDe(estado, 'codigo-virtual')),
      { tendida: llega >= 3 },
    ),
  ];
}

function conPuntero(estado: Estado): readonly Solido[] {
  const { x } = CAMINOS.puntero;
  const luz = luzDe(estado, 'puntero');
  const z = -2.65;
  return [
    bytes('puntero-direccion', 'puntero', [x, SUELO, z], { dice: 'código' }, { luz }),
    ...pregunta(estado, 'puntero', [x + 1.2, SUELO + GRUESO, delante(z)], 0.3),
    ...salta('puntero-salta', 'puntero', [x, SUELO + GRUESO, atras(z)], 'puntero', luz, { arco: 1 }),
  ];
}

/** Los otros dos bucles del `switch`, y la palanca que dice cuál toca. La palanca es el byte. */
function conEnum(estado: Estado): readonly Solido[] {
  const pieza = 'enum';
  const x = xDelCodigo('enum');
  const luz = luzDe(estado, 'enum');
  const primero = codigoEn('enum');
  const hondo = 2.4;
  const otros = [1, 2].map((i) => primero - CODIGO.fondo / 2 + hondo / 2 - i * (hondo + 0.25));
  const [cerca, lejos] = [primero, otros[1] ?? primero];
  const carril = x + CODIGO.ancho / 2 + 0.6;
  return [
    ...['f+t', 'f-t'].flatMap((dice, i) => {
      const z = otros[i] ?? primero;
      const mas = { aparte: [0, 0.6, 0], turno: 0.5 } as const;
      return [
        caja(`enum-otro-${String(i)}`, pieza, [x, 0, z], [CODIGO.ancho, 0.4, hondo], 'ceramica', {
          tono: -0.1,
          ...mas,
        }),
        rotulo(`enum-otro-${String(i)}-dice`, pieza, [x, 0.4, z], dice, {
          cuerpo: CUERPO_DE_FORMULA,
          ...mas,
        }),
      ];
    }),
    caja(
      'enum-carril',
      pieza,
      [carril, 0, (cerca + lejos) / 2],
      [0.4, 0.2, cerca - lejos + 1.4],
      'plastico',
      {
        tono: 0.5,
        turno: 0.2,
      },
    ),
    caja('enum-palanca', pieza, [carril - 0.2, 0.2, primero], [1.1, 0.5, 1.1], 'cobre', {
      luz,
      aparte: [0, 0.5, 0],
      turno: 0.4,
    }),
    caja('enum-byte', pieza, [carril, 0.7, primero], [BYTE, 0.9, BYTE], 'papel', {
      luz,
      aparte: [0, 0.5, 0],
      turno: 0.4,
    }),
  ];
}

const conPlantilla = (estado: Estado): readonly Solido[] => [
  bytes(
    'plantilla-dato',
    'plantilla/dato',
    [CAMINOS.plantilla.x, CODIGO.alto, codigoEn('plantilla') - 1.2],
    { desde: 2, cuantos: 4, dice: '128' },
    { alto: 0.3, luz: luzDe(estado, 'plantilla'), aparte: [0, 2.2, 0], turno: 0.8 },
  ),
];

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...fila(estado),
  ...FORMAS.flatMap((forma) => [...camino(estado, forma), ...multiplicacion(estado, forma)]),
  ...conFunction(estado),
  ...conVirtual(estado),
  ...conPuntero(estado),
  ...conEnum(estado),
  ...conPlantilla(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -5, altura: 50 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 0.01,
  pose: POSE,
  solidos: solidosDe(estado),
});
