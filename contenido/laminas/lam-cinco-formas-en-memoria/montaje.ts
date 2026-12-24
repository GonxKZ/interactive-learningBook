/**
 * Cinco moldes a la misma escala, y un solo humo que pasa de uno a otro. Los bloques de cobre son los siete números que
 * hacen falta para moverlo: en los tres primeros moldes van seguidos, y en los otros dos cada uno cae en su bandeja.
 *
 * La bocanada dice dónde se sabe que es humo. En los tres primeros hay que preguntárselo a cada partícula, y un hilo va de
 * lo que lo dice a la clase que toca. En los otros está a la entrada, porque dentro no hay nada más que humo.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Seguido = 'objeto' | 'fila' | 'variant';
type Repartido = 'arrays' | 'ecs';
type Molde = Seguido | Repartido;
export interface Estado {
  /** En qué molde está el humo. En reposo hay uno en cada uno. */
  readonly en: Molde | 'todos';
  /** La pieza de la que se habla. */
  readonly habla: string | null;
}
export const REPOSO: Estado = { en: 'todos', habla: null };
export const estadoDelPaso = pasosDe<Estado>({
  'de-la-suelta-a-la-repartida': [
    { en: 'objeto', habla: 'objeto/tabla' },
    { en: 'objeto', habla: 'objeto/movimiento' },
    { en: 'fila', habla: 'fila/clase' },
    { en: 'fila', habla: 'fila/union/sobra' },
    { en: 'variant', habla: 'variant/indice' },
    { en: 'arrays', habla: 'arrays/x/este' },
    { en: 'arrays', habla: 'arrays/x' },
    { en: 'ecs', habla: 'ecs/freno' },
  ],
}) satisfies EstadoDelPaso<Estado>;

// — Lo que se guarda, en palabras de cuatro bytes ——————————————————————————————————————————————————————————————

/** Lo que lleva un humo, sea cual sea el molde. */
export const DATOS = {
  id: { palabras: 1, material: 'ceramica', tono: 0.1 },
  x: { palabras: 1, material: 'cobre', tono: 0.1 },
  y: { palabras: 1, material: 'cobre', tono: 0.1 },
  vx: { palabras: 1, material: 'cobre', tono: 0.1 },
  vy: { palabras: 1, material: 'cobre', tono: 0.1 },
  fx: { palabras: 1, material: 'cobre', tono: 0.1 },
  fy: { palabras: 1, material: 'cobre', tono: 0.1 },
  // Su nombre no cabe en una palabra. Lleva una bombilla.
  brillo: { palabras: 1, material: 'cobre', tono: 0.1 },
  color: { palabras: 2, material: 'carton', tono: -0.35 },
  bulto: { palabras: 2, material: 'oxido', tono: -0.1 },
} as const satisfies Readonly<
  Record<string, { readonly palabras: number; readonly material: Material; readonly tono: number }>
>;
type Dato = keyof typeof DATOS;
/** Los siete números del movimiento, en su orden. */
export const MUEVEN = ['x', 'y', 'vx', 'vy', 'fx', 'fy', 'brillo'] as const satisfies readonly Dato[];

/** Un hueco de un molde: para un dato del humo, para algo que solo tiene ese molde o para nada. */
interface Hueco {
  readonly pieza: string;
  readonly texto: string;
  readonly palabras: number;
  readonly dato?: Dato;
  readonly sobra?: true;
}
const de = (pieza: string, datos: readonly Dato[]): readonly Hueco[] =>
  datos.map((dato) => ({ pieza, texto: dato, palabras: DATOS[dato].palabras, dato }));
const propio = (pieza: string, texto: string, palabras: number): Hueco => ({ pieza, texto, palabras });
const sobra = (pieza: string): Hueco => ({ pieza, texto: 'sobra', palabras: 2, sobra: true });

