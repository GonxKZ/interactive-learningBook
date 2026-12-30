/**
 * De izquierda a derecha, el procesador, la tarjeta y el monitor.
 *
 * En medio de la tarjeta están los cuatro planos, en escalera, y cada fila es uno. Las columnas son direcciones: delante,
 * en la ventana, está su número, y detrás, sus cuatro bytes. A la izquierda de cada plano están su latch y su bit del Map
 * Mask, que es una barrera. Delante de los latches, el Read Map tiene un brazo que toca el del plano que se lee. A la
 * derecha sale lo que lee la tarjeta, que va a la paleta y de ahí a la pantalla.
 *
 * Los números de la primera línea de la imagen son los que hay en los planos, repartidos como los reparte el modo X. Qué
 * hay en cada paso sale de `casos.ts`.
 *
 * Una unidad es un centímetro de papel.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import type { Color, Estado, Plano } from './casos.ts';
import { CASOS, CIELO, COLUMNAS, CUATRO, DIBUJO, EL_ROJO, NUBE, REPOSO, ROJO } from './casos.ts';

export { REPOSO } from './casos.ts';
export const estadoDelPaso = pasosDe(CASOS) satisfies EstadoDelPaso<Estado>;

/** Los colores de las primeras casillas. El de la 4 es el del ejemplo, y puede cambiar. */
const COLORES: readonly (readonly [Material, number])[] = [
  ['resina', 0],
  ['oxido', -0.35],
  ['oro', 0],
  ['laca', 0.3],
  ['cobre', 0.1],
  ['papel', 0.4],
];
/** Con qué se pinta la casilla 4: si lleva verde, de verde, y si no, de rojo. */
const conQue = ([, verde]: Color): readonly [Material, number] =>
  verde > 0 ? ['laca', 0.5] : ['cobre', 0.1];

/** El material y el tono de un número de casilla, con el color que tenga la 4. */
function colorDe(cual: number, cuatro: Color): readonly [Material, Mas] {
  const [material, tono] = cual === EL_ROJO ? conQue(cuatro) : (COLORES[cual] ?? ['resina', 0]);
  return [material, { tono }];
}

// — La tarjeta —————————————————————————————————————————————————————————————————————————————————————————————————

const PLACA = 0.4;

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
    fondo = 1.6,
    cuerpo = 1.3,
    material = 'papel',
    ...mas
  }: Mas & {
    ancho?: number;
    fondo?: number;
    cuerpo?: number;
    material?: Material;
  } = {},
): Solido {
  const vacia = texto === '';
  return caja(id, pieza, en, [ancho, vacia ? 0.08 : 0.3, fondo], vacia ? 'carton' : material, {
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
  CUATRO.flatMap((plano): readonly Solido[] => {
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
            letra(`plano ${String(plano)}`, 0.75, [EN_X.resto + 0.05 - (izquierda + derecha) / 2, 0], {
              letra: 'interfaz',
              tinta: 'claro',
            }),
          ],
          ...sube,
        },
      ),
      // Los cuatro bytes de la dirección 1 van sobre un fondo de otro color.
      caja(`direccion-${String(plano)}`, 'direccion', [enX(1), y, z], [1.86, 0.06, 1.9], 'oro', sube),
      ...CUATRO.map((direccion) =>
        casilla(
          `byte-${String(plano)}-${String(direccion)}`,
          direccion === 1 ? 'direccion' : 'plano',
          [enX(direccion), y, z],
          String(estado.tarjeta.memoria[4 * direccion + plano] ?? CIELO),
          {
            ...(direccion === 1 ? {} : { ejemplar: String(plano) }),
            tono: direccion === 1 ? 0.3 : -0.05,
            luz: estado.nuevas.includes(4 * direccion + plano) ? 1 : 0,
            ...sube,
          },
        ),
      ),
    ];
  });

/**
 * El marco de la lectura: sube por la escalera y rodea los cuatro bytes de una dirección. Si lee una de las que no se
 * dibujan, se va a la derecha y rodea los nombres de los planos, que ocupan su sitio.
 */
