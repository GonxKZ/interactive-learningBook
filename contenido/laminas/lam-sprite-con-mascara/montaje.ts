/**
 * El sprite, la máscara, la imagen y la paleta, uno al lado de otro.
 *
 * La máscara es una plantilla de las de pintar: una hoja con el hueco de la nave, y debajo, los unos. En la imagen, la nave
 * se mete en el cielo, y al levantarla se ve el agujero que ha dejado. Delante van los números de dos píxeles, uno de la
 * nave y otro de la esquina, con lo que les pasa al llegar a la máscara.
 *
 * Una unidad es un centímetro de papel, y un píxel, algo más de medio.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Un punto visto desde arriba. */
type V2 = readonly [x: number, z: number];

export interface Estado {
  /** Cuántos píxeles del rectángulo se han mirado ya, fila a fila. Con todos, la nave está pintada entera. */
  readonly mirados: number;
  readonly luces: readonly string[];
}

const LADO = 16;
const TODOS = LADO * LADO;

/** La nave. Cada letra es un número de color en hexadecimal, y el punto, un sitio en el que no hay nave. */
export const NAVE = [
  '.......FF.......',
  '.......FF.......',
  '......FFFF......',
  '......FEEF......',
  '......FEEF......',
  '.....FFEEFF.....',
  '.....FFFFFF.....',
  '....FFF22FFF....',
  '....FFF22FFF....',
  '...FFFF22FFFF...',
  '..2FFFF22FFFF2..',
  '.22FFFF22FFFF22.',
  '.22FFFFFFFFFF22.',
  '.....888888.....',
  '......E66E......',
  '.......EE.......',
] as const;

/** El píxel de la nave que se sigue, y el de la esquina. */
export const DE_LA_NAVE = { columna: 8, fila: 5 } as const;
const ESQUINA = { columna: 0, fila: 0 } as const;
const lugarDe = ({ columna, fila }: { readonly columna: number; readonly fila: number }): number =>
  fila * LADO + columna;