/** Los tres moldes en los que todo va seguido. Lo que hay antes de cada hueco es lo que imprime `sitios.cpp`. */
export const MOLDES: Readonly<Record<Seguido, readonly Hueco[]>> = {
  objeto: [
    propio('objeto/tabla', 'tabla', 2),
    ...de('objeto/id', ['id']),
    ...de('objeto/movimiento', MUEVEN),
    ...de('objeto/dibujo', ['color']),
    ...de('objeto/volumen', ['bulto']),
  ],
  fila: [
    ...de('fila/datos', ['id', ...MUEVEN, 'color']),
    propio('fila/clase', '1', 1),
    ...de('fila/union/volumen', ['bulto']),
    sobra('fila/union/sobra'),
  ],
  variant: [
    ...de('variant/humo', ['id', ...MUEVEN, 'color', 'bulto']),
    sobra('variant/sobra'),
    propio('variant/indice', '1', 1),
  ],
};
/** En qué palabra empieza un hueco. */
export const dondeEmpieza = (molde: Seguido, cual: number): number =>
  MOLDES[molde].slice(0, cual).reduce((suma, { palabras }) => suma + palabras, 0);

/** Un trozo de un array o de una columna, con unos cuantos humos seguidos. */
interface Bandeja {
  readonly pieza: string;
  /** Cuando el bloque de nuestro humo se explica aparte. */
  readonly laSuya?: string;
  readonly nombre: string;
  /** Lo que hay de cada humo. Sin nada, es lo que el ECS ha sacado del programa: el mismo número en todos. */
  readonly datos: readonly Dato[];
  readonly humos: number;
  /** La misma columna, en la tabla de las chispas. */
  readonly deChispas?: true;
}
const array = (dato: Dato, humos = 8): Bandeja => ({
  pieza: 'arrays/otros',
  nombre: dato,
  datos: [dato],
  humos,
});
const columna = (pieza: string, nombre: string, datos: readonly Dato[] = []): Bandeja => ({
  pieza,
  nombre,
  datos,
  humos: 4,
});
/** Las bandejas de cada molde, fila a fila. En cada fila caben dieciséis palabras, lo mismo que en una línea de caché. */
export const BANDEJAS: Readonly<Record<Repartido, readonly (readonly Bandeja[])[]>> = {
  arrays: [
    [{ ...array('x', 16), pieza: 'arrays/x', laSuya: 'arrays/x/este' }],
    [array('y'), array('vx')],
    [array('vy'), array('fx')],
    [array('fy'), array('brillo')],
  ],
  ecs: [
    [columna('ecs/posicion', 'posición', ['x', 'y']), columna('ecs/velocidad', 'velocidad', ['vx', 'vy'])],
    [
      columna('ecs', 'empuje', ['fx', 'fy']),
      columna('ecs', 'brillo', ['brillo']),
      columna('ecs/entidad', 'entidad', ['id']),
    ],
    [
      columna('ecs', 'peso'),
      columna('ecs', 'rebote'),
      columna('ecs/freno', 'freno'),
      { ...columna('ecs/freno', 'freno'), deChispas: true },
    ],
  ],
};
/** Qué sitio ocupa este humo en lo que se ve de cada bandeja. */
const EL_NUESTRO = { arrays: 5, ecs: 0 } as const satisfies Record<Repartido, number>;
const palabrasDe = ({ datos, humos }: Bandeja): number => Math.max(1, datos.length) * humos;

// — Dónde va cada cosa, en centímetros ——————————————————————————————————————————————————————————————————————————

const PALABRA = 3.1;
const ANCHO = 62.7;
const IZQUIERDA = -ANCHO / 2;
const X0 = IZQUIERDA + 8.6;
const enPalabra = (cual: number): number => X0 + cual * PALABRA;
const SUELO = 0.4;
const FONDO_BANDEJA = 0.25;
const BLOQUE = { alto: 0.95, fondo: 2.5 } as const;
/** Los de las bandejas son más bajos y menos hondos. */
const CELDA = { alto: 0.3, fondo: 2.1 } as const;
const PASO_DE_MOLDE = 3.15;
const PASO_DE_BANDEJA = 2.42;
const ENTRE_BANDEJAS = 0.35;
/** La que es de otra tabla se aparta, para que no parezca otra columna del humo. */
const ANTES_DE_LAS_CHISPAS = 2.4;
const TOTAL = 28.1;
const Z = (() => {
  const objeto = -TOTAL / 2 + 1.9;
  const [fila, variant] = [objeto + PASO_DE_MOLDE, objeto + 2 * PASO_DE_MOLDE];
  const arrays = variant + 3.25;
  return { objeto, fila, variant, arrays, ecs: arrays + 3 * PASO_DE_BANDEJA + 3 };
})();
const ARRIBA = SUELO + FONDO_BANDEJA + BLOQUE.alto;

