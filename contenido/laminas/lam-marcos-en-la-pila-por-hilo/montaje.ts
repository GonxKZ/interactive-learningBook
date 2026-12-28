/**
 * Tres sitios de la memoria, de izquierda a derecha: la pila de C, con una sola función dando vueltas; la pila de Python,
 * donde los marcos van uno al lado del otro, y el montón, donde el generador lleva el suyo dentro. El bucle señala el
 * marco que está ejecutando. Al pasar de uno a otro se mueve ese cable, y en la pila de C no se añade nada.
 *
 * Los números son los de `total(contar(3))` cuando ya se han pedido dos valores, el 0 y el 1.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const RECORRIDOS = {
  'pedir-un-valor': ['instruccion', 'referencia', 'marco-de-contar', 'variables-de-contar', 'marco-de-total'],
  llamar: ['bucle-del-interprete', 'pila-del-hilo', 'fijos', 'variables', 'bucle-del-interprete'],
} as const;
type Recorrido = keyof typeof RECORRIDOS;
type Tocada = (typeof RECORRIDOS)[Recorrido][number];

export interface Estado {
  /** El marco que está ejecutando el bucle. */
  readonly en: 'total' | 'contar' | 'nuevo';
  /** El valor que ha dado `contar` la última vez, que es también lo que vale `n`. */
  readonly n: number;
  /** En una llamada corriente, cuánto hay ya del marco nuevo. */
  readonly nuevo: 'nada' | 'sitio' | 'fijos' | 'todo';
  readonly llama: boolean;
  readonly toca: Tocada | null;
}
/** En reposo, `contar` está calculando lo que le han pedido. */
export const REPOSO: Estado = { en: 'contar', n: 1, nuevo: 'nada', llama: false, toca: null };
const EN_TOTAL: Estado = { ...REPOSO, en: 'total' };
const HISTORIAS: Readonly<Record<Recorrido, readonly Estado[]>> = {
  'pedir-un-valor': [EN_TOTAL, EN_TOTAL, REPOSO, REPOSO, { ...EN_TOTAL, n: 2 }],
  llamar: [
    { ...EN_TOTAL, llama: true },
    { ...EN_TOTAL, llama: true, nuevo: 'sitio' },
    { ...EN_TOTAL, llama: true, nuevo: 'fijos' },
    { ...EN_TOTAL, llama: true, nuevo: 'todo' },
    { ...EN_TOTAL, llama: true, nuevo: 'todo', en: 'nuevo' },
  ],
};
export const estadoDelPaso = ((nombre, paso) => {
  const recorrido = suRecorrido(RECORRIDOS, nombre);
  return { ...suPaso(HISTORIAS[recorrido], paso), toca: suPaso(RECORRIDOS[recorrido], paso) };
}) satisfies EstadoDelPaso<Estado>;

/* ---- Dónde va cada cosa ---- */

const [SUELO, ALTO] = [0.4, 0.8] as const;
/** Lo que ocupa una casilla de atrás adelante. */
const RENGLON = 1.85;
const ATRAS = -8;
const EN_X = { pilaDeC: -18.4, archivo: -9.4, total: -1.8, nuevo: 6.5, contar: 16.4 } as const;
const ANCHO = 7.6;
const enRenglon = (cual: number): number => ATRAS + (cual + 0.5) * RENGLON;
const interfaz = { letra: 'interfaz' } as const;
/** Al despiezarla, lo que va unido por cables sube junto, y abajo quedan las pilas y la placa de cada marco. */
const SUBE: V3 = [0, 1.2, 0];

/** Una casilla de un marco. */
function casilla(
  id: string,
  pieza: string,
  x: number,
  renglon: number,
  texto: string,
  {
    ancho = ANCHO,
    material = 'papel',
    cuerpo = 1.35,
    y = SUELO,
    corre = 0,
    ...mas
  }: Mas & {
    ancho?: number;
    material?: Material;
    cuerpo?: number;
    y?: number;
    /** Lo que se aparta la letra del centro, si por ahí pasa un cable. */
    corre?: number;
  } = {},
): Solido {
  return caja(id, pieza, [x, y, enRenglon(renglon)], [ancho, ALTO, RENGLON - 0.14], material, {
    ...mas,
    impresos: texto === '' ? [] : [letra(texto, cuerpo, [corre, 0])],
  });
}
/** El letrero de un marco, en su primer renglón. */
const letrero = (
  id: string,
  pieza: string,
  x: number,
  texto: string,
  mas: Mas & { y?: number; ancho?: number; corre?: number } = {},
): Solido => casilla(id, pieza, x, 0, texto, { material: 'cobre', cuerpo: 1.5, ...mas });

