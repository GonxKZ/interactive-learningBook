/**
 * De izquierda a derecha, el procesador, la tarjeta y el monitor.
 *
 * En medio de la tarjeta están los cuatro planos, en escalera, y cada fila es uno. Las columnas son direcciones: delante,
 * en la ventana, está su número, y detrás, sus cuatro bytes. A la izquierda de cada plano están su latch y su bit del Map
 * Mask, que es una barrera. A la derecha sale lo que lee la tarjeta, que va a la paleta y de ahí a la pantalla.
 *
 * Los números de la primera línea de la imagen son los que hay en los planos, repartidos como los reparte el modo X.
 *
 * Una unidad es un centímetro de papel.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Una dirección de las cuatro que se dibujan. */
type Direccion = 0 | 1 | 2 | 3;

export interface Estado {
  /** El píxel de la columna 6 ya es del color nuevo en la memoria, y ya se ve en el monitor. */
  readonly pintado: boolean;
  readonly visto: boolean;
  /** Los cuatro píxeles de la dirección 1 están también en la 3. */
  readonly copiado: boolean;
  /** Un bit por plano: el primero es el del plano 0. */
  readonly mapMask: readonly [boolean, boolean, boolean, boolean];
  /** Todos los bits del Bit Mask valen lo mismo. */
  readonly bitMask: 0 | 1;
  readonly latches: boolean;
  /** Dónde está el byte que manda el procesador. */
  readonly byte: 'procesador' | 'ventana' | 'entregado';
  readonly dice: readonly [string, string];
  /** La dirección que atiende la ventana, si la usa alguien. */
  readonly pide?: Direccion;
  readonly luces: readonly string[];
}

export const LATCHES_VACIOS = '';

/** Se ha pintado el píxel y se está viendo. */
export const REPOSO: Estado = {
  pintado: true,
  visto: true,
  copiado: false,
  mapMask: [false, false, true, false],
  bitMask: 1,
  latches: true,
  byte: 'entregado',
  dice: ['6/4 = 1', 'resto 2'],
  luces: [],
};