export const REPOSO: Estado = { mirados: TODOS, luces: [] };
const A_MEDIAS: Estado = { mirados: lugarDe(DE_LA_NAVE), luces: [] };
const RECIEN_PINTADO: Estado = { mirados: lugarDe(DE_LA_NAVE) + 1, luces: [] };

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'uno-que-se-pinta': [
    { ...A_MEDIAS, luces: ['opaco'] },
    { ...A_MEDIAS, luces: ['opaco', 'uno'] },
    { ...A_MEDIAS, luces: ['posicion'] },
    { ...RECIEN_PINTADO, luces: ['uno', 'pintado'] },
    { ...RECIEN_PINTADO, luces: ['pintado', 'paleta'] },
  ],
  'uno-que-se-salta': [
    { ...REPOSO, luces: ['hueco'] },
    { ...REPOSO, luces: ['hueco', 'cero'] },
    { ...REPOSO, luces: ['cero', 'respetado'] },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/**
 * Las dieciséis primeras casillas de la paleta del VGA, con el material que más se parece a cada color. El metal refleja lo
 * que tiene al lado y no sale igual en el sprite que en la imagen, así que los de la nave y los del cielo no son de metal.
 */
const PALETA: readonly (readonly [Material, number])[] = [
  ['resina', 0],
  ['silicio', -0.6],
  ['laca', 0.1],
  ['silicio', -0.2],
  ['cobre', -0.35],
  ['cobre', -0.7],
  ['carton', -0.6],
  ['oxido', -0.1],
  ['plastico', 0.35],
  ['silicio', 0.6],
  ['laca', 0.9],
  ['silicio', 1],
  ['cobre', 0.35],
  ['ceramica', 0.3],
  ['electrodo', -0.05],
  ['papel', 0.4],
];
const LUNA = 7;
const CIELO = 8;
const HIERBA = 10;
const BLANCO = 15;
const pintura = (numero: number): readonly [Material, number] => PALETA[numero] ?? ['papel', 0];
const numeroDe = (letraDe: string): number => Number.parseInt(letraDe, LADO);

// — Dónde va cada cosa —————————————————————————————————————————————————————————————————————————————————————————

const PIXEL = 0.55;
/** La fila 0 del sprite y la de la máscara están a la altura de la 24 de la imagen, que es donde cae la nave. */
const ARRIBA = -5.2;
const ANCHO = LADO * PIXEL;
const EN_X = { sprite: -15.9, mascara: -5.9, imagen: 1.9, paleta: 19.3 } as const;
/** El trozo de imagen que se dibuja: empieza en la columna 34 y en la fila 23, y la esquina de la nave es la (40, 24). */
const IMAGEN = { columnas: 27, filas: 18, desde: [34, 23], esquina: [40, 24] } as const;
const DELANTE = { nave: 5.35, esquina: 7.2 } as const;
const BANDEJA = 0.35;
const MARGEN = 0.35;

/** La esquina de arriba a la izquierda de cada rejilla, para contar píxeles desde ella. */
const ORIGEN: Readonly<Record<'sprite' | 'mascara' | 'imagen', V2>> = {
  sprite: [EN_X.sprite - ANCHO / 2, ARRIBA],
  mascara: [EN_X.mascara - ANCHO / 2, ARRIBA],
  imagen: [EN_X.imagen + (IMAGEN.esquina[0] - IMAGEN.desde[0]) * PIXEL, ARRIBA],
};
type Rejilla = keyof typeof ORIGEN;

const centroDe = (rejilla: Rejilla, columna: number, fila: number, y: number): V3 => [
  ORIGEN[rejilla][0] + (columna + 0.5) * PIXEL,
  y,
  ORIGEN[rejilla][1] + (fila + 0.5) * PIXEL,
];

/** Los tramos seguidos de un mismo color, fila a fila. El píxel que se sigue y el de la esquina van sueltos. */
interface Tramo {
  readonly fila: number;
  readonly desde: number;
  readonly cuantos: number;
  readonly letra: string;
}
const TRAMOS: readonly Tramo[] = NAVE.flatMap((renglon, fila) => {
  const tramos: Tramo[] = [];
  Array.from(renglon).forEach((cual, columna) => {
    const ultimo = tramos.at(-1);
    const suelto = [DE_LA_NAVE, ESQUINA].some(
      (uno) => uno.fila === fila && (uno.columna === columna || uno.columna === columna - 1),
    );
    if (ultimo?.letra === cual && !suelto)
      tramos[tramos.length - 1] = { ...ultimo, cuantos: ultimo.cuantos + 1 };
    else tramos.push({ fila, desde: columna, cuantos: 1, letra: cual });
  });
  return tramos;
});
const esElSeguido = ({ fila, desde }: Tramo): boolean =>
  fila === DE_LA_NAVE.fila && desde === DE_LA_NAVE.columna;
const esLaEsquina = ({ fila, desde }: Tramo): boolean => fila === ESQUINA.fila && desde === ESQUINA.columna;

/** Las baldosas de un tramo, todas iguales y seguidas. */
const baldosas = (
  id: string,
  pieza: IdPieza,
  rejilla: Rejilla,
  { fila, desde, cuantos }: Tramo,
  { y, alto, numero }: { y: number; alto: number; numero: number | null },
  mas: Mas,
): Solido => {
  const [material, tono] = numero === null ? (['oxido', -0.8] as const) : pintura(numero);
  return {
    ...caja(id, pieza, centroDe(rejilla, desde, fila, y), [PIXEL - 0.05, alto, PIXEL - 0.05], material, {
      tono,
      ...mas,
    }),
    copias: { cuantas: [cuantos, 1, 1], paso: [PIXEL, 0, 0] },
  };
};

/**
 * El borde de lo que hay pintado de la nave, contando los píxeles desde su esquina y en el sentido del reloj. Cada fila es
 * un solo tramo, así que basta con bajar por la derecha y subir por la izquierda.
 */
export function silueta(mirados: number): readonly V2[] {
  const filas = NAVE.flatMap((renglon, fila) => {
    const [desde, hasta] = [renglon.search(/[^.]/u), renglon.replace(/\.+$/u, '').length];
    const quedan = Math.min(hasta, mirados - fila * LADO);
    return quedan > desde ? [{ fila, desde, hasta: quedan }] : [];
  });
  const borde = [
    ...filas.flatMap(({ fila, hasta }): readonly V2[] => [
      [hasta, fila],
      [hasta, fila + 1],
    ]),
    ...filas.toReversed().flatMap(({ fila, desde }): readonly V2[] => [
      [desde, fila + 1],
      [desde, fila],
    ]),
  ];
  // Sobran los puntos en los que el borde no gira.
  return borde.filter((punto, i) => {
    const [antes, luego] = [borde.at(i - 1) ?? punto, borde[(i + 1) % borde.length] ?? punto];
    return (
      !(antes[0] === punto[0] && punto[0] === luego[0]) && !(antes[1] === punto[1] && punto[1] === luego[1])
    );
  });
}

const luzDe = ({ luces }: Estado, ...nombres: readonly string[]): number =>
  nombres.some((uno) => luces.includes(uno)) ? 1 : 0;
/** La luz del píxel que se sigue y la de su hilo. Con más, tiñen la nave entera y no se sabe cuál es. */
const POCA = 0.4;

/** El número de un píxel, en grande, delante de su rejilla, y el hilo que va hasta él. */
function enGrande(
  id: string,
  pieza: IdPieza,
  { texto, rejilla, cual, y }: { texto: string; rejilla: Rejilla; cual: 'nave' | 'esquina'; y: number },
  luz: number,
): readonly Solido[] {
  const { columna, fila } = cual === 'nave' ? DE_LA_NAVE : ESQUINA;
  const [px, , pz] = centroDe(rejilla, columna, fila, y);
  const [x, z] = [enLaFila(rejilla), DELANTE[cual]];
  const hilo = (trozo: string, en: V3, hasta: V3, arco = 0): Solido => ({
    id: `${id}-${trozo}`,
    pieza,
    forma: 'hilo',
    en,
    hasta,
    radio: 0.05,
    arco,
    material: 'cobre',
    luz: POCA * luz,
    turno: 0,
  });
  const fuera = px - PIXEL / 2 - MARGEN - 0.25;
  return [
    caja(id, pieza, [x, 0, z], [2.2, 0.35, 1.6], 'papel', { luz, impresos: [letra(texto, 1.3)], turno: 0 }),
    ...(cual === 'nave'
      ? [hilo('hilo', [px, y + 0.05, pz + PIXEL / 2], [x, 0.35, z - 0.8], 0.7)]
      : // El de la esquina baja por el borde de fuera. En la imagen no tiene por dónde, y no lleva hilo.
        rejilla === 'imagen'
        ? []
        : [
            hilo('sale', [px - PIXEL / 2, y + 0.08, pz], [fuera, 0.2, pz]),
            hilo('hilo', [fuera, 0.2, pz], [fuera, 0.2, z]),
            hilo('codo', [fuera, 0.2, z], [x - 1.1, 0.2, z]),
          ]),
  ];
}

/** El centro de cada columna de números. En la imagen, debajo de la nave. */
const enLaFila = (rejilla: Rejilla): number => ORIGEN[rejilla][0] + ANCHO / 2;

function sprite(estado: Estado): readonly Solido[] {
  const fuera = BANDEJA;
  return [
    caja(
      'sprite',
      'sprite',
      [EN_X.sprite, 0, ARRIBA + ANCHO / 2],
      [ANCHO + 0.7, BANDEJA, ANCHO + 0.7],
      'plastico',
      {
        tono: 0.2,
        turno: 0,
      },
    ),
    ...TRAMOS.map((tramo): Solido => {
      const id = `sprite-${String(tramo.fila)}-${String(tramo.desde)}`;
      if (tramo.letra === '.')
        return baldosas(
          id,
          'hueco',
          'sprite',
          tramo,
          { y: fuera, alto: 0.14, numero: null },
          {
            luz: esLaEsquina(tramo) ? luzDe(estado, 'hueco') : 0,
            turno: 0,
          },
        );
      return baldosas(
        id,
        'opaco',
        'sprite',
        tramo,
        { y: fuera, alto: esElSeguido(tramo) ? 0.6 : 0.42, numero: numeroDe(tramo.letra) },
        { luz: esElSeguido(tramo) ? POCA * luzDe(estado, 'opaco') : 0, aparte: [0, 1.5, 0], turno: 0.3 },
      );
    }),
    ...enGrande(
      'opaco-numero',
      'opaco',
      { texto: '14', rejilla: 'sprite', cual: 'nave', y: BANDEJA + 0.5 },
      luzDe(estado, 'opaco'),
    ),
    ...enGrande(
      'hueco-numero',
      'hueco',
      { texto: '0', rejilla: 'sprite', cual: 'esquina', y: BANDEJA },
      luzDe(estado, 'hueco'),
    ),
  ];
}

/** Los unos, debajo, y encima la plantilla con el hueco de la nave. */
function mascara(estado: Estado): readonly Solido[] {
  const pieza = 'mascara';
  const z = ARRIBA + ANCHO / 2;
  const lado = ANCHO + 2 * MARGEN;
  const hueco = silueta(TODOS).map(([columna, fila]): V2 => [
    columna * PIXEL - ANCHO / 2,
    fila * PIXEL - ANCHO / 2,
  ]);
  const uno = centroDe('mascara', DE_LA_NAVE.columna, DE_LA_NAVE.fila, BANDEJA);
  const cero = centroDe('mascara', ESQUINA.columna, ESQUINA.fila, BANDEJA + 0.4);
  return [
    caja('mascara', pieza, [EN_X.mascara, 0, z], [lado, BANDEJA - 0.1, lado], 'plastico', {
      tono: 0.2,
      turno: 0,
    }),
    // Los unos: un tramo por fila, porque la nave no tiene huecos por dentro.
    ...NAVE.map((renglon, fila): Solido => {
      const desde = renglon.search(/[^.]/u);
      return {
        ...caja(
          `mascara-unos-${String(fila)}`,
          pieza,
          centroDe('mascara', desde, fila, BANDEJA - 0.1),
          [PIXEL - 0.05, 0.1, PIXEL - 0.05],
          'papel',
          { tono: 0.4, turno: 0 },
        ),
        copias: { cuantas: [renglon.replaceAll('.', '').length, 1, 1], paso: [PIXEL, 0, 0] },
      };
    }),
    {
      id: 'plantilla',
      pieza,
      forma: 'hoja',
      en: [EN_X.mascara, BANDEJA, z],
      grosor: 0.4,
      material: 'carton',
      tono: -0.1,
      hoja: {
        // La nave llega a la primera fila y a la última, y el recorte necesita un borde alrededor.
        contorno: [
          [-lado / 2, -lado / 2],
          [lado / 2, -lado / 2],
          [lado / 2, lado / 2],
          [-lado / 2, lado / 2],
        ],
        huecos: [hueco],
      },
      aparte: [0, 2.2, 0],
      turno: 0.3,
    },
    caja('mascara-uno', pieza, uno, [PIXEL, 0.12, PIXEL], 'cobre', {
      tono: 0.3,
      luz: POCA * luzDe(estado, 'uno'),
      turno: 0,
    }),
    caja('mascara-cero', pieza, cero, [PIXEL, 0.08, PIXEL], 'plastico', {
      tono: 0.7,
      luz: luzDe(estado, 'cero'),
      aparte: [0, 2.2, 0],
      turno: 0.3,
    }),
    ...enGrande(
      'uno-numero',
      pieza,
      { texto: '1', rejilla: 'mascara', cual: 'nave', y: BANDEJA + 0.1 },
      luzDe(estado, 'uno'),
    ),
    ...enGrande(
      'cero-numero',
      pieza,
      { texto: '0', rejilla: 'mascara', cual: 'esquina', y: BANDEJA + 0.4 },
      luzDe(estado, 'cero'),
    ),
  ];
}

/** Lo que hay delante del cielo: la luna, unas estrellas y dos lomas. Se cuentan desde la esquina de la imagen. */
const PAISAJE: readonly (Omit<Tramo, 'letra'> & { readonly numero: number })[] = [
  ...[
    [20, 2],
    [19, 4],
    [18, 6],
    [18, 6],
    [19, 4],
    [20, 2],
  ].map(([desde = 0, cuantos = 0], fila) => ({ fila: fila + 2, desde, cuantos, numero: LUNA })),
  ...[
    [2, 1],
    [4, 5],
    [1, 9],
    [8, 3],
    [15, 1],
    [25, 1],
    [25, 9],
    [23, 12],
  ].map(([desde = 0, fila = 0]) => ({ fila, desde, cuantos: 1, numero: BLANCO })),
  { fila: 14, desde: 2, cuantos: 4, numero: HIERBA },
  { fila: 15, desde: 1, cuantos: 7, numero: HIERBA },
  { fila: 16, desde: 0, cuantos: 9, numero: HIERBA },
  { fila: 17, desde: 0, cuantos: 11, numero: HIERBA },
  { fila: 15, desde: 21, cuantos: 4, numero: HIERBA },
  { fila: 16, desde: 19, cuantos: 8, numero: HIERBA },
  { fila: 17, desde: 17, cuantos: 10, numero: HIERBA },
];

/** Al despiezar, el cielo se levanta un poco, y con él lo que está encima. */
const CON_EL_CIELO = { aparte: [0, 0.9, 0], turno: 0.2 } as const satisfies Mas;

function imagen(estado: Estado): readonly Solido[] {
  const { mirados } = estado;
  const [ancho, fondo] = [IMAGEN.columnas * PIXEL, IMAGEN.filas * PIXEL];
  const [x0, z0] = [EN_X.imagen, ARRIBA - PIXEL];
  const [x, z] = [x0 + ancho / 2, z0 + fondo / 2];
  const [hojaDelCielo, tono] = pintura(CIELO);
  const agujero = silueta(mirados).map(([columna, fila]): V2 => [
    ORIGEN.imagen[0] + columna * PIXEL - x,
    ORIGEN.imagen[1] + fila * PIXEL - z,
  ]);
  const [columna, fila] = IMAGEN.esquina;
  const [ex, , ez] = centroDe('imagen', 0, 0, 0);
  const [esquinaX, esquinaZ] = [ex - PIXEL / 2, ez - PIXEL / 2];
  const linea = (id: string, en: V3, hasta: V3): Solido => ({
    id,
    pieza: 'posicion',
    forma: 'hilo',
    en,
    hasta,
    radio: 0.06,
    material: 'cobre',
    luz: luzDe(estado, 'posicion'),
    ...CON_EL_CIELO,
  });
  const y = BANDEJA + 0.42;
  const tarjeta = (id: string, en: V3, texto: string): Solido =>
    caja(id, 'posicion', en, [2, 0.3, 1.45], 'papel', {
      luz: luzDe(estado, 'posicion'),
      impresos: [letra(texto, 1.15)],
      ...CON_EL_CIELO,
    });
  return [
    // El marco: a la izquierda y arriba deja sitio para los dos números de la posición.
    caja('resultado', 'resultado', [x - 1, 0, z - 0.75], [ancho + 2.6, BANDEJA, fondo + 2.1], 'carton', {
      tono: -0.2,
      turno: 0,
    }),
    {
      id: 'cielo',
      pieza: 'fondo',
      forma: 'hoja',
      // Una hoja fina, separada de la tabla: el agujero de la nave se ve hondo.
      en: [x, BANDEJA + 0.2, z],
      grosor: 0.1,
      material: hojaDelCielo,
      tono,
      hoja: {
        contorno: [
          [-ancho / 2, -fondo / 2],
          [ancho / 2, -fondo / 2],
          [ancho / 2, fondo / 2],
          [-ancho / 2, fondo / 2],
        ],
        huecos: agujero.length === 0 ? [] : [agujero],
      },
      ...CON_EL_CIELO,
    },
    ...PAISAJE.map(({ numero, ...tramo }, i) =>
      baldosas(
        `paisaje-${String(i)}`,
        'fondo',
        'imagen',
        { ...tramo, fila: tramo.fila - 1, desde: tramo.desde - (columna - IMAGEN.desde[0]), letra: '' },
        { y: BANDEJA + 0.3, alto: 0.12, numero },
        { ...CON_EL_CIELO },
      ),
    ),
    ...TRAMOS.filter(({ letra: cual }) => cual !== '.').map((tramo): Solido => {
      const desde = tramo.fila * LADO + tramo.desde;
      const hay = Math.max(0, Math.min(tramo.cuantos, mirados - desde));
      // Lo que falta por pintar está guardado debajo del cielo.
      return baldosas(
        `nave-${String(tramo.fila)}-${String(tramo.desde)}`,
        'pintado',
        'imagen',
        { ...tramo, cuantos: Math.max(1, hay) },
        {
          y: hay === 0 ? 0.05 : BANDEJA,
          alto: hay === 0 ? 0.1 : esElSeguido(tramo) ? 0.62 : 0.45,
          numero: numeroDe(tramo.letra),
        },
        {
          luz: hay > 0 && esElSeguido(tramo) ? POCA * luzDe(estado, 'pintado') : 0,
          aparte: [0, hay === 0 ? 0 : 2.6, 0],
          turno: 0.5,
        },
      );
    }),
    caja(
      'respetado',
      'respetado',
      centroDe('imagen', 0, 0, BANDEJA + 0.3),
      [PIXEL, 0.12, PIXEL],
      hojaDelCielo,
      {
        tono: tono + 0.35,
        luz: luzDe(estado, 'respetado'),
        aparte: [0, 0.9, 0],
        turno: 0.2,
      },
    ),
    // El píxel (48, 29), antes de que se pinte.
    caja(
      'donde-cae',
      'posicion',
      centroDe(
        'imagen',
        DE_LA_NAVE.columna,
        DE_LA_NAVE.fila,
        luzDe(estado, 'posicion') === 1 ? BANDEJA + 0.3 : 0.05,
      ),
      [PIXEL, 0.1, PIXEL],
      'oro',
      { luz: luzDe(estado, 'posicion'), turno: 0 },
    ),
    tarjeta('posicion-columna', [esquinaX, BANDEJA, z0 - 0.85], String(columna)),
    tarjeta('posicion-fila', [x0 - 1.15, BANDEJA, esquinaZ + 0.35], String(fila)),
    linea('posicion-baja', [esquinaX, y, z0 - 0.15], [esquinaX, y, esquinaZ + ANCHO]),
    linea('posicion-cruza', [x0 - 0.1, y, esquinaZ], [esquinaX + ANCHO, y, esquinaZ]),
    linea('posicion-derecha', [esquinaX + ANCHO, y, esquinaZ], [esquinaX + ANCHO, y, esquinaZ + ANCHO]),
    linea('posicion-abajo', [esquinaX, y, esquinaZ + ANCHO], [esquinaX + ANCHO, y, esquinaZ + ANCHO]),
    ...enGrande(
      'pintado-numero',
      'pintado',
      {
        texto: mirados > lugarDe(DE_LA_NAVE) ? '14' : String(CIELO),
        rejilla: 'imagen',
        cual: 'nave',
        y: BANDEJA + 0.5,
      },
      luzDe(estado, 'pintado'),
    ),
    ...enGrande(
      'respetado-numero',
      'respetado',
      { texto: String(CIELO), rejilla: 'imagen', cual: 'esquina', y: BANDEJA + 0.35 },
      luzDe(estado, 'respetado'),
    ),
  ];
}

/** Lo que pasa por la máscara y lo que se queda en ella. */
function pasos(estado: Estado): readonly Solido[] {
  const [y, media] = [0.2, 1.1];
  const [a, b, c] = (['sprite', 'mascara', 'imagen'] as const).map(enLaFila);
  const va = (
    id: string,
    pieza: IdPieza,
    desde: number,
    hasta: number,
    z: number,
    luz: number,
  ): readonly Solido[] =>
    flecha(
      id,
      pieza,
      [desde + media, y, z],
      [hasta - media - 0.3, y, z],
      { arco: 0, radio: 0.09 },
      { luz, turno: 0 },
    );
  return [
    ...va('llega-el-14', 'opaco', a ?? 0, b ?? 0, DELANTE.nave, luzDe(estado, 'uno')),
    ...va('pasa-el-14', 'mascara', b ?? 0, c ?? 0, DELANTE.nave, luzDe(estado, 'pintado')),
    ...va('llega-el-0', 'hueco', a ?? 0, b ?? 0, DELANTE.esquina, luzDe(estado, 'cero')),
  ];
}

/** Las dieciséis primeras casillas de las 256, cada una de su color y con su número. */
function paleta(estado: Estado): readonly Solido[] {
  const [ancho, fondo, columnas] = [1.75, 1.42, 2];
  const filas = PALETA.length / columnas;
  const z0 = ARRIBA - PIXEL;
  return [
    caja(
      'paleta',
      'paleta',
      [EN_X.paleta, 0, z0 + (filas * fondo) / 2],
      [columnas * ancho + 0.6, BANDEJA, filas * fondo + 0.6],
      'plastico',
      { tono: 0.3, turno: 0 },
    ),
    ...PALETA.map(([material, tono], numero) =>
      caja(
        `color-${String(numero)}`,
        'paleta',
        [
          EN_X.paleta + ((numero % columnas) - 0.5) * ancho,
          BANDEJA,
          z0 + (Math.floor(numero / columnas) + 0.5) * fondo,
        ],
        // La de la que se habla se levanta, y se enciende poco para que se siga viendo su color.
        [ancho - 0.12, numero === 14 ? 0.35 + 0.5 * luzDe(estado, 'paleta') : 0.35, fondo - 0.12],
        material,
        {
          tono,
          luz: numero === 14 ? 0.25 * luzDe(estado, 'paleta') : 0,
          impresos: [letra(String(numero), 1.15)],
          turno: 0.3,
        },
      ),
    ),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...sprite(estado),
  ...mascara(estado),
  ...imagen(estado),
  ...pasos(estado),
  ...paleta(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: 0, altura: 56 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 0.01,
  pose: POSE,
  solidos: solidosDe(estado),
});
