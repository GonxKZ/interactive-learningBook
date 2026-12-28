/**
 * Un tren de doce vagones en dos filas. En cada uno va un montón de cubos, y cada cubo son tantos transistores como tenía
 * la G80 entera, así que en el suyo hay uno y en el último, trescientos cinco. Al lado del montón, lo que esa
 * generación traía nuevo. El último lleva dos montones, porque son dos chips.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import {
  caja,
  cartela,
  celdas,
  conCamara,
  flecha,
  letra,
  pasosDe,
  tarjeta,
} from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Lo que se ha hecho para que lleguen los datos, por orden. Un hilo va de cada cosa a la siguiente. */
const LOS_DATOS = [
  'fermi/cache',
  'pascal/hbm',
  'ampere/copia',
  'ada/l2',
  'hopper/grupo',
  'blackwell/cortos',
] as const;

export interface Estado {
  /** Por cuál de ellas va el recorrido. Con 0 no se está contando nada. */
  readonly van: number;
}

export const REPOSO: Estado = { van: 0 };

export const estadoDelPaso = pasosDe<Estado>({
  datos: LOS_DATOS.map((_, i) => ({ van: i + 1 })),
}) satisfies EstadoDelPaso<Estado>;

/** Millones de transistores del chip, según su ficha. */
const GENERACIONES = [
  { id: 'g80', nombre: 'G80', millones: 681 },
  { id: 'gt200', nombre: 'GT200', millones: 1400 },
  { id: 'fermi', nombre: 'Fermi', millones: 3000 },
  { id: 'kepler', nombre: 'Kepler', millones: 7100 },
  { id: 'maxwell', nombre: 'Maxwell', millones: 8000 },
  { id: 'pascal', nombre: 'Pascal', millones: 15_300 },
  { id: 'volta', nombre: 'Volta', millones: 21_100 },
  { id: 'turing', nombre: 'Turing', millones: 18_600 },
  { id: 'ampere', nombre: 'Ampere', millones: 54_200 },
  { id: 'ada', nombre: 'Ada', millones: 76_300 },
  { id: 'hopper', nombre: 'Hopper', millones: 80_000 },
  { id: 'blackwell', nombre: 'Blackwell', millones: 208_000 },
] as const;
type Generacion = (typeof GENERACIONES)[number]['id'];

const VAGON: V3 = [5.3, 0.4, 6.2];
const SUELO = VAGON[1];
const [ENTRE_VAGONES, ENTRE_FILAS] = [5.75, 8.3];
/** Los cubos: lo que miden, lo que hay de uno a otro y cuántos van en cada lado de un piso. */
const [CUBO, PASO, LADO] = [0.36, 0.4, 6];

/** El centro del vagón de cada una. Seis y seis. */
const vagonDe = (id: Generacion): V3 => {
  const lugar = GENERACIONES.findIndex((una) => una.id === id);
  return [((lugar % 6) - 2.5) * ENTRE_VAGONES, 0, (lugar < 6 ? -0.5 : 0.5) * ENTRE_FILAS];
};

/** Un sitio de un vagón, desde su centro. */
const en = (id: Generacion, x: number, z: number, y = SUELO): V3 => {
  const [deX, , deZ] = vagonDe(id);
  return [deX + x, y, deZ + z];
};

/** Un montón de cubos, piso a piso y con el centro donde se diga. Al último piso le pueden faltar filas, y a la última, cubos. */
function monton(id: string, pieza: string, [x, y, z]: V3, cuantos: number): readonly Solido[] {
  const [pisos, sobran] = [Math.floor(cuantos / LADO ** 2), cuantos % LADO ** 2];
  const [filas, sueltos] = [Math.floor(sobran / LADO), sobran % LADO];
  const [ancho, fondo] = [Math.min(LADO, cuantos), Math.min(LADO, Math.ceil(cuantos / LADO))];
  const bloque = (cual: string, piso: number, fila: number, cuantas: V3): readonly Solido[] =>
    cuantas.includes(0)
      ? []
      : [
          {
            ...caja(
              `${id}/${cual}`,
              pieza,
              [x - ((ancho - 1) * PASO) / 2, y + piso * PASO, z + (fila - (fondo - 1) / 2) * PASO],
              [CUBO, CUBO, CUBO],
              'silicio',
            ),
            copias: { cuantas, paso: [PASO, PASO, PASO] },
          },
        ];
  return [
    ...bloque('pisos', 0, 0, [LADO, pisos, LADO]),
    ...bloque('filas', pisos, 0, [LADO, 1, filas]),
    ...bloque('sueltos', pisos, filas, [sueltos, 1, 1]),
  ];
}