const SIN_PINTAR: Estado = {
  ...REPOSO,
  pintado: false,
  visto: false,
  latches: false,
  mapMask: [true, true, true, true],
  byte: 'procesador',
};
const CON_MASCARA: Estado = { ...SIN_PINTAR, mapMask: REPOSO.mapMask };
const COPIANDO: Estado = {
  ...REPOSO,
  mapMask: [true, true, true, true],
  bitMask: 0,
  latches: false,
  dice: ['lee', 'la 1'],
};

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'un-pixel': [
    { ...SIN_PINTAR, luces: ['procesador'] },
    { ...CON_MASCARA, luces: ['map-mask'] },
    { ...CON_MASCARA, byte: 'ventana', pide: 1, luces: ['ventana'] },
    { ...CON_MASCARA, byte: 'entregado', pide: 1, pintado: true, luces: ['nuevo'] },
    { ...REPOSO, latches: false, luces: ['lector', 'nuevo', 'punto'] },
  ],
  'copiar-cuatro': [
    { ...COPIANDO, dice: ['pone', 'todo a 0'], luces: ['bit-mask'] },
    { ...COPIANDO, pide: 1, luces: ['procesador', 'pide'] },
    { ...COPIANDO, pide: 1, latches: true, luces: ['latches', 'direccion'] },
    { ...COPIANDO, dice: ['escribe', 'en la 3'], pide: 3, latches: true, luces: ['procesador', 'pide'] },
    {
      ...COPIANDO,
      dice: ['escribe', 'en la 3'],
      pide: 3,
      latches: true,
      copiado: true,
      luces: ['latches', 'copia'],
    },
  ],
  'hasta-el-color': [
    { ...REPOSO, luces: ['nuevo', 'sale'] },
    { ...REPOSO, luces: ['sale', 'dac'] },
    { ...REPOSO, luces: ['casilla'] },
    { ...REPOSO, luces: ['casilla', 'punto'] },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

// — La imagen ——————————————————————————————————————————————————————————————————————————————————————————————————

/** Los colores de las primeras casillas. El 4 es el del ejemplo. */
const COLORES: readonly (readonly [Material, number])[] = [
  ['resina', 0],
  ['oxido', -0.35],
  ['oro', 0],
  ['laca', 0.3],
  ['cobre', 0.1],
  ['papel', 0.4],
];
const CIELO = 1;
const NUBE = 5;
export const EL_NUEVO = 4;

/** Una cometa delante de una nube. Cada letra es un número de casilla, y el punto, el cielo. */
const DIBUJO = [
  '...55545........',
  '..555442........',
  '....44422.......',
  '...4444222......',
  '....44422.......',
  '.....442........',
  '......4.........',
  '......3.........',
  '.......3........',
  '........3.3.....',
];

/** Lo que hay en cada píxel de la primera línea. */
export const linea = ({ pintado, copiado }: Pick<Estado, 'pintado' | 'copiado'>): readonly number[] => {
  const nueva = Array.from(DIBUJO[0] ?? '', (letraDe, x) => {
    if (letraDe === '.') return CIELO;
    return x === 6 && !pintado ? NUBE : Number(letraDe);
  });
  return nueva.map((color, x) => (copiado && x >= 12 ? (nueva[x - 8] ?? color) : color));
};

/** El byte de un plano en una dirección: el píxel de la columna `4 · dirección + plano`. */
export const byteEn = (
  estado: Pick<Estado, 'pintado' | 'copiado'>,
  plano: number,
  direccion: number,
): number => linea(estado)[4 * direccion + plano] ?? CIELO;

// — La tarjeta —————————————————————————————————————————————————————————————————————————————————————————————————

const PLACA = 0.4;
const PLANOS = [0, 1, 2, 3] as const;
const DIRECCIONES = [0, 1, 2, 3] as const;

const EN_X = {
  bitMask: -12.4,
  latch: -10.3,
  mapMask: -8.4,
  direccion: -6.1,
  paso: 1.95,
  resto: 2.35,
  sale: 5.4,
};
const DELANTE = 4.6;
/** La ventana es más honda que una casilla: delante, el número de la dirección, y detrás, donde cae el byte. */
const HUECO_DEL_BYTE = 1.35;

const alturaDelPlano = (plano: number): number => PLACA + 0.45 + 0.55 * plano;
const fondoDelPlano = (plano: number): number => 0.95 - 2 * plano;
const enX = (direccion: number): number => EN_X.direccion + EN_X.paso * direccion;
/** Al despiezar se separan los cuatro planos, y cada uno se lleva lo que hay en su fila. */
const alSeparar = (plano: number, mas = 0): Pick<Solido, 'aparte' | 'turno'> => ({
  aparte: [0, 0.75 * plano + mas, 0],
  turno: 0.2 + 0.15 * plano,
});

/** Encendido si alguno de esos nombres está entre las luces. */
const luzDe = ({ luces }: Estado, ...nombres: readonly string[]): number =>
  nombres.some((uno) => luces.includes(uno)) ? 1 : 0;

function casilla(
  id: string,
  pieza: IdPieza,
  en: V3,
  texto: string,
  {
    ancho = 1.6,
    cuerpo = 1.3,
    material = 'papel',
    ...mas
  }: Mas & {
    ancho?: number;
    cuerpo?: number;
    material?: Material;
  } = {},
): Solido {
  const vacia = texto === '';
  return caja(id, pieza, en, [ancho, vacia ? 0.08 : 0.3, 1.6], vacia ? 'carton' : material, {
    impresos: vacia ? [] : [letra(texto, cuerpo)],
    ...mas,
  });
}

/** El pie de lo que va en fila con un plano, para que quede a su altura. */
const pie = (id: string, pieza: IdPieza, x: number, plano: number): Solido =>
  caja(id, pieza, [x, PLACA, fondoDelPlano(plano)], [1.8, alturaDelPlano(plano) - PLACA, 1.8], 'estaño', {
    tono: -0.3,
    ...alSeparar(plano),
  });

const planos = (estado: Estado): readonly Solido[] =>
  PLANOS.flatMap((plano): readonly Solido[] => {
    const y = alturaDelPlano(plano);
    const z = fondoDelPlano(plano);
    const sube = alSeparar(plano);
    const izquierda = enX(0) - 1.05;
    const derecha = EN_X.resto + 2;
    return [
      caja(
        `plano-${String(plano)}`,
        'plano',
        [(izquierda + derecha) / 2, PLACA, z],
        [derecha - izquierda, y - PLACA, 1.9],
        'resina',
        {
          ejemplar: String(plano),
          tono: 0.5,
          impresos: [
            letra(`plano ${String(plano)}`, 0.75, [EN_X.resto + 0.15 - (izquierda + derecha) / 2, 0], {
              letra: 'interfaz',
              tinta: 'claro',
            }),
          ],
          ...sube,
        },
      ),
      // Los cuatro bytes de la dirección 1 van sobre un fondo de otro color.
      caja(`direccion-${String(plano)}`, 'direccion', [enX(1), y, z], [1.86, 0.06, 1.9], 'oro', sube),
      ...DIRECCIONES.map((direccion) =>
        casilla(
          `byte-${String(plano)}-${String(direccion)}`,
          direccion === 1 ? 'direccion' : 'plano',
          [enX(direccion), y, z],
          String(byteEn(estado, plano, direccion)),
          {
            ...(direccion === 1 ? {} : { ejemplar: String(plano) }),
            tono: direccion === 1 ? 0.3 : -0.05,
            luz: Math.max(
              direccion === 1 && plano === 2 ? luzDe(estado, 'nuevo') : 0,
              direccion === 1 ? luzDe(estado, 'direccion') : 0,
              direccion === 3 ? luzDe(estado, 'copia') : 0,
            ),
            ...sube,
          },
        ),
      ),
    ];
  });

/** El marco de la lectura: sube por la escalera y rodea los cuatro bytes de una dirección. */
function lector(estado: Estado): readonly Solido[] {
  const pieza = 'lector';
  const x = enX(1);
  const luz = luzDe(estado, 'lector', 'sale');
  const [delante, detras] = [fondoDelPlano(0) + 1.12, fondoDelPlano(3) - 1];
  /** Un punto de una de sus dos barras largas, que suben lo mismo que la escalera. */
  const punto = (lado: number, z: number): V3 => [
    x + lado,
    alturaDelPlano(0) + 0.42 + (delante - z) * ((alturaDelPlano(3) - alturaDelPlano(0)) / (delante - detras)),
    z,
  ];
  const barra = (id: string, en: V3, hasta: V3, plano: number): Solido => ({
    id,
    pieza,
    forma: 'hilo',
    en,
    hasta,
    radio: 0.11,
    material: 'oro',
    luz,
    ...alSeparar(plano),
  });
  const sale = (plano: number): Solido =>
    casilla(
      `sale-${String(plano)}`,
      pieza,
      [EN_X.sale, alturaDelPlano(plano), fondoDelPlano(plano)],
      String(byteEn({ ...estado, pintado: estado.visto }, plano, 1)),
      {
        luz: Math.max(luzDe(estado, 'lector'), plano === 2 ? luzDe(estado, 'sale') : 0),
        ...alSeparar(plano),
      },
    );
  return [
    ...PLANOS.flatMap((plano) =>
      [-0.94, 0.94].map((lado) =>
        barra(
          `marco-${lado < 0 ? 'izquierdo' : 'derecho'}-${String(plano)}`,
          punto(lado, plano === 0 ? delante : fondoDelPlano(plano) + 1),
          punto(lado, fondoDelPlano(plano) - 1),
          plano,
        ),
      ),
    ),
    barra('marco-delante', punto(-0.94, delante), punto(0.94, delante), 0),
    barra('marco-detras', punto(-0.94, detras), punto(0.94, detras), 3),
    ...PLANOS.flatMap((plano) => [pie(`sale-pie-${String(plano)}`, pieza, EN_X.sale, plano), sale(plano)]),
    {
      ...barra('sale-cable', punto(0.94, detras), [EN_X.sale, alturaDelPlano(3) + 0.1, detras + 0.1], 3),
      arco: 0.5,
    },
  ];
}

/** Los latches y las barreras del Map Mask, cada uno en la fila de su plano. */
const alLado = (estado: Estado): readonly Solido[] =>
  PLANOS.flatMap((plano): readonly Solido[] => {
    const [y, z] = [alturaDelPlano(plano), fondoDelPlano(plano)];
    const abierta = estado.mapMask[plano] ?? false;
    return [
      pie(`latch-pie-${String(plano)}`, 'latches', EN_X.latch, plano),
      casilla(
        `latch-${String(plano)}`,
        'latches',
        [EN_X.latch, y, z],
        estado.latches ? String(byteEn(estado, plano, 1)) : LATCHES_VACIOS,
        { luz: luzDe(estado, 'latches'), ...alSeparar(plano, 0.5) },
      ),
      pie(`map-mask-pie-${String(plano)}`, 'map-mask', EN_X.mapMask, plano),
      casilla(`map-mask-${String(plano)}`, 'map-mask', [EN_X.mapMask - 0.15, y, z], abierta ? '1' : '0', {
        ancho: 1.4,
        material: abierta ? 'cobre' : 'papel',
        tono: abierta ? 0.35 : 0,
        luz: luzDe(estado, 'map-mask'),
        ...alSeparar(plano, 0.5),
      }),
      caja(
        `barrera-${String(plano)}`,
        'map-mask',
        [EN_X.mapMask + 0.75, y - 0.2, z],
        [0.22, abierta ? 0.25 : 0.85, 1.7],
        'cobre',
        { luz: luzDe(estado, 'map-mask'), ...alSeparar(plano) },
      ),
    ];
  });

/** Los ocho bits del Bit Mask, dos en cada escalón, y los dos bytes de la dirección de inicio. */
function registros(estado: Estado): readonly Solido[] {
  const y = PLACA + 0.35;
  const x0 = EN_X.sale + 0.4;
  const inicio = [x0 - 0.74, x0 + 0.74];
  return [
    ...PLANOS.flatMap((plano): readonly Solido[] => [
      pie(`registros-pie-${String(plano)}`, 'registros', EN_X.bitMask, plano),
      // De cada escalón sale un hilo a su latch: estos bits dicen si se guarda lo que hay en él.
      {
        id: `bit-mask-hilo-${String(plano)}`,
        pieza: 'bit-mask',
        forma: 'hilo',
        en: [EN_X.bitMask + 0.6, alturaDelPlano(plano) + 0.12, fondoDelPlano(plano) - 0.75],
        hasta: [EN_X.latch - 0.75, alturaDelPlano(plano) + 0.12, fondoDelPlano(plano) - 0.75],
        radio: 0.08,
        material: 'cobre',
        ...alSeparar(plano),
      },
    ]),
    ...Array.from({ length: 8 }, (_, i) => {
      const plano = Math.floor(i / 2);
      return caja(
        `bit-mask-${String(i)}`,
        'bit-mask',
        [EN_X.bitMask, alturaDelPlano(plano), fondoDelPlano(plano) + 0.44 - 0.88 * (i % 2)],
        [1.4, 0.25, 0.84],
        estado.bitMask === 1 ? 'cobre' : 'papel',
        {
          tono: estado.bitMask === 1 ? 0.35 : 0,
          luz: luzDe(estado, 'bit-mask'),
          impresos: [letra(String(estado.bitMask), 0.95)],
          ...alSeparar(plano, 0.5),
        },
      );
    }),
    caja('registros-derecha', 'registros', [x0, PLACA, DELANTE], [3.1, 0.35, 2], 'aluminio', {
      tono: -0.4,
      turno: 0,
    }),
    ...inicio.map((x, i) =>
      casilla(`inicio-${String(i)}`, 'inicio', [x, y, DELANTE], '00', {
        ancho: 1.42,
        cuerpo: 1.05,
        aparte: [0, 0.8, 0],
        turno: 0.3,
      }),
    ),
    {
      id: 'inicio-cable',
      pieza: 'inicio',
      forma: 'hilo',
      en: [EN_X.sale, y, DELANTE - 1],
      hasta: [EN_X.sale, PLACA + 0.2, fondoDelPlano(0) + 0.9],
      radio: 0.1,
      arco: 0.2,
      material: 'cobre',
      turno: 0,
    },
  ];
}

/** La ventana: un marco con sus direcciones, cada una delante de sus cuatro bytes. */
function ventana(estado: Estado): readonly Solido[] {
  const pieza = 'ventana';
  const [izquierda, derecha] = [enX(0) - 1.1, EN_X.resto + 1.85];
  const [centro, ancho] = [(izquierda + derecha) / 2, derecha - izquierda];
  const [z, fondo] = [DELANTE - HUECO_DEL_BYTE / 2, 1.7 + HUECO_DEL_BYTE];
  const barra = (id: string, en: V3, mide: V3): Solido => caja(id, pieza, en, mide, 'oro', { turno: 0 });
  const hoja = (id: string, x: number, mide: number, texto: string, cuerpo: number, luz = 0): Solido =>
    caja(id, pieza, [x, PLACA, z], [mide, 0.3, fondo - 0.1], 'carton', {
      tono: 0.2,
      luz,
      impresos: [letra(texto, cuerpo, [0, HUECO_DEL_BYTE / 2])],
    });
  return [
    barra('ventana-delante', [centro, PLACA, z + fondo / 2 + 0.11], [ancho + 0.44, 0.5, 0.22]),
    barra('ventana-detras', [centro, PLACA, z - fondo / 2 - 0.11], [ancho + 0.44, 0.5, 0.22]),
    barra('ventana-izquierda', [izquierda - 0.11, PLACA, z], [0.22, 0.5, fondo]),
    barra('ventana-derecha', [derecha + 0.11, PLACA, z], [0.22, 0.5, fondo]),
    ...DIRECCIONES.map((direccion) =>
      hoja(
        `ventana-${String(direccion)}`,
        enX(direccion),
        1.8,
        String(direccion),
        1.3,
        estado.pide === direccion ? luzDe(estado, 'ventana', 'pide') : 0,
      ),
    ),
    hoja('ventana-resto', EN_X.resto + 0.1, 3.4, '… ffff', 0.85),
  ];
}

/** Las 256 casillas de la paleta. Las seis primeras llevan su color, y la 4 se enseña aparte. */
const PALETA = { x: 11.2, z: -1.9, paso: 0.41, lado: 16 } as const;
const enLaPaleta = (cual: number): V3 => [
  PALETA.x + ((cual % PALETA.lado) - (PALETA.lado - 1) / 2) * PALETA.paso,
  PLACA + 0.5,
  PALETA.z - (Math.floor(cual / PALETA.lado) - (PALETA.lado - 1) / 2) * PALETA.paso,
];

/** Un color por fila, y cada fila, del más oscuro al más claro. */
const FILAS: readonly (readonly [Material, number])[] = (
  ['oxido', 'resina', 'laca', 'cobre', 'oro', 'carton', 'papel', 'ceramica'] as const
).flatMap((material) => [[material, -0.35] as const, [material, 0.15] as const]);

function dac(estado: Estado): readonly Solido[] {
  const luz = luzDe(estado, 'dac');
  const deLaCuatro = luzDe(estado, 'casilla', 'dac');
  const partes = [
    ['rojo', '63'],
    ['verde', '0'],
    ['azul', '0'],
  ] as const;
  const [ux, uy, uz] = enLaPaleta(EL_NUEVO);
  return [
    caja('dac', 'dac', [PALETA.x, PLACA, PALETA.z], [7.1, 0.5, 7.1], 'plastico', {
      tono: 0.4,
      luz: luz * 0.2,
      turno: 0,
    }),
    ...FILAS.flatMap(([material, tono], fila) =>
      [0, 1, 2, 3].map((tramo): Solido => {
        // Las primeras de la fila de delante son las del ejemplo, y van aparte.
        const desde = fila === 0 && tramo < 2 ? COLORES.length : tramo * 4;
        const cuantas = fila === 0 && tramo < 2 ? (tramo === 0 ? 0 : 2) : 4;
        return {
          ...caja(
            `colores-${String(fila)}-${String(tramo)}`,
            'dac',
            enLaPaleta(fila * PALETA.lado + desde),
            [0.34, 0.12, 0.34],
            material,
            { tono: tono + (tramo - 1.5) * 0.22 },
          ),
          copias: { cuantas: [Math.max(1, cuantas), 1, 1], paso: [PALETA.paso, 0, 0] },
        };
      }),
    ),
    ...COLORES.map(([material, tono], cual) =>
      caja(
        `color-${String(cual)}`,
        cual === EL_NUEVO ? 'casilla' : 'dac',
        enLaPaleta(cual),
        [0.36, cual === EL_NUEVO ? 0.75 : 0.35, 0.36],
        material,
        { tono, luz: cual === EL_NUEVO ? deLaCuatro : 0 },
      ),
    ),
    {
      id: 'casilla-hilo',
      pieza: 'casilla',
      forma: 'hilo',
      en: [ux, uy + 0.7, uz],
      hasta: [PALETA.x - 2.95, PLACA + 0.35, DELANTE - 0.75],
      radio: 0.07,
      arco: 0.5,
      material: 'cobre',
      luz: deLaCuatro,
    },
    casilla('casilla-numero', 'casilla', [PALETA.x - 2.95, PLACA, DELANTE], String(EL_NUEVO), {
      ancho: 1.3,
      material: 'cobre',
      tono: 0.1,
      luz: luzDe(estado, 'casilla'),
    }),
    ...partes.map(([nombre, vale], i): Solido => ({
      ...caja(
        `casilla-${nombre}`,
        'casilla',
        [PALETA.x - 1.25 + i * 1.95, PLACA, DELANTE],
        [1.85, 0.3, 2.1],
        'papel',
        { tono: 0.1, luz: luzDe(estado, 'casilla') },
      ),
      impresos: [letra(vale, 1.1, [0, -0.35]), letra(nombre, 0.55, [0, 0.62], { letra: 'interfaz' })],
    })),
  ];
}

const placa: readonly Solido[] = [
  caja('placa', null, [1.1, 0, -0.1], [28.6, PLACA, 12.6], 'laca', { tono: 0.25, turno: 0 }),
  {
    ...caja('contactos', null, [-11.6, 0.08, 6.4], [0.42, 0.25, 0.8], 'oro', { turno: 0 }),
    copias: { cuantas: [22, 1, 1], paso: [0.68, 0, 0] },
  },
];

/** El procesador, con lo que está haciendo escrito encima, y el bus que llega a la ventana. */
function procesador(estado: Estado): readonly Solido[] {
  const pieza = 'procesador';
  const [x, z] = [-17.4, 2.5];
  const patas = (id: string, en: V3): Solido => ({
    ...caja(id, pieza, en, [0.3, 0.3, 0.5], 'estaño', { turno: 0 }),
    copias: { cuantas: [9, 1, 1], paso: [0.58, 0, 0] },
  });
  const donde: V3 =
    estado.byte === 'procesador'
      ? [x, 0.85, z - 1.75]
      : estado.byte === 'entregado'
        ? [enX(1), PLACA + 0.05, DELANTE]
        : [enX(1), PLACA + 0.3, DELANTE - HUECO_DEL_BYTE];
  return [
    caja('procesador', pieza, [x, 0.15, z], [5.8, 0.7, 5.8], 'plastico', { tono: 0.3, turno: 0 }),
    patas('patas-delante', [x - 4 * 0.58, 0, z + 3.05]),
    patas('patas-detras', [x - 4 * 0.58, 0, z - 3.05]),
    tarjeta(
      'procesador-dice',
      pieza,
      [x, 0.85, z + 0.85],
      { renglones: estado.dice, cuerpo: 1.02, ancho: 5.3, fondo: 3.2, grosor: 0.12 },
      { luz: luzDe(estado, 'procesador'), aparte: [0, 1, 0], turno: 0.3 },
    ),
    {
      ...caja(
        'bus',
        pieza,
        [(x + 2.9 + enX(0) - 1.2) / 2, 0.42, DELANTE - 0.6],
        [enX(0) - 1.2 - x - 2.9, 0.1, 0.16],
        'cobre',
        {
          turno: 0,
        },
      ),
      copias: { cuantas: [1, 1, 5], paso: [0, 0, 0.3] },
    },
    // El byte que viaja. Entregado, está ya en su plano, y aquí no queda nada.
    caja('byte', pieza, donde, estado.byte === 'entregado' ? [0.2, 0.1, 0.2] : [1.25, 0.6, 1.25], 'cobre', {
      tono: 0.2,
      luz: estado.byte === 'entregado' ? 0 : luzDe(estado, 'procesador', 'ventana'),
      impresos: estado.byte === 'entregado' ? [] : [letra(String(EL_NUEVO), 1.05)],
      aparte: [0, estado.byte === 'procesador' ? 1 : 0, 0],
      turno: 0.3,
    }),
  ];
}

const PANTALLA = { x: 19.4, z: -0.4, ancho: 6.8, alto: 4.25, abajo: 1.35, giro: -22 } as const;

function monitor(estado: Estado): readonly Solido[] {
  const pieza = 'monitor';
  const { x, z, ancho, alto, abajo, giro } = PANTALLA;
  const lado = ancho / 16;
  const angulo = (giro * Math.PI) / 180;
  /** Está un poco vuelto hacia quien mira: todo lo suyo gira con él. */
  const suya = (id: string, [a, y, b]: V3, mide: V3, material: Material, mas: Mas = {}): Solido =>
    caja(
      id,
      pieza,
      [x + a * Math.cos(angulo) + b * Math.sin(angulo), y, z - a * Math.sin(angulo) + b * Math.cos(angulo)],
      mide,
      material,
      { turno: 0, ...mas, giro: [0, giro, 0] },
    );
  const primera = linea({ pintado: estado.visto, copiado: estado.copiado });
  const puntos = DIBUJO.flatMap((renglon, fila) =>
    Array.from(renglon, (letraDe, columna) => ({
      fila,
      columna,
      color: fila === 0 ? (primera[columna] ?? CIELO) : letraDe === '.' ? CIELO : Number(letraDe),
      // Los de la copia están siempre, aunque al principio sean cielo.
      hay: letraDe !== '.' || (fila === 0 && columna >= 12),
    })),
  ).filter(({ hay }) => hay);
  return [
    suya('monitor-pie', [0, 0, -0.6], [3.6, 0.4, 2.8], 'carton', { tono: -0.1 }),
    suya('monitor-cuello', [0, 0.4, -0.6], [1.6, 0.5, 1.6], 'carton', { tono: -0.25 }),
    suya('monitor-tubo', [0, 1.3, -2.1], [5.6, 4, 2.6], 'carton', { tono: -0.2 }),
    suya('monitor-marco', [0, 0.9, 0], [ancho + 1, alto + 0.9, 1.3], 'carton', { tono: 0.1 }),
    suya('monitor-cielo', [0, abajo, 0.65], [ancho, alto, 0.1], ...colorDe(CIELO)),
    ...puntos.map(({ fila, columna, color }) => {
      const [material, mas] = colorDe(color);
      return suya(
        `punto-${String(columna)}-${String(fila)}`,
        // Los que son cielo no asoman por delante de él.
        [(columna - 7.5) * lado, abajo + alto - (fila + 1) * lado, color === CIELO ? 0.6 : 0.72],
        [lado, lado, 0.1],
        material,
        { ...mas, luz: fila === 0 && columna === 6 ? luzDe(estado, 'punto') : 0 },
      );
    }),
    ...[-0.35, 0, 0.35].map((corre, i): Solido => ({
      id: `monitor-cable-${String(i)}`,
      pieza,
      forma: 'hilo',
      en: [PALETA.x + 3.5, PLACA + 0.25, PALETA.z + corre],
      hasta: [x - 1.7, 0.3, z - 1 + corre],
      radio: 0.09,
      arco: 0.35,
      material: 'cobre',
      luz: luzDe(estado, 'punto'),
      turno: 0,
    })),
  ];
}

/** El material y el tono de una casilla de la paleta. */
function colorDe(cual: number): readonly [Material, Mas] {
  const [material, tono] = COLORES[cual] ?? ['resina', 0];
  return [material, { tono }];
}

function solidosDe(estado: Estado): readonly Solido[] {
  const [sx, sy, sz] = [EN_X.sale, alturaDelPlano(2), fondoDelPlano(2)];
  const [px, py, pz] = enLaPaleta(EL_NUEVO);
  return [
    ...placa,
    ...procesador(estado),
    ...ventana(estado),
    ...registros(estado),
    ...alLado(estado),
    caja(
      'planos',
      'planos',
      [(enX(0) + EN_X.resto) / 2, PLACA, fondoDelPlano(1.5)],
      [13.6, 0.12, 8.5],
      'estaño',
      {
        tono: -0.35,
        turno: 0,
      },
    ),
    ...planos(estado),
    ...lector(estado),
    ...dac(estado),
    ...flecha(
      'a-la-paleta',
      'lector',
      [sx + 0.8, sy + 0.2, sz],
      [px, py + 0.85, pz],
      { arco: 0.9, radio: 0.09 },
      { luz: luzDe(estado, 'sale', 'dac') },
    ),
    ...monitor(estado),
  ];
}

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: 0, altura: 46 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 0.01,
  pose: POSE,
  solidos: solidosDe(estado),
});
