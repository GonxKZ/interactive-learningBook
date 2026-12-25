/**
 * Una cadena con tres puestos, y en cada uno la ficha de un fotograma distinto. Delante está la memoria. Cada bandeja
 * llega desde el puesto que la llena hasta el último que la lee, así que su largo es lo que dura. En el papel lleva lo
 * que hay de los tres fotogramas, debajo del puesto en el que está cada uno. En los recorridos, solo lo del 8.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const PUESTOS = ['juego', 'dibujo', 'gpu'] as const;
type Puesto = (typeof PUESTOS)[number];
type Bandeja = 'juego' | 'juego-dibujo' | 'dibujo-gpu' | 'juego-gpu';
/** `libre`: ya no la lee nadie, y los bloques se han devuelto. */
type Como = 'sin-usar' | 'llena' | 'libre';

export interface Estado {
  /** El fotograma que hay en el primer puesto. En los otros dos están los anteriores. */
  readonly primero: number;
  /** La ficha del primero está llegando, y todavía no se ha puesto. */
  readonly nace: boolean;
  readonly memoria: Readonly<Record<Bandeja, Como>>;
  /** De quién son los bloques: solo del 8, que es al que se sigue, o de cada uno de los tres. */
  readonly bloques: 'del-8' | 'de-los-tres';
  readonly valla: 'bajada' | 'levantada';
  /** Lo que está pasando, que es lo que se enciende. */
  readonly ahora: Puesto | Bandeja | 'ficha' | 'valla' | null;
}

const como = (juego: Como, juegoDibujo: Como, dibujoGpu: Como, juegoGpu: Como): Estado['memoria'] => ({
  juego,
  'juego-dibujo': juegoDibujo,
  'dibujo-gpu': dibujoGpu,
  'juego-gpu': juegoGpu,
});
const NACE: Estado = {
  primero: 8,
  nace: true,
  memoria: como('sin-usar', 'sin-usar', 'sin-usar', 'sin-usar'),
  bloques: 'del-8',
  valla: 'bajada',
  ahora: 'ficha',
};
/** En el papel, lo que hay guardado en un momento cualquiera: cada fotograma ha dejado algo para los que vienen detrás. */
export const REPOSO: Estado = {
  ...NACE,
  nace: false,
  memoria: como('llena', 'llena', 'llena', 'llena'),
  bloques: 'de-los-tres',
  ahora: null,
};
const SE_MUEVE: Estado = {
  ...NACE,
  nace: false,
  memoria: como('llena', 'sin-usar', 'sin-usar', 'sin-usar'),
  ahora: 'juego',
};
const LISTA: Estado = {
  ...SE_MUEVE,
  memoria: como('llena', 'llena', 'sin-usar', 'llena'),
  ahora: 'juego-dibujo',
};
const EN_EL_DIBUJO: Estado = {
  ...LISTA,
  primero: 9,
  memoria: como('libre', 'llena', 'sin-usar', 'llena'),
  ahora: 'dibujo',
};
const ORDENES: Estado = {
  ...EN_EL_DIBUJO,
  memoria: como('libre', 'llena', 'llena', 'llena'),
  ahora: 'dibujo-gpu',
};
const EN_LA_TARJETA: Estado = {
  ...ORDENES,
  primero: 10,
  memoria: como('libre', 'libre', 'llena', 'llena'),
  ahora: 'gpu',
};

export const estadoDelPaso = pasosDe({
  'tres-a-la-vez': [
    NACE,
    SE_MUEVE,
    LISTA,
    EN_EL_DIBUJO,
    ORDENES,
    EN_LA_TARJETA,
    { ...EN_LA_TARJETA, valla: 'levantada', ahora: 'valla' },
  ],
  'cuando-se-libera': [
    { ...EN_EL_DIBUJO, ahora: 'juego' },
    { ...EN_LA_TARJETA, ahora: 'juego-dibujo' },
    {
      ...EN_LA_TARJETA,
      memoria: como('libre', 'libre', 'libre', 'llena'),
      valla: 'levantada',
      ahora: 'dibujo-gpu',
    },
    {
      ...EN_LA_TARJETA,
      memoria: como('libre', 'libre', 'libre', 'libre'),
      valla: 'levantada',
      ahora: 'juego-gpu',
    },
  ],
}) satisfies EstadoDelPaso<Estado>;

/* — Los tres puestos —————————————————————————————————————————————————————————— */