const CUERPO = 1.7;
const anchoDe = (texto: string): number => (texto.length * 0.6 + 0.3) * CUERPO;
const letrero = (id: string, pieza: string | null, en: V3, texto: string, mas: Mas = {}): Solido =>
  caja(id, pieza, en, [anchoDe(texto), 0.04, 1.1 * CUERPO], 'papel', {
    tono: 0.4,
    impresos: [letra(texto, CUERPO)],
    ...mas,
  });
const PAPEL = { tono: 0.1 } as const;
/** Al despiezar, los bloques suben y se acercan a quien mira. Así no tapan el nombre de lo que tienen detrás. */
const SUBE = { aparte: [0, 1.7, 1.05], turno: 0.4 } as const satisfies Mas;

const lleno = ({ en }: Estado, molde: Molde): boolean => en === 'todos' || en === molde;
/** El mismo bloque lleva el mismo nombre en cada molde, y por eso se le ve pasar de uno a otro. */
const nombreDe = ({ en }: Estado, molde: Molde, dato: string): string =>
  en === 'todos' && molde !== 'objeto' ? `${molde}/${dato}` : dato;
const encendida = ({ habla }: Estado, pieza: string, luz = 0.5): Mas => (habla === pieza ? { luz } : {});

interface Bloque {
  readonly texto: string;
  readonly palabras: number;
  readonly material: Material;
  readonly tono: number;
}
/** Un bloque con su nombre encima, puesto en su hueco. */
function bloque(
  id: string,
  pieza: string,
  [x, y, z]: V3,
  { texto, palabras, material, tono }: Bloque,
  [alto, fondo]: readonly [number, number],
  mas: Mas,
): readonly Solido[] {
  const encima: V3 = [x, y + alto, z];
  return [
    caja(id, pieza, [x, y, z], [palabras * PALABRA - 0.12, alto, fondo], material, {
      tono,
      canto: 0.05,
      ...mas,
      ...SUBE,
    }),
    ...(texto === ''
      ? []
      : texto === 'brillo'
        ? [
            {
              id: `${id}/bombilla`,
              pieza,
              forma: 'esfera',
              en: encima,
              mide: [1.1, 1.1, 1.1],
              material: 'oro',
              tono: 0.2,
              ...mas,
              ...SUBE,
            } as const,
          ]
        : [letrero(`${id}/nombre`, pieza, encima, texto, SUBE)]),
  ];
}
const delDato = (dato: Dato): Bloque => ({ texto: dato, ...DATOS[dato] });
const PROPIO = { material: 'laca', tono: 0.2 } as const;

