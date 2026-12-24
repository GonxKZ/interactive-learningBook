/**
 * El texto delante, letra a letra, y el árbol al fondo. Entre los dos, los tres métodos con su forma: una escalera de
 * diez funciones, unas barras que miden lo que atrae cada operador y las tiras que la PEG apunta debajo de las letras.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import {
  bandeja,
  caja,
  conCamara,
  flecha,
  letra,
  pasosDe,
  sitiosDelArbol,
  tarjeta,
} from '#dominio/montaje/formas.ts';
import type { Mas, Rama } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const TEXTO = 'p.vy - G * dt';
const FUNCIONES = [
  'expresion',
  'conjuncion',
  'negacion',
  'igualdad',
  'orden',
  'suma',
  'producto',
  'unario',
  'sufijo',
  'primario',
] as const;
type Funcion = (typeof FUNCIONES)[number];
/** Lo que pide cada llamada y lo que atrae cada operador, en el orden en que aparecen. */
const FUERZAS = [
  ['expresion(0)', 0],
  ['-', 60],
  ['expresion(61)', 61],
  ['*', 70],
  ['expresion(71)', 71],
] as const;
type Fuerza = (typeof FUERZAS)[number][0];
const ARBOL: Rama = {
  id: 'resta',
  hijos: [
    { id: 'campo', hijos: [{ id: 'p' }] },
    { id: 'producto', hijos: [{ id: 'G' }, { id: 'dt' }] },
  ],
};
const NODOS = {
  resta: ['-', 'nodo-resta'],
  campo: ['.vy', 'nodo-campo'],
  p: ['p', 'arbol'],
  producto: ['*', 'nodo-producto'],
  G: ['G', 'arbol'],
  dt: ['dt', 'arbol'],
} as const;
type Nodo = keyof typeof NODOS;
const esNodo = (id: string): id is Nodo => Object.hasOwn(NODOS, id);