const SUELO = 0.4;
const ANCHO = 13.9;
const RENDIJA = 0.5;
const enPuesto = (cual: number): number => (cual - 1) * (ANCHO + RENDIJA) - 1.2;
/** Debajo de qué puesto cae algo. */
const puestoDe = (x: number): number => Math.round((x - enPuesto(0)) / (ANCHO + RENDIJA));
const LOS_PUESTOS = { medio: -7.4, fondo: 11.2 };
/** De atrás adelante: la cosa de cada uno, la ficha y el nombre. */
const COSA = -10.8;
const FICHA = -5.8;
const NOMBRE = -3;
const SE_LLAMA: Readonly<Record<Puesto, string>> = { juego: 'juego', dibujo: 'dibujo', gpu: 'tarjeta' };
const SE_APARTA: Mas = { aparte: [0, 0, -3], turno: 0.6 };

function puesto(cual: Puesto, lugar: number): Solido {
  const { medio, fondo } = LOS_PUESTOS;
  return caja(`puesto-${cual}`, cual, [enPuesto(lugar), 0, medio], [ANCHO, SUELO, fondo], 'carton', {
    ...SE_APARTA,
    impresos: [letra(SE_LLAMA[cual], 2.15, [0, NOMBRE - medio], { letra: 'interfaz' })],
  });
}

/** Un mando: el cuerpo, los dos cuernos, la cruz y los cuatro botones. */
function mando(x: number, z: number): readonly Solido[] {
  const pieza = 'juego';
  const y = SUELO + 1;
  return [
    caja('mando', pieza, [x, SUELO, z - 0.3], [6.2, 1, 2.3], 'resina', { ...SE_APARTA, canto: 0.45 }),
    ...([-1, 1] as const).map((lado) =>
      caja(
        `mando-cuerno-${lado === 1 ? 'derecho' : 'izquierdo'}`,
        pieza,
        [x + lado * 2.7, SUELO, z + 1.1],
        [1.7, 0.9, 2.8],
        'resina',
        { ...SE_APARTA, giro: [0, lado * 16, 0], canto: 0.45 },
      ),
    ),
    ...(['largo', 'ancho'] as const).map((brazo) =>
      caja(
        `mando-cruz-${brazo}`,
        pieza,
        [x - 1.9, y, z - 0.3],
        brazo === 'largo' ? [0.45, 0.25, 1.35] : [1.35, 0.25, 0.45],
        'aluminio',
        SE_APARTA,
      ),
    ),
    ...(
      [
        [0, -0.55],
        [0.55, 0],
        [0, 0.55],
        [-0.55, 0],
      ] as const
    ).map(([dx, dz], i): Solido => ({
      ...SE_APARTA,
      id: `mando-boton-${String(i)}`,
      pieza,
      forma: 'cilindro',
      en: [x + 1.9 + dx, y, z - 0.3 + dz],
      mide: [0.5, 0.25, 0.5],
      material: 'cobre',
    })),
  ];
}

/** La lista de órdenes a medio escribir, con su lápiz. */
function lista(x: number, z: number): readonly Solido[] {
  const pieza = 'dibujo';
  return [
    caja('hoja', pieza, [x - 0.8, SUELO, z + 0.2], [5.2, 0.25, 4], 'papel', SE_APARTA),
    ...[4, 3.4, 4.2, 2].map((largo, i) =>
      caja(
        `renglon-${String(i)}`,
        pieza,
        [x - 3 + largo / 2, SUELO + 0.25, z - 1.1 + i * 0.85],
        [largo, 0.06, 0.22],
        'tungsteno',
        SE_APARTA,
      ),
    ),
    {
      ...SE_APARTA,
      id: 'lapiz',
      pieza,
      forma: 'hilo',
      en: [x - 0.7, SUELO + 0.5, z + 1.4],
      hasta: [x + 3.6, SUELO + 1.9, z - 0.9],
      radio: 0.24,
      arco: 0,
      material: 'oro',
    },
  ];
}