/* ---- La pila de C ---- */

function pilaDeC({ toca }: Estado): readonly Solido[] {
  const x = EN_X.pilaDeC;
  const mas: Mas = { aparte: SUBE };
  const luz = toca === 'bucle-del-interprete' ? 1 : 0;
  const centro = ATRAS + 5.6;
  return [
    caja('pila-de-c', 'pila-de-c', [x, 0, ATRAS + 8.4], [8.4, SUELO, 17.4], 'carton', {
      impresos: ['pila de', 'C'].map((texto, i) => letra(texto, 1.5, [0, 5.3 + i * 1.95], interfaz)),
    }),
    // Quien llamó al bucle es otra función del propio programa en C.
    casilla('pila-de-c/antes', 'pila-de-c', x, 0, '', { ...mas, ancho: 7.4, material: 'aluminio' }),
    {
      id: 'bucle-del-interprete/aro',
      pieza: 'bucle-del-interprete',
      forma: 'vaso',
      en: [x, SUELO, centro],
      mide: [6.6, 1.3, 6.6],
      pared: 0.9,
      material: 'estaño',
      luz,
      ...mas,
    },
    {
      id: 'bucle-del-interprete',
      pieza: 'bucle-del-interprete',
      forma: 'cilindro',
      en: [x, SUELO, centro],
      mide: [4.5, 1, 4.5],
      material: 'papel',
      luz,
      impresos: [letra('bucle', 1.3)],
      ...mas,
    },
  ];
}

/* ---- La pila de Python ---- */

const DE_LA_PILA = { desde: EN_X.archivo - ANCHO / 2 - 0.5, hasta: EN_X.nuevo + ANCHO / 2 + 0.6 } as const;

function pilaDelHilo(estado: Estado): readonly Solido[] {
  const { toca, n, llama } = estado;
  const luz = (pieza: Tocada): number => (toca === pieza ? 1 : 0);
  // En una llamada corriente se habla de los del marco nuevo.
  const suya = (pieza: Tocada): number => (llama ? 0 : luz(pieza));
  const x = EN_X.total;
  const deTotal: Mas = { aparte: SUBE };
  /** La placa de un marco, que son varias casillas seguidas. */
  const placa = (pieza: string, donde: number, renglones: number, encendida = 0): Solido =>
    caja(
      `${pieza}/placa`,
      pieza,
      [donde, SUELO, enRenglon((renglones - 1) / 2)],
      [ANCHO + 0.5, 0.1, renglones * RENGLON + 0.3],
      'cobre',
      { luz: encendida },
    );
  const { desde, hasta } = DE_LA_PILA;
  return [
    caja(
      'pila-del-hilo',
      'pila-del-hilo',
      [(desde + hasta) / 2, 0, ATRAS + 8.4],
      [hasta - desde, SUELO, 17.4],
      'carton',
      {
        luz: luz('pila-del-hilo'),
        impresos: ['pila de', 'Python'].map((texto, i) =>
          letra(texto, 1.5, [EN_X.archivo - (desde + hasta) / 2, 5.3 + i * 1.95], interfaz),
        ),
      },
    ),
    // El del archivo: de él solo importa que está delante.
    placa('marco-del-archivo', EN_X.archivo, 4),
    letrero('marco-del-archivo', 'marco-del-archivo', EN_X.archivo, 'archivo', { ...deTotal, corre: -0.8 }),
    ...[1, 2, 3].map((cual) =>
      casilla(`marco-del-archivo/${String(cual)}`, 'marco-del-archivo', EN_X.archivo, cual, '', {
        material: 'aluminio',
        ...deTotal,
      }),
    ),
    placa('marco-de-total', x, 9, luz('marco-de-total')),
    letrero('marco-de-total', 'marco-de-total', x, 'total', { ...deTotal, luz: luz('marco-de-total') }),
    ...fijosDe(
      '',
      x,
      1,
      { codigo: 'código', va: llama ? 'CALL' : 'FOR_ITER', luces: { va: suya('instruccion'), todos: 0 } },
      deTotal,
    ),
    ...[
      ['pasos', 'pasos'],
      ['suma', 'suma 1'],
      ['x', `x ${String(n)}`],
    ].map(([id = '', texto = ''], i) =>
      casilla(`variables/${id}`, 'variables', x, 4 + i, texto, {
        ...deTotal,
        luz: Math.max(suya('variables'), id === 'x' && toca === 'marco-de-total' ? 1 : 0),
      }),
    ),
    casilla('referencia', 'referencia', x, 7, 'recorrido', {
      ...deTotal,
      material: 'oro',
      luz: luz('referencia'),
    }),
    casilla('pila-de-valores', 'pila-de-valores', x, 8, '', { ...deTotal, material: 'plastico' }),
  ];
}