function lector(estado: Estado): readonly Solido[] {
  const pieza = 'lector';
  const fuera = estado.lee === 'otras';
  const [x, medio] = estado.lee === 'otras' ? [EN_X.resto + 0.08, 1.8] : [enX(estado.lee), 0.94];
  const luz = luzDe(estado, 'lector', 'sale');
  const [delante, detras] = [fondoDelPlano(0) + 1.12, fondoDelPlano(3) - 1];
  const sube = (alturaDelPlano(3) - alturaDelPlano(0)) / (delante - detras);
  /** Un punto de sus barras largas, que suben lo mismo que la escalera. Sobre los nombres van pegadas a cada plano. */
  const punto = (lado: number, z: number, plano: number): V3 => [
    x + lado,
    fuera ? alturaDelPlano(plano) + 0.14 : alturaDelPlano(0) + 0.42 + (delante - z) * sube,
    z,
  ];
  const barra = (id: string, en: V3, hasta: V3, plano: number, arco = 0): Solido => ({
    id,
    pieza,
    forma: 'hilo',
    en,
    hasta,
    radio: 0.11,
    arco,
    material: 'oro',
    luz,
    ...alSeparar(plano),
  });
  const sale = (plano: Plano): Solido =>
    casilla(
      `sale-${String(plano)}`,
      pieza,
      [EN_X.sale, alturaDelPlano(plano), fondoDelPlano(plano)],
      String(estado.sale[plano]),
      {
        luz: Math.max(luzDe(estado, 'lector'), plano === 2 ? luzDe(estado, 'sale') : 0),
        ...alSeparar(plano),
      },
    );
  return [
    ...CUATRO.flatMap((plano) =>
      [-medio, medio].map((lado) =>
        barra(
          `marco-${lado < 0 ? 'izquierdo' : 'derecho'}-${String(plano)}`,
          punto(lado, plano === 0 ? delante : fondoDelPlano(plano) + 1, plano),
          punto(lado, fondoDelPlano(plano) - 1, plano),
          plano,
        ),
      ),
    ),
    barra('marco-delante', punto(-medio, delante, 0), punto(medio, delante, 0), 0),
    barra('marco-detras', punto(-medio, detras, 3), punto(medio, detras, 3), 3),
    ...CUATRO.flatMap((plano) => [pie(`sale-pie-${String(plano)}`, pieza, EN_X.sale, plano), sale(plano)]),
    barra(
      'sale-cable',
      punto(medio, detras, 3),
      [EN_X.sale, alturaDelPlano(3) + 0.1, detras + 0.1],
      3,
      fuera ? 0.25 : 0.5,
    ),
    // La copia que hace del inicio al empezar cada imagen. Es la que usa, aunque los registros cambien después.
    caja('lector-copia-pie', pieza, [EN_X.sale + 0.4, PLACA, 2.5], [2.7, 0.3, 1.1], 'estaño', {
      tono: -0.3,
      turno: 0,
    }),
    casilla('lector-copia', pieza, [EN_X.sale + 0.4, PLACA + 0.3, 2.5], estado.copia, {
      ancho: 2.7,
      fondo: 1.1,
      cuerpo: 1,
      luz: luzDe(estado, 'copia'),
      aparte: [0, 0.25, 0],
      turno: 0.3,
    }),
  ];
}