/** Una tarjeta gráfica tumbada, con sus dos ventiladores y los contactos dorados. */
function tarjetaGrafica(x: number, z: number): readonly Solido[] {
  const pieza = 'gpu';
  return [
    caja('placa', pieza, [x, SUELO, z], [9.6, 0.9, 3.4], 'resina', { ...SE_APARTA, canto: 0.2 }),
    caja('contactos', pieza, [x - 1, SUELO, z + 1.85], [4.6, 0.3, 0.5], 'oro', SE_APARTA),
    ...[-2.4, 2.4].flatMap((dx, i): readonly Solido[] => [
      {
        ...SE_APARTA,
        id: `ventilador-${String(i)}`,
        pieza,
        forma: 'vaso',
        en: [x + dx, SUELO + 0.9, z],
        mide: [3, 0.35, 3],
        pared: 0.2,
        lleno: 0,
        material: 'aluminio',
      },
      ...[0, 60, 120].map((grados) =>
        caja(
          `aspa-${String(i)}-${String(grados)}`,
          pieza,
          [x + dx, SUELO + 1.02, z],
          [2.4, 0.12, 0.42],
          'aluminio',
          { ...SE_APARTA, giro: [0, grados, 0] },
        ),
      ),
    ]),
  ];
}

/* — Las fichas ———————————————————————————————————————————————————————————————— */

const PRIMERA = 6;
const ULTIMA = 10;

/** Va de puesto en puesto. Antes de nacer y al acabar está dentro del cartón, donde no se ve. */
function ficha(numero: number, { primero, nace, ahora }: Estado): Solido {
  const lugar = primero - numero;
  const seVe = lugar >= 0 && lugar <= 2;
  const llega = nace && lugar === 0;
  const x = enPuesto(Math.min(2, Math.max(0, lugar)));
  const grosor = seVe ? 0.9 : 0.1;
  return caja(
    `ficha-${String(numero)}`,
    'ficha',
    [x, seVe ? SUELO + (llega ? 2.2 : 0) : 0.1, FICHA],
    [5.6, grosor, 3.3],
    'papel',
    {
      // Con su puesto: si se quedara, le taparía el nombre.
      aparte: [0, 1.6, -3],
      turno: 0.6,
      luz: numero === 8 && seVe ? (ahora === null ? 0 : 1) : 0,
      impresos: seVe ? [letra(String(numero), 2.6, [0, 0], { letra: 'interfaz' })] : [],
    },
  );
}

/* — La valla ——————————————————————————————————————————————————————————————————— */

function valla({ valla: esta, ahora }: Estado): readonly Solido[] {
  const x = enPuesto(2) + ANCHO / 2 + 1.7;
  const mas: Mas = { aparte: [2.4, 0, -3], turno: 0.4, luz: ahora === 'valla' ? 1 : 0 };
  const y = SUELO + 1.5;
  const [atras, delante] = [-9.4, -4.4];
  const levantada = esta === 'levantada';
  return [
    caja('valla-suelo', 'valla', [x, 0, LOS_PUESTOS.medio], [2.6, SUELO, LOS_PUESTOS.fondo], 'carton', {
      ...mas,
      luz: 0,
    }),
    ...[atras, delante].map((z, i) =>
      caja(`valla-poste-${String(i)}`, 'valla', [x, SUELO, z], [1, i === 0 ? 2.2 : 1.35, 1], 'aluminio', {
        ...mas,
        luz: 0,
      }),
    ),
    {
      ...mas,
      id: 'valla-brazo',
      pieza: 'valla',
      forma: 'hilo',
      en: [x, y, atras],
      hasta: levantada ? [x, y + 4.4, atras + 1.7] : [x, y, delante],
      radio: 0.22,
      arco: 0,
      material: 'cobre',
    },
  ];
}

/* — La memoria ————————————————————————————————————————————————————————————————— */

interface Tramo {
  readonly id: Bandeja;
  readonly nombre: string;
  /** De qué puesto a qué puesto. */
  readonly de: number;
  readonly a: number;
  readonly fila: number;
}
const TRAMOS: readonly Tramo[] = [
  { id: 'juego', nombre: 'del juego', de: 0, a: 0, fila: 0 },
  { id: 'dibujo-gpu', nombre: 'del dibujo a la tarjeta', de: 1, a: 2, fila: 0 },
  { id: 'juego-dibujo', nombre: 'del juego al dibujo', de: 0, a: 1, fila: 1 },
  { id: 'juego-gpu', nombre: 'del juego a la tarjeta', de: 0, a: 2, fila: 2 },
];
const FONDO = 3.2;
const enFila = (fila: number): number => 0.6 + FONDO / 2 + fila * (FONDO + 0.45);
const BLOQUE = 2.2;
/** Al principio de cada bandeja va un bloque o, si ya se ha devuelto, la palabra. Detrás, de quién a quién dura. */
const PRIMERO = 2.8;
const LETRERO = 5.4;
const CUERPO = 1.9;
const DEL_BLOQUE = 2.1;
/** Lo que mide un letrero de verdad, que es menos de lo que se le reserva. */
const anchoReal = (texto: string): number => texto.length * CUERPO * 0.42;