/** Un molde en el que todo va seguido: una bandeja con sus huecos, y los bloques puestos si el humo está en él. */
function seguido(estado: Estado, molde: Seguido): readonly Solido[] {
  const huecos = MOLDES[molde];
  const total = dondeEmpieza(molde, huecos.length);
  const z = Z[molde];
  const y = SUELO + FONDO_BANDEJA;
  const hay = lleno(estado, molde);
  return [
    caja(
      `bandeja-${molde}`,
      molde,
      [enPalabra(total / 2), SUELO, z],
      [total * PALABRA + 0.4, FONDO_BANDEJA, BLOQUE.fondo + 0.35],
      'carton',
    ),
    ...huecos.flatMap(({ pieza, texto, palabras, dato, sobra: vacio = false }, i): readonly Solido[] => {
      const x = enPalabra(dondeEmpieza(molde, i) + palabras / 2);
      const luz = encendida(estado, pieza);
      const puesto = hay && !vacio;
      return [
        caja(
          `hueco-${molde}-${String(i)}`,
          pieza,
          [x, y, z],
          [palabras * PALABRA - 0.2, 0.05, BLOQUE.fondo - 0.1],
          'papel',
          { tono: vacio ? -0.6 : -0.2, ...(vacio && luz) },
        ),
        // Los nombres de lo que está debajo de un bloque ya los lleva el bloque.
        ...(puesto
          ? bloque(
              dato === undefined ? `propio-${molde}` : nombreDe(estado, molde, dato),
              pieza,
              [x, y, z],
              dato === undefined ? { texto, palabras, ...PROPIO } : delDato(dato),
              [BLOQUE.alto, BLOQUE.fondo],
              luz,
            )
          : texto === 'brillo'
            ? []
            : [
                letrero(`nombre-${molde}-${String(i)}`, pieza, [x, y + 0.05, z], texto, {
                  tono: vacio ? 0.4 : 0.05,
                }),
              ]),
      ];
    }),
  ];
}

/** Un trozo de array o de columna: los demás humos, sin detalle, y el nuestro en su sitio. */
function repartida(
  estado: Estado,
  molde: Repartido,
  una: Bandeja,
  [x0, z]: readonly [number, number],
): readonly Solido[] {
  const { pieza, laSuya = pieza, nombre, datos, humos, deChispas = false } = una;
  const cada = Math.max(1, datos.length);
  const id = `${molde}-${nombre}${deChispas ? '-de-las-chispas' : ''}`;
  const y = SUELO + FONDO_BANDEJA;
  const ancho = palabrasDe(una) * PALABRA;
  const sitio = EL_NUESTRO[molde] * cada;
  const iguales = datos.length === 0;
  const enSuPalabra = (cual: number): V3 => [x0 + (cual + 0.5) * PALABRA, y + 0.01, z];
  const luz = encendida(estado, pieza, 0.35);
  /** En los arrays, el nombre va al principio. En el ECS, detrás del nuestro, que es el primero que se ve. */
  const xNombre = x0 + (molde === 'ecs' ? cada * PALABRA + 0.2 : 0.12) + anchoDe(nombre) / 2;
  return [
    caja(
      `bandeja-${id}`,
      molde,
      [x0 + ancho / 2, SUELO, z],
      [ancho + 0.2, FONDO_BANDEJA, CELDA.fondo + 0.2],
      'carton',
    ),
    ...(deChispas
      ? [
          caja(
            `${id}/vacia`,
            pieza,
            [x0 + ancho / 2, y, z],
            [ancho - 0.1, 0.05, CELDA.fondo - 0.1],
            'papel',
            {
              tono: -0.6,
              ...luz,
            },
          ),
          ...chispa(`${id}/chispa`, pieza, [x0 + PALABRA / 2, y + 0.05, z]),
        ]
      : [
          {
            ...caja(
              `${id}/los-demas`,
              pieza,
              [x0 + (cada * PALABRA) / 2, y, z],
              [cada * PALABRA - 0.2, CELDA.alto, CELDA.fondo - 0.1],
              iguales ? PROPIO.material : 'papel',
              { tono: iguales ? 0.6 : -0.12, ...luz },
            ),
            copias: { cuantas: [humos, 1, 1], paso: [cada * PALABRA, 0, 0] },
          } as const,
        ]),
    ...(!lleno(estado, molde) || deChispas
      ? []
      : iguales
        ? bloque(
            `propio-${id}`,
            laSuya,
            enSuPalabra(sitio),
            { texto: '', palabras: 1, ...PROPIO },
            [BLOQUE.alto - 0.1, CELDA.fondo],
            luz,
          )
        : datos.flatMap((dato, i) =>
            bloque(
              nombreDe(estado, molde, dato),
              laSuya,
              enSuPalabra(sitio + i),
              delDato(dato),
              [BLOQUE.alto - 0.1, CELDA.fondo],
              { ...luz, ...encendida(estado, laSuya) },
            ),
          )),
    letrero(
      `nombre-${id}`,
      // Los de un molde entero no caben a la vez en un teléfono: el molde ya lleva su título.
      pieza === molde || pieza === 'arrays/otros' ? null : pieza,
      [xNombre, y + (deChispas ? 0.05 : CELDA.alto), z],
      nombre,
    ),
  ];
}
const repartidas = (estado: Estado, molde: Repartido): readonly Solido[] =>
  BANDEJAS[molde].flatMap((fila, i) => {
    let x = X0;
    return fila.flatMap((una) => {
      const x0 = x + (una.deChispas === true ? ANTES_DE_LAS_CHISPAS : 0);
      x = x0 + palabrasDe(una) * PALABRA + ENTRE_BANDEJAS;
      return repartida(estado, molde, una, [x0, Z[molde] + i * PASO_DE_BANDEJA]);
    });
  });