/** Los latches y las barreras del Map Mask, cada uno en la fila de su plano. */
const alLado = (estado: Estado): readonly Solido[] =>
  CUATRO.flatMap((plano): readonly Solido[] => {
    const [y, z] = [alturaDelPlano(plano), fondoDelPlano(plano)];
    const abierta = estado.tarjeta.mapMask[plano];
    return [
      pie(`latch-pie-${String(plano)}`, 'latches', EN_X.latch, plano),
      casilla(
        `latch-${String(plano)}`,
        'latches',
        [EN_X.latch, y, z],
        String(estado.tarjeta.latches?.[plano] ?? ''),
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

/** El número del Read Map, el brazo que toca el latch de ese plano y el hilo por el que su byte sale al bus. */
function readMap(estado: Estado): readonly Solido[] {
  const pieza = 'read-map';
  const plano = estado.tarjeta.readMap;
  const [x, z] = [EN_X.latch, 2.85];
  const luz = luzDe(estado, 'read-map');
  const hilo = (id: string, en: V3, hasta: V3, arco: number): Solido => ({
    id,
    pieza,
    forma: 'hilo',
    en,
    hasta,
    radio: 0.09,
    arco,
    material: 'cobre',
    luz,
    turno: 0.2,
  });
  return [
    caja('read-map-pie', pieza, [x, PLACA, z], [1.8, 0.12, 1.75], 'estaño', { tono: -0.3, turno: 0 }),
    casilla('read-map', pieza, [x, PLACA + 0.12, z], String(plano), {
      luz,
      aparte: [0, 0.6, 0],
      turno: 0.2,
    }),
    hilo(
      'read-map-brazo',
      [x - 0.7, alturaDelPlano(plano) + 0.32, fondoDelPlano(plano) + 0.45],
      [x - 0.7, PLACA + 0.42, z - 0.55],
      0.35 + 0.3 * plano,
    ),
    hilo('read-map-al-bus', [x + 0.55, PLACA + 0.3, z + 0.8], [x + 0.55, 0.5, DELANTE - 0.55], 0.15),
  ];
}

/** Los ocho bits del Bit Mask, dos en cada escalón, y los dos bytes de la dirección de inicio. */
function registros(estado: Estado): readonly Solido[] {
  const y = PLACA + 0.35;
  const x0 = EN_X.sale + 0.4;
  const inicio = [x0 - 0.74, x0 + 0.74];
  const [vale, encendido] = estado.tarjeta.bitMask === 0 ? (['0', false] as const) : (['1', true] as const);
  return [
    ...CUATRO.flatMap((plano): readonly Solido[] => [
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
        encendido ? 'cobre' : 'papel',
        {
          tono: encendido ? 0.35 : 0,
          luz: luzDe(estado, 'bit-mask'),
          impresos: [letra(vale, 0.95)],
          ...alSeparar(plano, 0.5),
        },
      );
    }),
    caja('registros-derecha', 'registros', [x0, PLACA, DELANTE], [3.1, 0.35, 2], 'aluminio', {
      tono: -0.4,
      turno: 0,
    }),
    ...inicio.map((x, i) =>
      casilla(`inicio-${String(i)}`, 'inicio', [x, y, DELANTE], estado.inicio[i] ?? '', {
        ancho: 1.42,
        cuerpo: 1.05,
        luz: luzDe(estado, 'inicio'),
        aparte: [0, 0.8, 0],
        turno: 0.3,
      }),
    ),
    {
      id: 'inicio-cable',
      pieza: 'inicio',
      forma: 'hilo',
      en: [x0, y + 0.1, DELANTE - 0.95],
      hasta: [x0, PLACA + 0.45, 3],
      radio: 0.1,
      arco: 0.15,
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
    ...CUATRO.map((direccion) =>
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
  const partes = ['rojo', 'verde', 'azul'] as const;
  const suColor = estado.casilla ?? ROJO;
  const [ux, uy, uz] = enLaPaleta(EL_ROJO);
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
    ...COLORES.map((_, cual) => {
      const [material, mas] = colorDe(cual, suColor);
      return caja(
        `color-${String(cual)}`,
        cual === EL_ROJO ? 'casilla' : 'dac',
        enLaPaleta(cual),
        [0.36, cual === EL_ROJO ? 0.75 : 0.35, 0.36],
        material,
        { ...mas, luz: cual === EL_ROJO && estado.casilla === null ? deLaCuatro : 0 },
      );
    }),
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
    casilla('casilla-numero', 'casilla', [PALETA.x - 2.95, PLACA, DELANTE], String(EL_ROJO), {
      ancho: 1.3,
      material: conQue(suColor)[0],
      tono: conQue(suColor)[1],
    }),
    ...partes.map((nombre, i): Solido => ({
      ...caja(
        `casilla-${nombre}`,
        'casilla',
        [PALETA.x - 1.25 + i * 1.95, PLACA, DELANTE],
        [1.85, 0.3, 2.1],
        'papel',
        { tono: 0.1, luz: luzDe(estado, 'casilla') },
      ),
      impresos: [
        // Sin mirar la casilla todavía no se sabe qué hay en ella.
        ...(estado.casilla === null ? [] : [letra(String(estado.casilla[i]), 1.1, [0, -0.35])]),
        letra(nombre, 0.55, [0, 0.62], { letra: 'interfaz' }),
      ],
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
  const { vale, donde } = estado.byte;
  const enLaVentana = enX(estado.pide ?? 1);
  const sitio: Readonly<Record<typeof donde, V3>> = {
    procesador: [x, 0.85, z - 1.75],
    ventana: [enLaVentana, PLACA + 0.3, DELANTE - HUECO_DEL_BYTE],
    entregado: [enLaVentana, PLACA + 0.05, DELANTE],
  };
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
    caja('byte', pieza, sitio[donde], donde === 'entregado' ? [0.2, 0.1, 0.2] : [1.25, 0.6, 1.25], 'cobre', {
      tono: 0.2,
      luz: donde === 'entregado' ? 0 : luzDe(estado, 'procesador', 'ventana'),
      impresos: donde === 'entregado' ? [] : [letra(vale, 1.05)],
      aparte: [0, donde === 'procesador' ? 1 : 0, 0],
      turno: 0.3,
    }),
  ];
}

const PANTALLA = { x: 19.4, z: -0.4, ancho: 6.8, alto: 4.25, abajo: 1.35, giro: -22 } as const;

/** Las columnas de la fila del haz en las que salen puntos sueltos al escribir la paleta a media imagen. */
const NEVADAS = [1, 3, 4, 9, 11, 12, 14] as const;

function monitor(estado: Estado): readonly Solido[] {
  const pieza = 'monitor';
  const { x, z, ancho, alto, abajo, giro } = PANTALLA;
  const { primera, desde, corrida, cuatro, haz, nieve } = estado.pantalla;
  const lado = ancho / COLUMNAS;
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
  /** Los que son cielo, o se han salido de la pantalla, no asoman por delante de él. */
  const punto = (id: string, columna: number, fila: number, color: number, luz = 0): Solido => {
    const seVe = color !== CIELO && columna >= 0 && columna < COLUMNAS && fila >= 0 && fila < DIBUJO.length;
    const [c, f] = [
      Math.min(COLUMNAS - 1, Math.max(0, columna)),
      Math.min(DIBUJO.length - 1, Math.max(0, fila)),
    ];
    const [material, mas] = colorDe(seVe ? color : CIELO, cuatro[f] ?? ROJO);
    return suya(
      id,
      [(c - (COLUMNAS - 1) / 2) * lado, abajo + alto - (f + 1) * lado, seVe ? 0.72 : 0.6],
      [lado, lado, 0.1],
      material,
      { ...mas, luz: seVe ? luz : 0 },
    );
  };
  /** Poca: en la pantalla lo que se mira es el color. */
  const encendido = 0.3 * luzDe(estado, 'punto');
  return [
    suya('monitor-pie', [0, 0, -0.6], [3.6, 0.4, 2.8], 'carton', { tono: -0.1 }),
    suya('monitor-cuello', [0, 0.4, -0.6], [1.6, 0.5, 1.6], 'carton', { tono: -0.25 }),
    suya('monitor-tubo', [0, 1.3, -2.1], [5.6, 4, 2.6], 'carton', { tono: -0.2 }),
    suya('monitor-marco', [0, 0.9, 0], [ancho + 1, alto + 0.9, 1.3], 'carton', { tono: 0.1 }),
    suya('monitor-cielo', [0, abajo, 0.65], [ancho, alto, 0.1], ...colorDe(CIELO, ROJO)),
    // La primera fila es la que está en los planos: sus puntos cambian de número. Los demás se corren con la imagen.
    ...primera.map((color, columna) =>
      punto(`punto-${String(columna)}-0`, columna, 0, color, estado.nuevas.includes(columna) ? encendido : 0),
    ),
    ...DIBUJO.flatMap((renglon, linea) =>
      Array.from(renglon, (letraDe, columna) => {
        const fila = linea - desde;
        return { linea, columna, fila, vale: letraDe === '.' ? CIELO : Number(letraDe) };
      }),
    )
      .filter(({ linea, vale }) => linea > 0 && vale !== CIELO)
      .map(({ linea, columna, fila, vale }) =>
        punto(
          `punto-${String(columna)}-${String(linea)}`,
          columna + (corrida[Math.max(0, fila)] ?? 0),
          fila,
          // Esa línea es ahora la primera, y ya está dibujada con los números de los planos.
          fila === 0 ? CIELO : vale,
        ),
      ),
    ...NEVADAS.map((columna, i) => punto(`nieve-${String(i)}`, columna, haz ?? 0, nieve ? NUBE : CIELO)),
    // El haz, encima de la fila que va a pintar. Entre una imagen y la siguiente está escondido detrás del marco.
    suya(
      'haz',
      haz === null ? [0, abajo - 0.3, 0.3] : [0, abajo + alto - haz * lado - 0.045, 0.8],
      [ancho, 0.09, 0.08],
      'ceramica',
      { tono: 0.8 },
    ),
    ...[-0.35, 0, 0.35].map((corre, i): Solido => ({
      id: `monitor-cable-${String(i)}`,
      forma: 'hilo',
      en: [PALETA.x + 3.5, PLACA + 0.25, PALETA.z + corre],
      hasta: [x - 1.7, 0.3, z - 1 + corre],
      radio: 0.09,
      arco: 0.35,
      material: 'cobre',
      luz: encendido,
      turno: 0,
    })),
  ];
}

function solidosDe(estado: Estado): readonly Solido[] {
  const [sx, sy, sz] = [EN_X.sale, alturaDelPlano(2), fondoDelPlano(2)];
  const [px, py, pz] = enLaPaleta(EL_ROJO);
  /** Hasta que se busca en la paleta, la flecha está sin tender. */
  const llega: V3 = estado.llega ? [px, py + 0.85, pz] : [sx + 1.4, sy + 0.2, sz];
  return [
    ...placa,
    ...procesador(estado),
    ...ventana(estado),
    ...registros(estado),
    ...alLado(estado),
    ...readMap(estado),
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
      llega,
      { arco: estado.llega ? 0.9 : 0.05, radio: 0.09 },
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