function tramo({ id, nombre, de, a, fila }: Tramo, estado: Estado): readonly Solido[] {
  const { memoria, bloques, primero, ahora } = estado;
  const pieza = `memoria/${id}`;
  const esta = memoria[id];
  const izquierda = enPuesto(de) - ANCHO / 2;
  const derecha = enPuesto(a) + ANCHO / 2;
  const z = enFila(fila);
  const mas: Mas = { aparte: [0, 0, 1 + fila], turno: 0.3 };
  const luz = ahora === id ? 1 : 0;
  const centro = (izquierda + derecha) / 2;
  const desde = izquierda + LETRERO + anchoReal(nombre) + 0.5;
  const cuantos = Math.floor((derecha - desde) / (BLOQUE + 0.3));
  const paso = (derecha - desde) / Math.max(1, cuantos);
  const sitios = [
    izquierda + PRIMERO,
    ...Array.from({ length: cuantos }, (_, i) => desde + (i + 0.5) * paso),
  ];
  const seVe = esta === 'llena';
  return [
    caja(`bandeja-${id}`, pieza, [centro, 0, z], [derecha - izquierda, SUELO, FONDO], 'carton', {
      ...mas,
      luz,
      impresos: [
        letra(nombre, CUERPO, [izquierda + LETRERO + anchoReal(nombre) / 2 - centro, 0], {
          letra: 'interfaz',
        }),
        ...(esta === 'libre'
          ? [letra('libre', CUERPO, [izquierda + PRIMERO - centro, 0], { letra: 'interfaz' })]
          : []),
      ],
    }),
    // Los bloques, cada uno con el número de su fotograma. Sin usar, dentro del cartón.
    ...sitios.map((x, i) =>
      caja(
        `bloque-${id}-${String(i)}`,
        pieza,
        [x, seVe ? SUELO : 0.1, z],
        [BLOQUE, seVe ? 1.1 : 0.1, BLOQUE],
        'papel',
        {
          ...mas,
          luz,
          impresos: seVe ? [letra(String(bloques === 'del-8' ? 8 : primero - puestoDe(x)), DEL_BLOQUE)] : [],
        },
      ),
    ),
  ];
}

/* — Por dónde va lo que se escribe ————————————————————————————————————————————— */

function hilos({ ahora, memoria }: Estado): readonly Solido[] {
  const encima = (lugar: number, dx: number, z: number, y = SUELO + 1): V3 => [enPuesto(lugar) + dx, y, z];
  const uno = (id: string, pieza: string, de: V3, a: V3, cuando: boolean): readonly Solido[] =>
    flecha(id, pieza, de, a, { tendida: cuando, radio: 0.16, arco: 1.8 }, { aparte: [0, 2, 0], turno: 0.1 });
  return [
    ...uno(
      'deja-la-lista',
      'memoria/juego-dibujo',
      encima(0, -1.6, FICHA + 1.6),
      encima(0, PRIMERO - ANCHO / 2 + 0.9, enFila(1) - 0.4, SUELO + 1.2),
      ahora === 'juego-dibujo' && memoria['juego-dibujo'] === 'llena',
    ),
    ...uno(
      'deja-las-ordenes',
      'memoria/dibujo-gpu',
      encima(1, -1.6, FICHA + 1.6),
      encima(1, PRIMERO - ANCHO / 2 + 0.9, enFila(0) - 0.4, SUELO + 1.2),
      ahora === 'dibujo-gpu' && memoria['dibujo-gpu'] === 'llena',
    ),
  ];
}

const solidos = (estado: Estado): readonly Solido[] => [
  ...PUESTOS.map((cual, lugar) => puesto(cual, lugar)),
  ...mando(enPuesto(0), COSA),
  ...lista(enPuesto(1), COSA),
  ...tarjetaGrafica(enPuesto(2), COSA),
  ...Array.from({ length: ULTIMA - PRIMERA + 1 }, (_, i) => ficha(PRIMERA + i, estado)),
  ...valla(estado),
  ...TRAMOS.flatMap((uno) => tramo(uno, estado)),
  ...hilos(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidos(REPOSO), { grados: -10, altura: 50 }).pose;

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: solidos(estado) });
