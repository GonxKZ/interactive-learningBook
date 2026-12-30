/**
 * La pila es una escalera que baja hacia la derecha, con un escalón por llamada. En cada escalón hay una bandeja, que es el
 * marco, y en ella un hueco por objeto, en el orden en que están escritos. El objeto que vive llena su hueco. El que muere
 * sale a la mesa con el número que le toca, y la fila de muertos se lee de derecha a izquierda.
 *
 * Al abandonar una función, su bandeja se aparta y el escalón se queda vacío. La excepción espera detrás, en un atril que no
 * es de ningún escalón, y por eso sigue ahí cuando ya no queda la función que la lanzó.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, medidaDe, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Marco = 'main' | 'paso' | 'mover';
type Objeto = 'ventana' | 'simulacion' | 'rejilla' | 'resumen' | 'fuerza' | 'aceleracion';

export interface Estado {
  readonly marcos: readonly Marco[];
  /** El que se está abandonando: todavía se ve, pero ya no está en su escalón. */
  readonly seVa?: Marco;
  readonly vivos: readonly Objeto[];
  /** En el orden en que han muerto. */
  readonly muertos: readonly Objeto[];
  /** Recién creada, encima del `throw`, o en su sitio. */
  readonly excepcion: 'no' | 'naciendo' | 'fuera';
  readonly atendida?: true;
  readonly luz: readonly string[];
}

const TRES: readonly Marco[] = ['main', 'paso', 'mover'];
const AL_LANZAR: Estado = {
  marcos: TRES,
  vivos: ['ventana', 'simulacion', 'rejilla', 'fuerza'],
  muertos: [],
  excepcion: 'fuera',
  luz: [],
};
export const REPOSO: Estado = AL_LANZAR;

const SIN_FUERZA: Estado = {
  ...AL_LANZAR,
  vivos: ['ventana', 'simulacion', 'rejilla'],
  muertos: ['fuerza'],
};
const SIN_REJILLA: Estado = {
  ...AL_LANZAR,
  marcos: ['main', 'paso'],
  vivos: ['ventana', 'simulacion'],
  muertos: ['fuerza', 'rejilla'],
};
const SIN_SIMULACION: Estado = {
  ...AL_LANZAR,
  marcos: ['main'],
  vivos: ['ventana'],
  muertos: ['fuerza', 'rejilla', 'simulacion'],
};

export const estadoDelPaso = pasosDe<Estado>({
  'sube-la-excepcion': [
    { ...AL_LANZAR, excepcion: 'naciendo', luz: ['mover/lanzar'] },
    { ...AL_LANZAR, luz: ['excepcion'] },
    { ...SIN_FUERZA, luz: ['mover/fuerza'] },
    { ...SIN_FUERZA, seVa: 'mover', luz: ['mover/aceleracion'] },
    { ...SIN_REJILLA, luz: ['paso/rejilla'] },
    { ...SIN_REJILLA, seVa: 'paso', luz: ['paso/resumen'] },
    { ...SIN_SIMULACION, luz: ['main/try/simulacion'] },
    { ...SIN_SIMULACION, atendida: true, luz: ['main/catch', 'excepcion'] },
    { ...SIN_SIMULACION, atendida: true, luz: ['main/ventana'] },
  ],
  'sin-excepcion': [
    { ...AL_LANZAR, excepcion: 'no', luz: ['mover/fuerza'] },
    {
      ...AL_LANZAR,
      vivos: [...AL_LANZAR.vivos, 'aceleracion'],
      excepcion: 'no',
      luz: ['mover/aceleracion'],
    },
    {
      marcos: ['main', 'paso'],
      vivos: ['ventana', 'simulacion', 'rejilla', 'resumen'],
      muertos: ['aceleracion', 'fuerza'],
      excepcion: 'no',
      luz: ['paso/resumen'],
    },
    {
      marcos: ['main'],
      vivos: ['ventana'],
      muertos: ['aceleracion', 'fuerza', 'resumen', 'rejilla', 'simulacion'],
      excepcion: 'no',
      luz: ['main/try/simulacion'],
    },
    {
      marcos: ['main'],
      vivos: [],
      muertos: ['aceleracion', 'fuerza', 'resumen', 'rejilla', 'simulacion', 'ventana'],
      excepcion: 'no',
      luz: ['main/ventana'],
    },
  ],
}) satisfies EstadoDelPaso<Estado>;

const RENGLON = 2.45;
const HONDO = 10.6;
const DELANTE = HONDO / 2;
const BANDEJA = 0.4;

/** Los escalones, con las líneas que lleva escritas cada función. */
const ESCALON: Readonly<
  Record<
    Marco,
    { readonly x: number; readonly ancho: number; readonly alto: number; readonly lineas: number }
  >