interface Fijos {
  readonly codigo: string;
  readonly va: string;
  readonly luces: { readonly va: number; readonly todos: number };
}
/** Los datos fijos, que son iguales en todos los marcos. Los de `total` se pueden tocar uno a uno. */
function fijosDe(
  prefijo: string,
  x: number,
  desde: number,
  { codigo, va, luces }: Fijos,
  { y = SUELO, ancho = ANCHO, ...mas }: Mas & { y?: number; ancho?: number },
): readonly Solido[] {
  const sueltos = prefijo === '';
  const uno = (nombre: string, pieza: string, i: number, texto: string, luz: number): Solido =>
    casilla(`${prefijo}${nombre}`, sueltos ? pieza : 'fijos', x, desde + i, texto, {
      ...mas,
      ancho: ancho - 0.6,
      y: y + 0.1,
      material: 'electrodo',
      // `YIELD_VALUE` es más largo que los demás, y así cabe.
      cuerpo: Math.min(1.3, (ancho - 1) / (0.62 * texto.length)),
      luz,
    });
  return [
    caja(
      `${prefijo}fijos`,
      'fijos',
      [x, y, enRenglon(desde + 1)],
      [ancho, 0.3, 3 * RENGLON - 0.1],
      'electrodo',
      { ...mas, aparte: [0, SUBE[1] / 2, 0], luz: luces.todos, tono: -0.2 },
    ),
    uno('codigo', 'puntero-al-codigo', 0, codigo, luces.todos),
    uno('va', 'instruccion', 1, va, Math.max(luces.va, luces.todos)),
    uno('anterior', 'marco-anterior', 2, 'anterior', luces.todos),
  ];
}

/** El de la función a la que se llama. Se hace detrás del último, sin pedir memoria. */
function marcoNuevo({ nuevo, toca, en }: Estado): readonly Solido[] {
  if (nuevo === 'nada') return [];
  const x = EN_X.nuevo;
  const mas: Mas = { aparte: SUBE };
  const conFijos = nuevo === 'fijos' || nuevo === 'todo';
  return [
    caja(
      'nuevo/sitio',
      'pila-del-hilo',
      [x, SUELO, enRenglon(2.5)],
      [ANCHO + 0.3, 0.12, 6 * RENGLON],
      'papel',
      {
        luz: toca === 'pila-del-hilo' ? 1 : 0,
      },
    ),
    ...(conFijos
      ? [
          letrero('nuevo/nombre', 'fijos', x, 'la nueva', {
            ...mas,
            y: SUELO + 0.12,
            luz: en === 'nuevo' ? 1 : 0,
          }),
          ...fijosDe(
            'nuevo/',
            x,
            1,
            { codigo: 'código', va: 'RESUME', luces: { va: 0, todos: toca === 'fijos' ? 1 : 0 } },
            { ...mas, y: SUELO + 0.12 },
          ),
        ]
      : []),
    ...(nuevo === 'todo'
      ? [4, 5].map((cual) =>
          casilla(`nuevo/argumento/${String(cual)}`, 'variables', x, cual, `argumento ${String(cual - 3)}`, {
            ...mas,
            y: SUELO + 0.12,
            cuerpo: 1.05,
            luz: toca === 'variables' ? 1 : 0,
          }),
        )
      : []),
  ];
}

/* ---- El generador, en el montón ---- */