// — Las tres clases, y dónde se sabe cuál es ——————————————————————————————————————————————————————————————————————

/** Una nube pequeña de humo, de tantas veces su tamaño. */
const bocanada = (id: string, pieza: string, [x, y, z]: V3, veces: number): readonly Solido[] =>
  (
    [
      [-0.46, 0, 0.14, 0.82],
      [0.42, 0, 0.2, 0.74],
      [0, 0.3, -0.06, 1],
      [-0.14, 0, -0.42, 0.7],
      [0.46, 0.4, -0.24, 0.56],
    ] as const
  ).map(([a, b, c, mide], i): Solido => ({
    id: `${id}/${String(i)}`,
    pieza,
    forma: 'esfera',
    en: [x + a * veces, y + b * veces, z + c * veces],
    mide: [mide * veces, mide * veces, mide * veces],
    material: 'papel',
    tono: -0.35 - 0.12 * (i % 3),
  }));
function chispa(id: string, pieza: string, [x, y, z]: V3): readonly Solido[] {
  return [
    { id, pieza, forma: 'esfera', en: [x, y + 0.15, z], mide: [0.7, 0.7, 0.7], material: 'oro' },
    ...[0, 60, 120].map((grados) =>
      caja(`${id}/${String(grados)}`, pieza, [x, y + 0.44, z], [1.7, 0.11, 0.11], 'oro', {
        giro: [0, grados, 0],
      }),
    ),
  ];
}
const metralla = (id: string, pieza: string, [x, y, z]: V3): readonly Solido[] =>
  (
    [
      [-0.42, 0.2, 0.78, 20],
      [0.44, 0.34, 0.56, 50],
      [0.16, -0.46, 0.68, 75],
    ] as const
  ).map(([a, c, lado, grados], i) =>
    caja(`${id}/${String(i)}`, pieza, [x + a, y, z + c], [lado, lado * 0.8, lado * 0.7], 'resina', {
      giro: [0, grados, 0],
    }),
  );