> = {
  main: { x: -12.4, ancho: 13.6, alto: 5.4, lineas: 4 },
  paso: { x: 0.4, ancho: 11, alto: 3.6, lineas: 3 },
  mover: { x: 11.9, ancho: 11, alto: 1.8, lineas: 3 },
};
const NOMBRE: Readonly<Record<Marco, number>> = { main: 2, paso: 1.8, mover: 1.4 };

const OBJETOS: Readonly<
  Record<
    Objeto,
    { readonly pieza: string; readonly marco: Marco; readonly linea: number; readonly corre: number }
  >
> = {
  ventana: { pieza: 'main/ventana', marco: 'main', linea: 0, corre: -1.5 },
  simulacion: { pieza: 'main/try/simulacion', marco: 'main', linea: 1, corre: 1.5 },
  rejilla: { pieza: 'paso/rejilla', marco: 'paso', linea: 0, corre: 0 },
  resumen: { pieza: 'paso/resumen', marco: 'paso', linea: 2, corre: 0 },
  fuerza: { pieza: 'mover/fuerza', marco: 'mover', linea: 0, corre: 0 },
  aceleracion: { pieza: 'mover/aceleracion', marco: 'mover', linea: 2, corre: 0 },
};
const TODOS = [
  'ventana',
  'simulacion',
  'rejilla',
  'resumen',
  'fuerza',
  'aceleracion',
] as const satisfies readonly Objeto[];

const FICHA: V3 = [9.2, 0.95, 2];
/** Los muertos de cada función van delante de ella, y a la derecha el que muere antes. */
const enLaMesa = (cual: Objeto): V3 => {
  const { marco, linea } = OBJETOS[cual];
  return [ESCALON[marco].x + (linea === 0 ? -2.85 : 2.85), 0, DELANTE + 2.5];
};

const enciende = ({ luz }: Estado, pieza: string): number => (luz.includes(pieza) ? 1 : 0);

const SUBE = {
  bandeja: { aparte: [0, 1.2, 0], turno: 0.6 },
  bloque: { aparte: [0, 2, 0], turno: 0.4 },
  ficha: { aparte: [0, 3.6, 0], turno: 0 },
} as const satisfies Record<string, Mas>;

/** La memoria de la pila. Sigue ahí cuando la función ha acabado. */
const PILA: readonly Solido[] = TRES.map((marco) => {
  const { x, ancho, alto } = ESCALON[marco];
  return caja(`pila/${marco}`, null, [x, 0, 0], [ancho + 0.4, alto, HONDO + 0.4], 'carton', { tono: -0.35 });
});

/** El cartón del `try`, que va debajo de lo que se vigila. */
const DEL_TRY = 0.12;

/** Dónde queda una línea de una función, encima de su bandeja. */
const enLinea = (marco: Marco, linea: number, corre = 0, { seVa }: Pick<Estado, 'seVa'> = {}): V3 => {
  const { x, alto, lineas } = ESCALON[marco];
  return [x + corre + (seVa === marco ? 3.4 : 0), alto + BANDEJA, (linea - (lineas - 1) / 2) * RENGLON];
};

const deObjeto = (cual: Objeto, estado: Estado): V3 => {
  const { marco, linea, corre } = OBJETOS[cual];
  const [x, y, z] = enLinea(marco, linea, corre, estado);
  return [x, cual === 'simulacion' ? y + DEL_TRY : y, z];
};

function marco(cual: Marco, estado: Estado): readonly Solido[] {
  if (!estado.marcos.includes(cual)) return [];
  const { ancho, alto } = ESCALON[cual];
  const [x] = enLinea(cual, 0, 0, estado);
  const [placa] = medidaDe({ renglones: [cual], cuerpo: NOMBRE[cual] });
  return [
    caja(`bandeja/${cual}`, cual, [x, alto, 0], [ancho, BANDEJA, HONDO], 'papel', {
      tono: -0.25,
      // En medio de `paso` está la llamada. Con una masa de cero no se vuelve de ella.
      impresos:
        cual === 'paso'
          ? [letra(estado.excepcion === 'no' ? 'mover(2);' : 'mover(0);', 1.2, [0, -0.25])]
          : [],
      ...SUBE.bandeja,
    }),
    caja(
      `nombre/${cual}`,
      cual,
      [x, (alto + BANDEJA) / 2, DELANTE + 0.2],
      [placa, 0.15, NOMBRE[cual] * 1.25],
      'papel',
      { giro: [90, 0, 0], impresos: [letra(cual, NOMBRE[cual])], ...SUBE.bandeja },
    ),
    ...TODOS.filter((uno) => OBJETOS[uno].marco === cual && !estado.vivos.includes(uno)).map((uno) => {
      const { pieza } = OBJETOS[uno];
      return caja(`hueco/${uno}`, pieza, deObjeto(uno, estado), [9.4, 0.12, 2.1], 'carton', {
        tono: -0.7,
        luz: estado.muertos.includes(uno) ? 0 : enciende(estado, pieza),
        impresos: [letra(uno, 1.2)],
        ...SUBE.bandeja,
      });
    }),
  ];
}