function generador(estado: Estado): readonly Solido[] {
  const { toca, n, en } = estado;
  const x = EN_X.contar;
  const [suelo, dentro] = [SUELO, SUELO + 0.5];
  // El objeto entero sube con lo que lo señala.
  const mas: Mas = { aparte: SUBE };
  const viva = toca === 'marco-de-contar' ? 1 : 0;
  const suyas = toca === 'variables-de-contar' || (toca === 'marco-de-total' && n > 1) ? 1 : 0;
  return [
    caja('generador', 'generador', [x, 0, ATRAS + 8.4], [ANCHO + 2.4, suelo, 17.4], 'laca', {
      ...mas,
      impresos: [letra('generador', 1.5, [0, 7.25], interfaz)],
    }),
    casilla('cabecera-del-generador', 'cabecera-del-generador', x, 0, 'cabecera', {
      ...mas,
      ancho: ANCHO + 1.4,
      material: 'aluminio',
      cuerpo: 1.35,
    }),
    caja(
      'marco-de-contar',
      'marco-de-contar',
      [x, suelo, enRenglon(3.9)],
      [ANCHO + 1.4, 0.5, 6.4 * RENGLON],
      'cobre',
      { ...mas, luz: viva },
    ),
    casilla('marco-de-contar/nombre', 'marco-de-contar', x, 1.25, 'contar', {
      ...mas,
      y: dentro,
      material: 'cobre',
      cuerpo: 1.5,
      luz: viva,
    }),
    ...fijosDe(
      'contar/',
      x,
      2.3,
      {
        codigo: 'código',
        va: en === 'contar' ? 'en marcha' : 'YIELD_VALUE',
        luces: { va: 0, todos: viva * 0.5 },
      },
      { ...mas, y: dentro },
    ).map((solido): Solido => ({ ...solido, pieza: 'marco-de-contar' })),
    ...['hasta 3', `n ${String(n)}`].map((texto, i) =>
      casilla(`variables-de-contar/${String(i)}`, 'variables-de-contar', x, 5.35 + i, texto, {
        ...mas,
        y: dentro,
        luz: i === 1 ? suyas : toca === 'variables-de-contar' ? 1 : 0,
      }),
    ),
  ];
}

/* ---- Quién señala a quién ---- */

function cables({ toca, en, nuevo, llama }: Estado): readonly Solido[] {
  const arriba = SUELO + ALTO;
  const [medio, lado] = [ANCHO / 2, 0.4];
  const enElBucle: V3 = [EN_X.pilaDeC + 1.2, SUELO + 1.3, ATRAS + 2.9];
  const aQuien: Readonly<Record<Estado['en'], V3>> = {
    total: [EN_X.total, arriba + 0.2, ATRAS - 0.1],
    nuevo: [EN_X.nuevo, arriba + 0.3, ATRAS - 0.1],
    contar: [EN_X.contar - ANCHO / 2 - 0.2, arriba + 0.7, enRenglon(1.25)],
  };
  const cambia =
    toca === 'bucle-del-interprete' || toca === 'marco-de-contar' || toca === 'marco-de-total' ? 1 : 0;
  const conContar = en === 'contar';
  const deContar = SUELO + 0.6 + ALTO;
  return [
    ...flecha(
      'bucle/ejecuta',
      'bucle-del-interprete',
      enElBucle,
      aQuien[en],
      { radio: 0.24, arco: en === 'contar' ? 5 : 3.4, material: 'estaño' },
      { luz: cambia, aparte: SUBE },
    ),
    ...flecha(
      'marco-anterior/al-archivo',
      'marco-anterior',
      [EN_X.total - medio + lado, arriba + 0.1, enRenglon(3)],
      [EN_X.archivo + medio - lado, arriba + 0.3, enRenglon(0) + 0.3],
      { radio: 0.18, arco: 1.4 },
      { luz: 0, aparte: SUBE },
    ),
    ...flecha(
      'marco-de-contar/a-total',
      'marco-de-contar',
      [EN_X.contar - medio + lado, conContar ? deContar : SUELO, enRenglon(4.3)],
      [EN_X.total + medio - lado, arriba + 0.3, enRenglon(0) + 0.3],
      { radio: 0.18, arco: 2.6, tendida: conContar },
      { luz: toca === 'marco-de-contar' ? 1 : 0, aparte: SUBE },
    ),
    ...flecha(
      'referencia/al-generador',
      'referencia',
      [EN_X.total + medio - lado, arriba, enRenglon(7)],
      [EN_X.contar - medio - 0.7, SUELO + 0.3, enRenglon(7.9)],
      { radio: 0.18, arco: 1.6 },
      { luz: toca === 'referencia' ? 1 : 0, aparte: SUBE },
    ),
    ...flecha(
      'nuevo/anterior/a-total',
      'fijos',
      [EN_X.nuevo - medio + lado, nuevo === 'fijos' || nuevo === 'todo' ? arriba + 0.2 : 0.2, enRenglon(3)],
      [EN_X.total + medio - lado, arriba + 0.3, enRenglon(0) + 0.3],
      { radio: 0.18, arco: 1.4, tendida: llama && (nuevo === 'fijos' || nuevo === 'todo') },
      { luz: toca === 'fijos' ? 1 : 0 },
    ),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...pilaDeC(estado),
  ...pilaDelHilo(estado),
  ...marcoNuevo(estado),
  ...generador(estado),
  ...cables(estado),
];

const { pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 50 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