export interface Estado {
  /** Las letras que se están leyendo, de la primera a la de detrás de la última. */
  readonly lee?: readonly [desde: number, hasta: number];
  readonly funciones?: readonly Funcion[];
  readonly fuerzas?: readonly Fuerza[];
  /** Las letras en las que acaba cada `producto` que se ha apuntado. */
  readonly tiras: number;
  readonly tira?: number;
  readonly hechos: readonly Nodo[];
  readonly nuevo?: Nodo;
  /** De dónde sale el nodo que se acaba de hacer. */
  readonly sale?: 'suma' | 'fuerza' | 'tira';
}
const CAMPO: readonly Nodo[] = ['p', 'campo'];
const CON_PRODUCTO: readonly Nodo[] = [...CAMPO, 'G', 'dt', 'producto'];
const TODOS: readonly Nodo[] = [...CON_PRODUCTO, 'resta'];
export const REPOSO: Estado = { tiras: 2, hechos: TODOS };
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'por-escalones': [
    { tiras: 0, hechos: [], lee: [0, 1] },
    { tiras: 0, hechos: ['p'], nuevo: 'p', funciones: FUNCIONES, lee: [0, 4] },
    { tiras: 0, hechos: CAMPO, nuevo: 'campo', funciones: FUNCIONES.slice(0, 6), lee: [5, 6] },
    { tiras: 0, hechos: CAMPO, funciones: ['suma'], lee: [5, 6] },
    { tiras: 0, hechos: CON_PRODUCTO, nuevo: 'producto', funciones: ['suma', 'producto'], lee: [7, 13] },
    { tiras: 0, hechos: TODOS, nuevo: 'resta', funciones: ['suma'], sale: 'suma' },
  ],
  'con-fuerzas': [
    { tiras: 0, hechos: CAMPO, fuerzas: ['expresion(0)', '-'], lee: [5, 6] },
    { tiras: 0, hechos: [...CAMPO, 'G'], nuevo: 'G', fuerzas: ['expresion(61)'], lee: [7, 8] },
    { tiras: 0, hechos: [...CAMPO, 'G'], fuerzas: ['expresion(61)', '*'], lee: [9, 10] },
    {
      tiras: 0,
      hechos: CON_PRODUCTO,
      nuevo: 'producto',
      fuerzas: ['*', 'expresion(71)'],
      lee: [11, 13],
      sale: 'fuerza',
    },
    { tiras: 0, hechos: TODOS, nuevo: 'resta', fuerzas: ['-'] },
  ],
  'con-apuntes': [
    { tiras: 1, tira: 0, hechos: CAMPO, lee: [0, 5] },
    { tiras: 2, tira: 1, hechos: CAMPO, lee: [7, 13] },
    { tiras: 2, tira: 1, hechos: CON_PRODUCTO, nuevo: 'producto', sale: 'tira' },
    { tiras: 2, hechos: TODOS, nuevo: 'resta' },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const LETRA = 1.7;
const TEXTO_Z = 6;
const letraX = (i: number): number => (i - (TEXTO.length - 1) / 2) * LETRA;

function texto({ lee }: Estado): readonly Solido[] {
  const suyas = Array.from(TEXTO, (una, i) =>
    caja(
      `letra-${String(i)}`,
      'texto',
      [letraX(i), SUELO, TEXTO_Z],
      [LETRA - 0.1, una === ' ' ? 0.3 : 0.8, 1.9],
      'papel',
      {
        luz: lee !== undefined && i >= lee[0] && i < lee[1] ? 1 : 0,
        tono: una === ' ' ? -0.25 : 0,
        aparte: [0, 0.6, 0],
        turno: 0,
        impresos: una === ' ' ? [] : [letra(una, 1.3)],
      },
    ),
  );
  return [bandeja('mesa-del-texto', 'texto', suyas, { margen: 0.5, grosor: SUELO }), ...suyas];
}

const TIRAS = [
  { id: 'primera', pieza: 'peg', desde: 0, hasta: 5, rotulo: 'producto, 0 a 5' },
  { id: 'segunda', pieza: 'apunte-producto', desde: 7, hasta: 13, rotulo: 'producto, 7 a 13' },
] as const;

/** Un apunte es tan largo como el trozo de texto del que habla. */
function peg({ tiras, tira }: Estado): readonly Solido[] {
  const suyas = TIRAS.flatMap(({ id, pieza, desde, hasta, rotulo }, i) =>
    i < tiras
      ? [
          tarjeta(
            `tira-${id}`,
            pieza,
            [(letraX(desde) + letraX(hasta - 1)) / 2, SUELO, TEXTO_Z + 3.1],
            {
              renglones: [rotulo],
              cuerpo: 0.8,
              ancho: (hasta - desde) * LETRA - 0.1,
              fondo: 1.7,
              grosor: 0.5,
              material: 'cobre',
              letra: 'interfaz',
            },
            { luz: tira === i ? 1 : 0, aparte: [0, 1.4, 0], turno: 0.2 },
          ),
        ]
      : [],
  );
  return [
    caja('mesa-de-la-peg', 'peg', [0, 0, TEXTO_Z + 3.1], [TEXTO.length * LETRA + 1, SUELO, 2.7], 'carton', {
      tono: 0.1,
      luz: 0,
    }),
    ...suyas,
  ];
}

const ESCALERA_X = -17.2;
const PELDANO = { alto: 0.45, asoma: 1.65, ancho: 9.6 } as const;
const ESCALERA_Z = -6.6;

function escalera({ funciones = [] }: Estado): readonly Solido[] {
  const suyos = FUNCIONES.map((una, i) => {
    const alto = (FUNCIONES.length - i) * PELDANO.alto;
    return caja(
      `funcion-${una}`,
      una === 'suma' ? 'llamada-suma' : una === 'producto' ? 'llamada-producto' : 'niveles',
      [ESCALERA_X, SUELO, ESCALERA_Z + (i + 0.5) * PELDANO.asoma],
      [PELDANO.ancho, alto, PELDANO.asoma],
      i % 2 === 0 ? 'papel' : 'carton',
      {
        luz: funciones.includes(una) ? (funciones.length > 2 ? 0.6 : 1) : 0,
        aparte: [0, (FUNCIONES.length - i) * 0.25, 0],
        turno: 0.5,
        impresos: [letra(una, 1)],
      },
    );
  });
  return [bandeja('mesa-de-la-escalera', 'niveles', suyos, { margen: 0.6, grosor: SUELO }), ...suyos];
}

const FUERZAS_X = 11.4;
const FUERZAS_Z = -5.4;
/** Una barra de 71 mide esto. Las cinco empiezan en la misma raya. */
const LARGO = 0.155;

function fuerzas({ fuerzas: activas = [] }: Estado): readonly Solido[] {
  const filas = FUERZAS.flatMap(([cual, vale], i): readonly Solido[] => {
    const z = FUERZAS_Z + i * 2.7;
    const operador = !cual.startsWith('e');
    const pieza = cual === 'expresion(61)' ? 'minimo-61' : cual === '*' ? 'compara-por' : 'pratt';
    const mas: Mas = { luz: activas.includes(cual) ? 1 : 0, aparte: [0, 1.4, 0], turno: 0.7 };
    const largo = Math.max(0.3, vale * LARGO);
    return [
      caja(
        `barra-${cual}`,
        pieza,
        [FUERZAS_X + largo / 2, SUELO, z],
        [largo, operador ? 1 : 0.6, 2.1],
        operador ? 'cobre' : 'papel',
        {
          ...mas,
          impresos: vale === 0 ? [] : [letra(operador ? `${cual}  ${String(vale)}` : cual, 0.95)],
        },
      ),
      ...(vale === 0
        ? [
            tarjeta(
              'rotulo-del-cero',
              pieza,
              [FUERZAS_X + 5.4, SUELO, z],
              { renglones: [cual], cuerpo: 0.95, fondo: 2.1, grosor: 0.1 },
              mas,
            ),
          ]
        : []),
    ];
  });
  return [bandeja('mesa-de-las-fuerzas', 'pratt', filas, { margen: 0.6, grosor: SUELO }), ...filas];
}

const SITIOS = sitiosDelArbol(ARBOL, { entreHojas: 5, entreNiveles: 3.4, centro: [-1, SUELO, -3.6] });

function arbol({ hechos, nuevo, sale }: Estado): readonly Solido[] {
  const mas: Mas = { aparte: [0, 2, 0], turno: 1 };
  const alto = (id: Nodo): number => (hechos.includes(id) ? 0.9 : 0.1);
  const suyos = [...SITIOS].flatMap(([id, en]): readonly Solido[] => {
    if (!esNodo(id)) return [];
    const [rotulo, pieza] = NODOS[id];
    return [
      caja(id, pieza, en, [3.4, alto(id), 1.8], pieza === 'arbol' ? 'papel' : 'cobre', {
        ...mas,
        luz: nuevo === id ? 1 : 0,
        tono: hechos.includes(id) ? 0 : -0.25,
        impresos: [letra(rotulo, 1.15)],
      }),
    ];
  });
  const ramas = (['campo', 'producto', 'p', 'G', 'dt'] as const).flatMap((hijo): readonly Solido[] => {
    const padre: Nodo = hijo === 'p' ? 'campo' : hijo === 'G' || hijo === 'dt' ? 'producto' : 'resta';
    const [de, a] = [SITIOS.get(hijo), SITIOS.get(padre)];
    if (de === undefined || a === undefined || !hechos.includes(padre)) return [];
    return flecha(
      `rama-${hijo}`,
      NODOS[padre][1],
      [de[0], de[1] + 0.9, de[2] - 0.7],
      [a[0] + Math.sign(de[0] - a[0]) * 1.2, a[1] + 0.45, a[2] + 0.95],
      { arco: 0.2 },
      { ...mas, luz: nuevo === padre ? 1 : 0 },
    );
  });
  return [
    bandeja('mesa-del-arbol', 'arbol', suyos, { margen: 0.8, grosor: SUELO }),
    ...suyos,
    ...ramas,
    ...(sale === undefined ? [] : deDonde(sale)),
  ];
}

/** Del sitio en el que se ha decidido al nodo que sale de allí. */
function deDonde(sale: NonNullable<Estado['sale']>): readonly Solido[] {
  const nodo = SITIOS.get(sale === 'suma' ? 'resta' : 'producto') ?? [0, 0, 0];
  const ORIGEN: Readonly<Record<typeof sale, V3>> = {
    suma: [ESCALERA_X + PELDANO.ancho / 2 - 0.5, SUELO + 5 * PELDANO.alto, ESCALERA_Z + 5.5 * PELDANO.asoma],
    fuerza: [FUERZAS_X + 0.4, SUELO + 1, FUERZAS_Z + 3 * 2.7],
    tira: [letraX(9.5), SUELO + 0.5, TEXTO_Z + 2.4],
  };
  const lado = sale === 'suma' ? -1.7 : 1.7;
  return flecha('de-donde-sale', null, ORIGEN[sale], [nodo[0] + lado, nodo[1] + 0.5, nodo[2]], {
    arco: 1.6,
    radio: 0.1,
  });
}

const solidos = (estado: Estado): readonly Solido[] => [
  ...texto(estado),
  ...peg(estado),
  ...escalera(estado),
  ...fuerzas(estado),
  ...arbol(estado),
];
const POSE = conCamara(solidos(REPOSO), { grados: 0, altura: 52 }).pose;
// La misma en todos los pasos, para que el dibujo no dé saltos.
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: solidos(estado) });