function objetos(estado: Estado): readonly Solido[] {
  return TODOS.flatMap((uno) => {
    const { pieza } = OBJETOS[uno];
    const luz = enciende(estado, pieza);
    if (estado.vivos.includes(uno))
      return [
        caja(`objeto/${uno}`, pieza, deObjeto(uno, estado), FICHA, 'laca', {
          luz,
          impresos: [letra(uno, 1.25)],
          ...SUBE.ficha,
        }),
      ];
    const puesto = estado.muertos.indexOf(uno);
    if (puesto < 0) return [];
    return [
      caja(`objeto/${uno}`, pieza, enLaMesa(uno), [5.5, 0.2, 3.1], 'papel', {
        luz,
        impresos: [letra(String(puesto + 1), 1.5, [0, -0.65]), letra(uno, 0.8, [0, 0.8])],
        ...SUBE.ficha,
      }),
    ];
  });
}

/** Lo de `main` que no son objetos: el bloque que se vigila y lo que se hace si algo sale de él. */
function vigilancia(estado: Estado): readonly Solido[] {
  const [x, y, z] = enLinea('main', 1.5);
  return [
    caja('try', 'main/try', [x, y, z], [13, DEL_TRY, 2 * RENGLON - 0.1], 'cobre', {
      tono: 0.35,
      impresos: [letra('try', 1.2, [-5, -RENGLON / 2]), letra('paso();', 1.2, [-0.6, RENGLON / 2])],
      ...SUBE.bandeja,
    }),
    caja('catch', 'main/catch', enLinea('main', 3, -0.6), [11, 0.7, 2], 'cobre', {
      luz: enciende(estado, 'main/catch'),
      impresos: [letra('catch (… e)', 1.25)],
      ...SUBE.bandeja,
    }),
  ];
}

const ATRIL: V3 = [8.4, 2.6, -DELANTE - 3.6];
const QUE_PASA = ['std::domain_error', '"una partícula sin masa"'];

function excepcion(estado: Estado): readonly Solido[] {
  const { excepcion: como, marcos, atendida = false } = estado;
  const hayLanzar = marcos.includes('mover');
  const lanza = enLinea('mover', 1, 0, estado);
  // Mientras se atiende, la que se mira es la rama del `catch`. Ella solo asoma.
  const luz = enciende(estado, 'excepcion') * (atendida ? 0.5 : 1);
  const aparte: Mas = { aparte: [0, 1.4, -2.4], turno: 0.2 };
  return [
    ...(hayLanzar
      ? [
          caja('throw', 'mover/lanzar', lanza, [9.2, 0.7, 2], 'cobre', {
            luz: enciende(estado, 'mover/lanzar'),
            impresos: [letra('throw', 1.3)],
            ...SUBE.bloque,
          }),
        ]
      : []),
    ...(como === 'naciendo'
      ? [
          // Sale por un lado de la pila y todavía no se lee lo que dice.
          caja('excepcion', 'excepcion', [lanza[0] + 7, lanza[1], lanza[2]], [2.6, 0.9, 2], 'oro', {
            luz,
            ...aparte,
          }),
        ]
      : []),
    ...(como === 'fuera'
      ? [
          caja('atril', 'excepcion', [ATRIL[0], 0, ATRIL[2]], [4, ATRIL[1], 1.6], 'carton', {
            tono: -0.2,
            ...aparte,
          }),
          tarjeta(
            'excepcion',
            'excepcion',
            ATRIL,
            { renglones: QUE_PASA, cuerpo: 1.3, grosor: 0.6, material: 'oro' },
            { luz, ...aparte },
          ),
        ]
      : []),
    ...(como === 'fuera' && hayLanzar && estado.seVa !== 'mover'
      ? flecha(
          'la-crea',
          'excepcion',
          [lanza[0] + 4.2, lanza[1] + 0.7, lanza[2] - 0.6],
          [ATRIL[0] + 8.6, ATRIL[1] + 0.6, ATRIL[2] + 1.4],
          { arco: 1.2 },
          { luz, ...aparte },
        )
      : []),
    ...(atendida
      ? flecha(
          'es-la-misma',
          'main/catch',
          [enLinea('main', 3)[0] + 4.6, enLinea('main', 3)[1] + 0.7, enLinea('main', 3)[2] - 0.5],
          [ATRIL[0] - 9.6, ATRIL[1] + 0.6, ATRIL[2] + 1.4],
          { arco: 1.6 },
          { luz: enciende(estado, 'main/catch') },
        )
      : []),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...PILA,
  ...estado.marcos.flatMap((cual) => marco(cual, estado)),
  ...vigilancia(estado),
  ...objetos(estado),
  ...excepcion(estado),
];

const { metros, pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 45 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidosDe(estado) });