const enCubos = (millones: number): number => Math.round(millones / GENERACIONES[0].millones);

/** El vagón, su nombre y lo que lo engancha al siguiente. */
const vagones: readonly Solido[] = GENERACIONES.flatMap(({ id, nombre, millones }, i) => {
  const cubos = enCubos(millones);
  return [
    caja(`${id}/vagon`, id, en(id, 0, 0, 0), VAGON, 'carton', { tono: i % 2 === 0 ? 0 : -0.12 }),
    caja(`${id}/enganche`, null, en(id, ENTRE_VAGONES / 2, 0, 0.1), [0.9, 0.2, 0.9], 'oxido'),
    ...cartela(`${id}/nombre`, id, en(id, 0, 3.75, 0), { renglones: [nombre], cuerpo: 0.85, ancho: 5.3 }),
    ...(id === 'blackwell'
      ? [
          ...monton(`${id}/uno`, id, en(id, -1.32, 0), Math.floor(cubos / 2)),
          ...monton(`${id}/otro`, id, en(id, 1.32, 0), Math.ceil(cubos / 2)),
          caja(`${id}/union`, id, en(id, 0, 0), [0.6, 0.5, 1.7], 'cobre'),
        ]
      : monton(id, id, en(id, -1.35, 0), cubos)),
  ];
});

/** Muchas iguales en filas, con el centro donde se diga. */
const varias = (
  id: string,
  pieza: string,
  [x, y, z]: V3,
  [ancho, alto, fondo]: V3,
  [columnas, filas]: readonly [number, number],
  [pasoX, pasoZ]: readonly [number, number],
  material: Material,
  mas: Mas = {},
): Solido => ({
  ...caja(
    id,
    pieza,
    [x - ((columnas - 1) * pasoX) / 2, y, z - ((filas - 1) * pasoZ) / 2],
    [ancho, alto, fondo],
    material,
    mas,
  ),
  copias: { cuantas: [columnas, 1, filas], paso: [pasoX, 1, pasoZ] },
});

/** Lo que traían las que se hicieron para calcular antes que las redes: de la G80 a Fermi. */
function primeras(luz: (pieza: (typeof LOS_DATOS)[number]) => number): readonly Solido[] {
  const cache = { luz: luz('fermi/cache') };
  return [
    // Doce procesadores, los doce iguales, y uno que escribe en la casilla que quiere.
    varias(
      'g80/iguales',
      'g80/iguales',
      en('g80', 1.2, -1.5),
      [0.42, 0.4, 0.42],
      [4, 3],
      [0.6, 0.6],
      'aluminio',
    ),
    ...celdas('g80/casillas', 'g80/escribir', {
      celdas: Array.from({ length: 5 }, () => ({})),
      centro: en('g80', 1.2, 1.7),
      mide: [0.44, 0.2, 0.8],
      hueco: 0.06,
    }),
    ...flecha(
      'g80/escribe',
      'g80/escribir',
      en('g80', 0.35, -0.6, 0.8),
      en('g80', 2.2, 1.6, 0.65),
      { arco: 0.9 },
      { luz: 0 },
    ),
    // Un número de 32 bits y otro de 64.
    caja('gt200/sencilla', 'gt200/doble', en('gt200', 0.55, -0.9), [1.2, 0.4, 0.9], 'aluminio'),
    caja('gt200/doble', 'gt200/doble', en('gt200', 1.2, 0.6), [2.5, 0.4, 1.1], 'oro', {
      impresos: [letra('64', 0.75)],
    }),
    // La caché pequeña encima de la grande, y una fila de bits con el que vigila a los otros.
    caja('fermi/l2', 'fermi/cache', en('fermi', 1.2, -1.2), [2.5, 0.4, 2.2], 'laca', {
      ...cache,
      impresos: [letra('L2', 0.75, [0.55, 0.62], { tinta: 'claro' })],
    }),
    caja('fermi/l1', 'fermi/cache', en('fermi', 0.72, -1.6, SUELO + 0.4), [1.3, 0.4, 1.15], 'papel', {
      ...cache,
      impresos: [letra('L1', 0.75)],
    }),
    varias('fermi/bits', 'fermi/ecc', en('fermi', 1.05, 1.5), [0.22, 0.4, 0.7], [8, 1], [0.27, 1], 'papel'),
    caja('fermi/vigila', 'fermi/ecc', en('fermi', 2.35, 1.5), [0.26, 0.75, 0.7], 'oro'),
    // Sus SM: quince grandes, y después veinticuatro más pequeños.
    varias(
      'kepler/sm',
      'kepler',
      en('kepler', 1.25, 0),
      [0.75, 0.25, 0.42],
      [3, 5],
      [0.85, 0.52],
      'aluminio',
    ),
    varias(
      'maxwell/sm',
      'maxwell',
      en('maxwell', 1.25, 0),
      [0.54, 0.25, 0.38],
      [4, 6],
      [0.62, 0.46],
      'aluminio',
    ),
  ];
}

