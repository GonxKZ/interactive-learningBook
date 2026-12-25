/**
 * La misma casa, dos veces. Al fondo son objetos, cada uno en su plancha verde porque se pidió aparte, y unidos por hilos.
 * Delante es un array, con las siete piezas en columnas seguidas y otra tira donde se escribe dónde cae cada una. A su
 * derecha está la casa, que es lo que sale en la pantalla con las dos maneras.
 *
 * La memoria va a la misma escala en los dos lados. Los objetos se leen en renglones de ocho bytes, y en el array cada
 * columna son dieciséis, de cuatro en cuatro. Debajo asoman las líneas de caché, de cuatro columnas cada una.
 *
 * Una unidad es un centímetro de papel.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Las siete piezas de `siete.cpp`, en el orden del array. El padre de la primera es −1, porque no tiene. */
export const PIEZAS = [
  { padre: -1, x: 100, y: 50, dibujo: false },
  { padre: 0, x: 0, y: 10, dibujo: false },
  { padre: 1, x: 0, y: 0, dibujo: true },
  { padre: 1, x: 2, y: 2, dibujo: true },
  { padre: 0, x: 20, y: 10, dibujo: false },
  { padre: 4, x: 0, y: 0, dibujo: true },
  { padre: 4, x: 2, y: 2, dibujo: true },
] as const;
type Sitio = 0 | 1 | 2 | 3 | 4 | 5 | 6;
const SITIOS = [0, 1, 2, 3, 4, 5, 6] as const satisfies readonly Sitio[];

/** Dónde cae en la pantalla: lo suyo más lo de su padre, que ya está colocado. */
export const enPantalla = (sitio: Sitio): { readonly x: number; readonly y: number } => {
  const { padre, x, y } = PIEZAS[sitio];
  const suyo = SITIOS.find((uno) => uno === padre);
  if (suyo === undefined) return { x, y };
  const grupo = enPantalla(suyo);
  return { x: x + grupo.x, y: y + grupo.y };
};

export interface Estado {
  /** Hasta qué sitio del array se ha colocado. */
  readonly colocadas: number;
  /** Lo que se ha llegado a ver de la casa, por el sitio que tiene en el array. */
  readonly vistas: readonly Sitio[];
  readonly luces: readonly string[];
}