const CLASE = { ancho: 2.3, alto: 0.45, paso: 2.42 } as const;
/** Chispa, humo o metralla. Un hilo sale de lo que dice cuál es y llega a la del humo. */
function clases(estado: Estado, molde: Seguido): readonly Solido[] {
  const cual = MOLDES[molde].findIndex(({ dato, sobra: vacio }) => dato === undefined && vacio !== true);
  const { pieza = molde, palabras = 1 } = MOLDES[molde][cual] ?? {};
  const z = Z[molde];
  const hay = lleno(estado, molde);
  const xDe = (i: number): number => enPalabra(15) + 0.25 + CLASE.ancho / 2 + i * CLASE.paso;
  const encima: V3 = [0, SUELO + CLASE.alto, z];
  const deAtras = z - BLOQUE.fondo / 2 + 0.14;
  const sale: V3 = [enPalabra(dondeEmpieza(molde, cual) + palabras / 2), ARRIBA + 0.12, deAtras];
  const tuerce: V3 = [enPalabra(15), ARRIBA + 0.12, deAtras];
  const luz = encendida(estado, pieza, 0.8);
  return [
    ...[0, 1, 2].map((i) =>
      caja(
        `clase-${molde}-${String(i)}`,
        pieza,
        [xDe(i), SUELO, z],
        [CLASE.ancho, CLASE.alto, BLOQUE.fondo],
        i === 1 && hay ? PROPIO.material : 'carton',
        { tono: i === 1 && hay ? PROPIO.tono : -0.1, ...(i === 1 && hay && encendida(estado, pieza)) },
      ),
    ),
    ...chispa(`chispa-${molde}`, pieza, [xDe(0), encima[1], z]),
    ...bocanada(`humo-${molde}`, pieza, [xDe(1), encima[1], z + 0.1], 1.25),
    ...metralla(`metralla-${molde}`, pieza, [xDe(2), encima[1], z]),
    ...(hay
      ? [
          {
            id: `pregunta-${molde}`,
            pieza,
            forma: 'esfera',
            en: [sale[0], ARRIBA - 0.08, deAtras],
            mide: [0.4, 0.4, 0.4],
            material: 'cobre',
            ...luz,
          } as const,
          {
            id: `hilo-${molde}`,
            pieza,
            forma: 'hilo',
            en: sale,
            hasta: tuerce,
            radio: 0.1,
            material: 'cobre',
            ...luz,
          } as const,
          ...flecha(
            `elige-${molde}`,
            pieza,
            tuerce,
            [xDe(1) - 0.5, SUELO + CLASE.alto + 0.15, z - 0.95],
            { arco: 0.35, radio: 0.1 },
            luz,
          ),
        ]
      : []),
  ];
}

/** Lo que hay a la izquierda: cómo se llama cada molde y, en los dos últimos, de qué son todas sus bandejas. */
const titulo = (molde: Molde, texto: string): Solido =>
  letrero(`titulo-${molde}`, molde, [IZQUIERDA + 0.3 + anchoDe(texto) / 2, SUELO, Z[molde]], texto, PAPEL);
function aLaEntrada(estado: Estado, molde: Repartido, veces: number, baja: number): readonly Solido[] {
  const [x, z] = [IZQUIERDA + 3.6, Z[molde] + baja];
  return [
    ...bocanada(`entrada-${molde}`, molde, [x, SUELO, z], veces),
    ...flecha(
      `entra-${molde}`,
      molde,
      [x + veces * 0.95, SUELO + 0.5, z],
      [X0 - 0.5, SUELO + 0.5, z],
      { arco: 0, radio: 0.1 },
      { luz: estado.en === molde ? 0.4 : 0 },
    ),
  ];
}

const todo = (estado: Estado): readonly Solido[] => [
  caja('mesa', null, [0, 0, 0], [ANCHO + 0.4, SUELO, TOTAL], 'papel', PAPEL),
  titulo('objeto', 'objeto'),
  titulo('fila', 'fila'),
  titulo('variant', 'variant'),
  titulo('arrays', 'arrays'),
  titulo('ecs', 'ECS'),
  ...aLaEntrada(estado, 'arrays', 2.6, 1.8 * PASO_DE_BANDEJA),
  ...aLaEntrada(estado, 'ecs', 2.1, 1.45 * PASO_DE_BANDEJA),
  // El sitio de la unión, que es para lo que lleve cualquiera de las tres clases.
  caja(
    'union',
    'fila/union',
    [enPalabra(13), SUELO, Z.fila],
    [4 * PALABRA + 0.1, FONDO_BANDEJA + 0.03, BLOQUE.fondo + 0.6],
    'aluminio',
  ),
  ...seguido(estado, 'objeto'),
  ...seguido(estado, 'fila'),
  ...seguido(estado, 'variant'),
  ...clases(estado, 'objeto'),
  ...clases(estado, 'fila'),
  ...clases(estado, 'variant'),
  ...repartidas(estado, 'arrays'),
  ...repartidas(estado, 'ecs'),
];
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose } = conCamara(todo(REPOSO), { grados: 0, altura: 56 });

export const montaje = (estado: Estado): Montaje => ({ metros: 0.01, pose, solidos: todo(estado) });