/** Los sitios por los que va cada uno de los ocho hilos de Volta. */
const AVANZAN = [0.2, 1.5, 0.9, 1.7, 0.4, 1.1, 0.1, 1.3] as const;
/** Los cuatro bloques de Hopper, en redondo. */
const BLOQUES = [
  [0.5, -1.2],
  [2, -1.2],
  [2, 0.9],
  [0.5, 0.9],
] as const;

/** Lo que traían las que se hicieron con las redes en mente, y las de los juegos que hay en medio. */
function ultimas(luz: (pieza: (typeof LOS_DATOS)[number]) => number): readonly Solido[] {
  const [hbm, copia, l2] = [{ luz: luz('pascal/hbm') }, { luz: luz('ampere/copia') }, { luz: luz('ada/l2') }];
  return [
    // La memoria, en una pila pegada al chip. Y una página que llega de fuera.
    caja('pascal/lamina', 'pascal/hbm', en('pascal', 0.55, -1), [2.6, 0.12, 1.4], 'cobre', hbm),
    {
      ...caja(
        'pascal/pila',
        'pascal/hbm',
        en('pascal', 1.45, -1, SUELO + 0.12),
        [1.3, 0.2, 1.3],
        'resina',
        hbm,
      ),
      copias: { cuantas: [1, 5, 1], paso: [1, 0.27, 1] },
    },
    caja('pascal/pagina', 'pascal/paginas', en('pascal', 0.9, 1.6), [1.3, 0.14, 1.1], 'papel'),
    ...flecha(
      'pascal/llega',
      'pascal/paginas',
      en('pascal', 3.2, 1.6, 0.2),
      en('pascal', 1.3, 1.6, 0.65),
      { arco: 0.6 },
      { luz: 0 },
    ),
    // Un circuito que multiplica matrices de una vez, y ocho hilos que van cada uno por su sitio.
    varias(
      'volta/tensor',
      'volta/tensor',
      en('volta', 1.25, -1.2),
      [0.42, 0.42, 0.42],
      [4, 4],
      [0.5, 0.5],
      'oro',
    ),
    varias(
      'volta/carriles',
      'volta/contador',
      en('volta', 1.25, 1.4),
      [0.12, 0.1, 2],
      [8, 1],
      [0.3, 1],
      'aluminio',
    ),
    ...AVANZAN.map((avanza, i) =>
      caja(
        `volta/hilo/${String(i)}`,
        'volta/contador',
        en('volta', 0.2 + 0.3 * i, 0.5 + avanza, SUELO + 0.1),
        [0.24, 0.35, 0.24],
        'cobre',
      ),
    ),
    // Tres rayos que salen de un punto y dan en una caja.
    caja('turing/objeto', 'turing/rayos', en('turing', 1.9, 1), [1.1, 0.9, 1.1], 'papel'),
    {
      id: 'turing/foco',
      pieza: 'turing/rayos',
      forma: 'esfera',
      en: en('turing', 0.5, -2.1, SUELO + 0.9),
      mide: [0.5, 0.5, 0.5],
      material: 'oro',
    },
    ...[-0.35, 0, 0.35].flatMap((x, i) =>
      flecha(
        `turing/rayo/${String(i)}`,
        'turing/rayos',
        en('turing', 0.5, -2.1, SUELO + 1.15),
        en('turing', 1.9 + x, 0.7 + i * 0.3, SUELO + 0.9),
        { arco: 0, radio: 0.06 },
        { luz: 0 },
      ),
    ),
    // Un dato que va de una memoria a otra sin que lo lleve nadie, y una tarjeta en siete trozos.
    caja('ampere/lejos', 'ampere/copia', en('ampere', 1.25, -2.2), [2.5, 0.3, 0.9], 'laca', copia),
    caja('ampere/cerca', 'ampere/copia', en('ampere', 1.25, -0.2), [1.2, 0.3, 0.9], 'laca', copia),
    ...flecha(
      'ampere/sola',
      'ampere/copia',
      en('ampere', 1.25, -1.9, SUELO + 0.35),
      en('ampere', 1.25, -0.3, SUELO + 0.5),
      { arco: 0.7, radio: 0.1 },
      copia,
    ),
    varias(
      'ampere/trozos',
      'ampere/trozos',
      en('ampere', 1.2, 1.8),
      [0.3, 0.4, 1.6],
      [7, 1],
      [0.38, 1],
      'aluminio',
    ),
    // Dieciséis veces mayor que la de antes, que es la pequeña.
    caja('ada/de-antes', 'ada/l2', en('ada', 0.3, 1.9), [0.62, 0.4, 0.68], 'laca', l2),
    caja('ada/l2', 'ada/l2', en('ada', 1.3, -0.6), [2.5, 0.4, 2.7], 'laca', {
      ...l2,
      impresos: [letra('L2', 1, [0, 0], { tinta: 'claro' })],
    }),
    // Cuatro bloques que se leen unos a otros.
    ...BLOQUES.flatMap(([x, z], i): readonly Solido[] => {
      const [aX, aZ] = BLOQUES[(i + 1) % BLOQUES.length] ?? [x, z];
      const grupo = { luz: luz('hopper/grupo') };
      return [
        caja(
          `hopper/bloque/${String(i)}`,
          'hopper/grupo',
          en('hopper', x, z),
          [0.9, 0.5, 0.9],
          'aluminio',
          grupo,
        ),
        ...flecha(
          `hopper/lee/${String(i)}`,
          'hopper/grupo',
          en('hopper', x, z, SUELO + 0.5),
          en('hopper', aX, aZ, SUELO + 0.6),
          { arco: 0.5 },
          grupo,
        ),
      ];
    }),
    // Donde iba un número de 32 bits caben ocho de cuatro.
    varias(
      'blackwell/cortos',
      'blackwell/cortos',
      en('blackwell', 0, 2.1),
      [0.5, 0.4, 0.7],
      [8, 1],
      [0.6, 1],
      'oro',
      { luz: luz('blackwell/cortos') },
    ),
  ];
}