export const REPOSO: Estado = { colocadas: 7, vistas: SITIOS, luces: [] };

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'de-puntero-en-puntero': [
    { ...REPOSO, vistas: [0], luces: ['casa'] },
    { ...REPOSO, vistas: [0], luces: ['hijos'] },
    { ...REPOSO, vistas: [0, 1], luces: ['ventana-1'] },
    { ...REPOSO, vistas: [0, 1, 2], luces: ['dibujo-2'] },
    { ...REPOSO, vistas: [0, 1, 2], luces: ['tabla'] },
  ],
  'de-principio-a-fin': [
    { colocadas: 1, vistas: [0], luces: ['sitio-0'] },
    { colocadas: 2, vistas: [0, 1], luces: ['sitio-1', 'sale-1'] },
    { colocadas: 3, vistas: [0, 1, 2], luces: ['sitio-2', 'sale-2', 'vista-2'] },
    { colocadas: 4, vistas: [0, 1, 2, 3], luces: ['linea'] },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

// — Las medidas ———————————————————————————————————————————————————————————————————————————————————————————————————

const BYTE = 0.5;
/** Un renglón de un objeto son ocho bytes, y una casilla del array, cuatro. */
const RENGLON = 8 * BYTE;
const CASILLA = 4 * BYTE;
const HONDO = 1.15;
const GRUESO = 0.4;
const SUELO = 0.15;
const CUERPO = 1.05;

const luzDe = ({ luces }: Estado, ...nombres: readonly string[]): number =>
  nombres.some((uno) => luces.includes(uno)) ? 1 : 0;

/** Una casilla de memoria, con lo que hay en ella. Sin nada que decir es más fina y de cartón. */
const casilla = (
  id: string,
  pieza: IdPieza,
  [x, y, z]: V3,
  ancho: number,
  dice: string,
  { material = dice === '' ? 'carton' : 'papel', ...mas }: Mas & { material?: Material } = {},
): Solido =>
  caja(
    id,
    pieza,
    [x, y, z],
    [ancho - 0.07, dice === '' && material === 'carton' ? 0.15 : GRUESO, HONDO - 0.08],
    material,
    { impresos: dice === '' ? [] : [letra(dice, dice.length === 5 ? 1.13 : CUERPO)], ...mas },
  );

// — Con objetos ———————————————————————————————————————————————————————————————————————————————————————————————————

/** Las columnas, de izquierda a derecha: la casa con su array, las ventanas, los suyos, los dibujos y la tabla. */
const COLUMNA = [-11, -5.5, 0, 5.5, 11] as const;
const ALZA = { aparte: [0, 0.9, 0], turno: 0.3 } as const;

/** Un trozo de memoria pedido de una vez: su plancha y sus renglones, de delante atrás. */
function bloque(
  id: string,
  pieza: IdPieza,
  [x, z]: readonly [number, number],
  renglones: readonly (readonly string[])[],
  luz: number,
  { material = 'laca', tono = 0.3 }: { material?: Material; tono?: number } = {},
): readonly Solido[] {
  const hondo = renglones.length * HONDO;
  return [
    caja(id, pieza, [x, 0, z], [RENGLON + 0.3, SUELO, hondo + 0.3], material, { tono, turno: 0.1 }),
    ...renglones.flatMap((campos, i) =>
      campos.map((dice, j) =>
        casilla(
          `${id}-${String(i)}-${String(j)}`,
          pieza,
          [x + ((j + 0.5) / campos.length - 0.5) * RENGLON, SUELO, z - hondo / 2 + (i + 0.5) * HONDO],
          RENGLON / campos.length,
          dice,
          { luz, ...ALZA },
        ),
      ),
    ),
  ];
}

const renglonEn = (z: number, cuantos: number, i: number): number => z + (i + 0.5 - cuantos / 2) * HONDO;
const encima = SUELO + GRUESO;
const [IZQUIERDA, DERECHA] = [-RENGLON / 2 + 0.25, RENGLON / 2 - 0.25];

/** Un grupo: la dirección de su tabla, su sitio y un vector de tres punteros. Solo el primero dice algo aquí. */
const grupo = (sitio: Sitio): readonly (readonly string[])[] => {
  const { x, y } = PIEZAS[sitio];
  return [['tabla'], [String(x), String(y)], ['hijos'], [''], ['']];
};
const EL_VECTOR = 2;

/** Las dos ventanas, con su sitio en el array y su altura en la mesa. */
const VENTANAS = [
  { sitio: 1, z: -10.6 },
  { sitio: 4, z: -4 },
] as const satisfies readonly { sitio: Sitio; z: number }[];
const LA_CASA = -9.7;
const SUS_HIJOS = -4;
const LA_TABLA = -7.3;

/** El array de punteros de un grupo. En cada casilla empieza un hilo. */
const punteros = (id: string, pieza: IdPieza, x: number, z: number, luz: number): readonly Solido[] =>
  bloque(id, pieza, [x, z], [['•'], ['•']], luz);

const hilo = (
  id: string,
  pieza: IdPieza,
  [x0, z0]: readonly [number, number],
  [x1, z1]: readonly [number, number],
  luz: number,
  arco = 0.5,
): readonly Solido[] =>
  flecha(id, pieza, [x0, encima, z0], [x1, encima, z1], { arco, radio: 0.09 }, { luz, turno: 0.4 });

function objetos(estado: Estado): readonly Solido[] {
  const [xCasa, xVentana, xSuyos, xDibujo, xTabla] = COLUMNA;
  const luz = (cual: string): number => luzDe(estado, cual);
  const comparten = renglonEn(LA_TABLA, 3, 0);
  return [
    ...bloque('casa', 'objetos/casa', [xCasa, LA_CASA], grupo(0), luz('casa')),
    // Baja por encima de lo que queda del vector, que está en blanco.
    ...hilo(
      'casa-hijos',
      'objetos/casa',
      [xCasa + DERECHA - 0.3, renglonEn(LA_CASA, 5, EL_VECTOR) + 0.3],
      [xCasa + DERECHA - 0.3, renglonEn(SUS_HIJOS, 2, 0) - 0.3],
      Math.max(luz('casa'), luz('hijos')),
    ),
    ...punteros('hijos', 'objetos/hijos', xCasa, SUS_HIJOS, luz('hijos')),
    ...VENTANAS.flatMap(({ sitio, z }, i) => {
      const pieza = 'objetos/ventana';
      const suya = luz(`ventana-${String(sitio)}`);
      const dibujos = SITIOS.filter((uno) => PIEZAS[uno].padre === sitio);
      return [
        ...hilo(
          `hijos-${String(sitio)}`,
          'objetos/hijos',
          [xCasa + DERECHA, renglonEn(SUS_HIJOS, 2, i)],
          [xVentana + IZQUIERDA, renglonEn(z, 5, 0)],
          Math.max(suya, i === 0 ? luz('hijos') : 0),
        ),
        ...bloque(`ventana-${String(sitio)}`, pieza, [xVentana, z], grupo(sitio), suya),
        ...hilo(
          `ventana-${String(sitio)}-suyos`,
          pieza,
          [xVentana + DERECHA, renglonEn(z, 5, EL_VECTOR)],
          [xSuyos + IZQUIERDA, renglonEn(z, 2, 0)],
          suya,
        ),
        ...punteros(`suyos-${String(sitio)}`, pieza, xSuyos, z, suya),
        ...dibujos.flatMap((cual, j) => {
          const suyo = luz(`dibujo-${String(cual)}`);
          const [alli, { x, y }] = [z + (j - 0.5) * 3.1, PIEZAS[cual]];
          return [
            ...hilo(
              `suyos-${String(cual)}`,
              pieza,
              [xSuyos + DERECHA, renglonEn(z, 2, j)],
              [xDibujo + IZQUIERDA, renglonEn(alli, 2, 0)],
              suyo,
            ),
            ...bloque(
              `dibujo-${String(cual)}`,
              'objetos/dibujo',
              [xDibujo, alli],
              [['tabla'], [String(x), String(y)]],
              suyo,
            ),
            ...hilo(
              `dibujo-${String(cual)}-tabla`,
              'objetos/dibujo',
              [xDibujo + DERECHA, renglonEn(alli, 2, 0)],
              [xTabla + IZQUIERDA, comparten],
              cual === 2 ? Math.max(suyo, luz('tabla')) : 0,
              0.7,
            ),
          ];
        }),
      ];
    }),
    ...bloque('tabla', 'objetos/tabla', [xTabla, LA_TABLA], [['~'], ['~'], ['coloca']], luz('tabla'), {
      material: 'oxido',
      tono: -0.5,
    }),
  ];
}

// — En un array ———————————————————————————————————————————————————————————————————————————————————————————————————

const X0 = -8;
const xDe = (sitio: number): number => X0 + sitio * CASILLA;
/** De atrás adelante: el número del sitio, los cuatro campos, lo que asoma de cada línea y dónde ha caído. */
const FILA = {
  sitio: 0.95,
  padre: 2.65,
  x: 3.8,
  y: 4.95,
  dibujo: 6.1,
  linea: 7.2,
  enX: 8.7,
  enY: 9.85,
} as const;
const PLANCHA = 0.3;

const piezaDe = (sitio: Sitio): IdPieza =>
  sitio === 0 ? 'array/casa' : sitio === 1 ? 'array/ventana' : sitio === 2 ? 'array/dibujo' : 'array';

/** El rótulo de una fila, a la izquierda y tumbado en la mesa. */
const nombre = (
  id: string,
  pieza: IdPieza,
  z: number,
  renglones: readonly string[],
  { cuerpo = 0.95, hondo = HONDO }: { cuerpo?: number; hondo?: number } = {},
): Solido =>
  caja(id, pieza, [X0 - CASILLA / 2 - 2.05, 0, z], [3.8, 0.12, hondo - 0.12], 'papel', {
    impresos: renglones.map((dice, i) => letra(dice, cuerpo, [0, (i - (renglones.length - 1) / 2) * HONDO])),
    turno: 0,
  });

function enArray(estado: Estado): readonly Solido[] {
  const luzLinea = luzDe(estado, 'linea');
  const hondo = FILA.linea - FILA.padre + HONDO;
  const lineaEn = (cual: 0 | 1): V3 => [xDe(1.5 + 4 * cual), 0, (FILA.padre + FILA.linea) / 2];
  return [
    nombre('nombre-padre', 'array/padre', FILA.padre, ['padre']),
    nombre('nombre-x', 'array', FILA.x, ['x']),
    nombre('nombre-y', 'array', FILA.y, ['y']),
    nombre('nombre-dibujo', 'array', FILA.dibujo, ['dibujo']),
    nombre('nombre-linea', 'linea', FILA.linea, ['64 bytes'], { cuerpo: 0.72 }),
    ...([0, 1] as const).map((cual) =>
      caja(
        `linea-${String(cual)}`,
        'linea',
        lineaEn(cual),
        [4 * CASILLA - 0.12, PLANCHA, hondo - 0.1],
        'oro',
        {
          tono: cual === 0 ? 0.1 : -0.15,
          luz: cual === 0 ? luzLinea : 0,
          turno: 0,
        },
      ),
    ),
    ...SITIOS.flatMap((sitio) => {
      const { padre, x, y, dibujo } = PIEZAS[sitio];
      const pieza = piezaDe(sitio);
      const suya = Math.max(luzDe(estado, `sitio-${String(sitio)}`), sitio < 4 ? 0.6 * luzLinea : 0);
      const id = `sitio-${String(sitio)}`;
      const alli = (z: number): V3 => [xDe(sitio), PLANCHA, z];
      const mas = { luz: suya, aparte: [0, 0.8, 0], turno: 0.4 } as const;
      return [
        caja(id, pieza, [xDe(sitio), 0, FILA.sitio], [1.3, 0.2, 1], 'carton', {
          impresos: [letra(String(sitio), CUERPO)],
          ...mas,
        }),
        casilla(
          `${id}-padre`,
          'array/padre',
          alli(FILA.padre),
          CASILLA,
          String(padre).replace('-', '−'),
          mas,
        ),
        casilla(`${id}-x`, pieza, alli(FILA.x), CASILLA, String(x), mas),
        casilla(`${id}-y`, pieza, alli(FILA.y), CASILLA, String(y), mas),
        // Un byte dice si es un dibujo, y los otros tres no se usan.
        caja(
          `${id}-dibujo`,
          pieza,
          [xDe(sitio) - 1.5 * BYTE, PLANCHA, FILA.dibujo],
          [BYTE - 0.07, dibujo ? 0.6 : 0.15, HONDO - 0.08],
          dibujo ? 'cobre' : 'carton',
          mas,
        ),
        {
          ...caja(
            `${id}-relleno`,
            pieza,
            [xDe(sitio) - 0.5 * BYTE, PLANCHA, FILA.dibujo],
            [BYTE - 0.07, 0.1, HONDO - 0.08],
            'carton',
            { tono: -0.25, ...mas },
          ),
          copias: { cuantas: [3, 1, 1] as const, paso: [BYTE, 0, 0] as const },
        },
        // Lo que sale se escribe en la otra tira.
        ...flecha(
          `${id}-cae`,
          pieza,
          [xDe(sitio) + 0.55, PLANCHA + 0.1, FILA.dibujo + 0.4],
          [xDe(sitio) + 0.55, PLANCHA + GRUESO, FILA.enX - 0.35],
          { arco: 0.5, radio: 0.07, tendida: sitio < estado.colocadas },
          { luz: suya, turno: 0.4 },
        ),
        ...(padre < 0
          ? []
          : flecha(
              `${id}-su-padre`,
              'array/padre',
              [xDe(sitio) - 0.2, 0.1, FILA.sitio - 0.7],
              [xDe(padre) + 0.2, 0.1, FILA.sitio - 0.7],
              { arco: 0.4 + 0.16 * (sitio - padre), radio: 0.08 },
              { luz: luzDe(estado, `sale-${String(sitio)}`), turno: 0.2 },
            )),
      ];
    }),
  ];
}

/** El otro array, el que se escribe en cada fotograma. Lo que todavía no se ha colocado está en blanco. */
function pantalla(estado: Estado): readonly Solido[] {
  const pieza = 'array/pantalla';
  return [
    nombre('nombre-en-pantalla', pieza, (FILA.enX + FILA.enY) / 2, ['en la', 'pantalla'], {
      cuerpo: 0.72,
      hondo: 2 * HONDO,
    }),
    caja(
      'pantalla',
      pieza,
      [xDe(3), 0, (FILA.enX + FILA.enY) / 2],
      [7 * CASILLA + 0.3, PLANCHA, 2 * HONDO + 0.3],
      'plastico',
      { tono: 0.4, turno: 0 },
    ),
    ...SITIOS.flatMap((sitio) => {
      const { x, y } = enPantalla(sitio);
      const esta = sitio < estado.colocadas;
      const luz = esta ? luzDe(estado, `sitio-${String(sitio)}`) : 0;
      return (
        [
          ['x', FILA.enX, x],
          ['y', FILA.enY, y],
        ] as const
      ).map(([eje, z, vale]) =>
        casilla(
          `pantalla-${String(sitio)}-${eje}`,
          pieza,
          [xDe(sitio), PLANCHA, z],
          CASILLA,
          esta ? String(vale) : '',
          { luz, aparte: [0, 0.8, 0], turno: 0.4 },
        ),
      );
    }),
  ];
}

// — La casa ———————————————————————————————————————————————————————————————————————————————————————————————————————

/** Dónde está dibujada, y cuánto mide en ella un punto de la pantalla. */
const DIBUJO = { x: 10.95, z: 5.6, punto: 0.16 } as const;
/** El sitio de la casa, 100, 50: la esquina de la fachada, por debajo del alero. */
const ESQUINA = [DIBUJO.x - 2.7, DIBUJO.z - 1.6] as const;
const MARCO = 2.2;

/** El centro de algo que empieza donde dice la pantalla y mide eso. */
const dondeCae = (sitio: Sitio, [ancho, fondo]: readonly [number, number], margen: number) => {
  const { x, y } = enPantalla(sitio);
  return [
    ESQUINA[0] + (x - PIEZAS[0].x) * DIBUJO.punto + margen + ancho / 2,
    ESQUINA[1] + (y - PIEZAS[0].y) * DIBUJO.punto + margen + fondo / 2,
  ] as const;
};

/** La fachada recortada en papel, y en ella las dos ventanas, cada una con su cristal y su cortina. */
function casaDibujada({ vistas, luces }: Estado): readonly Solido[] {
  const pieza = 'array/pantalla';
  const alto = 0.25;
  const pared = alto + 0.18;
  /** Lo que aún no se ha visto se queda debajo de la mesa. */
  const siSeVe = (sitio: Sitio, solido: Solido): Solido =>
    vistas.includes(sitio) ? solido : { ...solido, en: [solido.en[0], 0.02, solido.en[2]] };
  return [
    caja('casa-mesa', pieza, [DIBUJO.x, 0, DIBUJO.z], [7.3, alto, 9.7], 'plastico', { tono: 0.4, turno: 0 }),
    {
      id: 'casa-fachada',
      pieza,
      forma: 'hoja',
      en: [DIBUJO.x, alto + 0.02, DIBUJO.z],
      grosor: 0.16,
      material: 'ceramica',
      tono: 0.35,
      hoja: {
        contorno: [
          [0, -4.4],
          [3.5, -1.6],
          [2.9, -1.6],
          [2.9, 4.3],
          [-2.9, 4.3],
          [-2.9, -1.6],
          [-3.5, -1.6],
        ],
      },
    },
    caja('casa-puerta', pieza, [DIBUJO.x, pared, DIBUJO.z + 3.4], [1.1, 0.12, 1.7], 'cobre', { tono: -0.4 }),
    ...VENTANAS.flatMap(({ sitio }) => {
      const [mx, mz] = dondeCae(sitio, [MARCO, MARCO], 0);
      return [
        siSeVe(
          sitio,
          caja(`vista-${String(sitio)}`, pieza, [mx, pared, mz], [MARCO, 0.12, MARCO], 'papel', {
            turno: 0.2,
          }),
        ),
        ...SITIOS.filter((uno) => PIEZAS[uno].padre === sitio).map((cual, i): Solido => {
          // El cristal llena el marco. La cortina empieza dos puntos más allá, y va por delante.
          const mide = i === 0 ? ([1.9, 1.9] as const) : ([0.7, 1.5] as const);
          const [x, z] = dondeCae(cual, mide, 0.15);
          const luz = luces.includes(`vista-${String(cual)}`) ? 0.7 : 0;
          return siSeVe(
            cual,
            caja(
              `vista-${String(cual)}`,
              pieza,
              [x, pared + 0.12 + 0.08 * i, z],
              [mide[0], 0.08, mide[1]],
              i === 0 ? 'laca' : 'electrodo',
              { tono: i === 0 ? 0.8 : 0.4, luz, turno: 0.3 },
            ),
          );
        }),
      ];
    }),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...objetos(estado),
  ...enArray(estado),
  ...pantalla(estado),
  ...casaDibujada(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: 0, altura: 58 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 0.01,
  pose: POSE,
  solidos: solidosDe(estado),
});