/** Lo que se va encendiendo: lo del paso, mucho, y lo de los anteriores, un poco. */
const luzDe =
  ({ van }: Estado) =>
  (pieza: (typeof LOS_DATOS)[number]): number => {
    const lugar = LOS_DATOS.indexOf(pieza) + 1;
    return lugar === van ? 0.9 : lugar < van ? 0.25 : 0;
  };

/** El pasillo entre las dos filas y el hueco entre Maxwell y Pascal: por ahí cambia de fila el hilo sin pisar ningún nombre. */
const [PASILLO, HUECO] = [0.72, 2 * ENTRE_VAGONES];
/** Por dónde pasa el hilo del recorrido, de cada cosa a la siguiente. */
const TRAMOS: readonly (readonly V3[])[] = [
  [en('fermi', 1.2, -1.2, 1.3), en('pascal', 1.45, -1, 1.9)],
  [
    en('pascal', 1.45, -1, 1.9),
    [HUECO, 0.3, en('pascal', 0, -1)[2]],
    [HUECO, 0.3, PASILLO],
    [en('ampere', 1.25, 0)[0], 0.3, PASILLO],
    en('ampere', 1.25, -2.2, 0.8),
  ],
  [en('ampere', 1.25, -2.2, 0.8), en('ada', 1.3, -1.6, 0.9)],
  [en('ada', 1.3, -1.6, 0.9), en('hopper', 1.25, -0.2, 0.5)],
  [en('hopper', 1.25, -0.2, 0.5), en('blackwell', -2, 2.1, 0.9)],
];

const hilo = ({ van }: Estado): readonly Solido[] =>
  TRAMOS.flatMap((puntos, tramo) =>
    puntos
      .slice(1)
      .flatMap((hasta, i) =>
        flecha(
          `hilo/${String(tramo)}/${String(i)}`,
          null,
          puntos[i] ?? hasta,
          hasta,
          { arco: puntos.length > 2 ? 0 : 0.9, radio: 0.1, material: 'oro', tendida: van >= tramo + 2 },
          { luz: 0 },
        ),
      ),
  );

export const montaje = (estado: Estado): Montaje =>
  conCamara(
    [
      ...vagones,
      ...primeras(luzDe(estado)),
      ...ultimas(luzDe(estado)),
      ...hilo(estado),
      tarjeta('dice-los-cubos', null, [0, 0, ENTRE_FILAS / 2 + 5.9], {
        renglones: ['un cubo, los transistores de una G80'],
        cuerpo: 0.85,
        grosor: 0.12,
      }),
    ],
    { grados: -7, altura: 48 },
  );
