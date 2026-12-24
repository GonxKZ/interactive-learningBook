/**
 * La tabla y un analizador que la usa de verdad: en cada paso se mueve lo que dice su casilla, y de ahí salen la pila, lo
 * que queda por leer y el árbol. La pila es una escalera, y lo último que ha entrado está en el peldaño más alto.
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

const FICHAS = ['+', '*', '(', ')', 'id', '$'] as const;
const NOMBRES = ['E', 'T', 'F'] as const;
const COLUMNAS: readonly string[] = [...FICHAS, ...NOMBRES];
/** La del capítulo. Un punto es una casilla vacía, que es un error. */
const TABLA: readonly (readonly string[])[] = [
  '.  .  d4 .   d5 .  1 2 3',
  'd6 .  .  .   .  ok . . .',
  'r2 d7 .  r2  .  r2 . . .',
  'r4 r4 .  r4  .  r4 . . .',
  '.  .  d4 .   d5 .  8 2 3',
  'r6 r6 .  r6  .  r6 . . .',
  '.  .  d4 .   d5 .  . 9 3',
  '.  .  d4 .   d5 .  . . 10',
  'd6 .  .  d11 .  .  . . .',
  'r1 d7 .  r1  .  r1 . . .',
  'r3 r3 .  r3  .  r3 . . .',
  'r5 r5 .  r5  .  r5 . . .',
].map((fila) => fila.split(/\s+/u));
const REGLAS = [
  ['E', 'E + T'],
  ['E', 'T'],
  ['T', 'T * F'],
  ['T', 'F'],
  ['F', '( E )'],
  ['F', 'id'],
] as const;
const FRASE = ['id', '+', 'id', '*', 'id', '$'] as const;

const casilla = (estado: number, simbolo: string): string =>
  TABLA[estado]?.[COLUMNAS.indexOf(simbolo)] ?? '.';

interface EnLaPila {
  readonly simbolo: string;
  readonly estado: number;
  /** El nodo del árbol que le toca. */
  readonly nodo: string;
}
interface Marcha {
  readonly pila: readonly EnLaPila[];
  readonly leidas: number;
  readonly nodos: readonly string[];
}
const FONDO: EnLaPila = { simbolo: '', estado: 0, nodo: '' };
const arriba = ({ pila }: Marcha): EnLaPila => pila.at(-1) ?? FONDO;
const viene = ({ leidas }: Marcha): string => FRASE[leidas] ?? '$';
const accion = (marcha: Marcha): string => casilla(arriba(marcha).estado, viene(marcha));
const regla = (marcha: Marcha): readonly [nombre: string, derecha: string] | null => {
  const que = accion(marcha);
  return que.startsWith('r') ? (REGLAS[Number(que.slice(1)) - 1] ?? null) : null;
};
const largoDelMango = (marcha: Marcha): number => regla(marcha)?.[1].split(' ').length ?? 0;

function mover(marcha: Marcha): Marcha {
  const { pila, leidas, nodos } = marcha;
  const suya = regla(marcha);
  if (suya === null) {
    const nodo = `ficha-${String(leidas)}`;
    const entra = { simbolo: viene(marcha), estado: Number(accion(marcha).slice(1)), nodo };
    return { pila: [...pila, entra], leidas: leidas + 1, nodos: [...nodos, nodo] };
  }
  const [simbolo] = suya;
  const quedan = pila.slice(0, pila.length - largoDelMango(marcha));
  const nodo = `reducida-${String(nodos.filter((uno) => uno.startsWith('reducida')).length + 1)}`;
  const estado = Number(casilla(quedan.at(-1)?.estado ?? 0, simbolo));
  return { pila: [...quedan, { simbolo, estado, nodo }], leidas, nodos: [...nodos, nodo] };
}
const trasMover = (veces: number): Marcha =>
  Array.from({ length: veces }).reduce<Marcha>(mover, { pila: [FONDO], leidas: 0, nodos: [] });

type Mira =
  'fondo' | 'reduce' | 'desplaza' | 'casilla' | 'estado' | 'mango' | 'quitado' | 'resto' | 'ir' | 'nodo';
export interface Estado {
  /** Cuántos movimientos ha hecho ya: cinco desplazamientos y ocho reducciones hasta el final. */
  readonly hechos: number;
  readonly mira?: Mira;
}
export const REPOSO: Estado = { hechos: 11 };
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'paso-a-paso': [
    { hechos: 0, mira: 'fondo' },
    { hechos: 4, mira: 'reduce' },
    { hechos: 8, mira: 'desplaza' },
    { hechos: 8, mira: 'casilla' },
    { hechos: 11, mira: 'mango' },
    { hechos: 12, mira: 'nodo' },
    { hechos: 12, mira: 'casilla' },
    { hechos: 13, mira: 'nodo' },
  ],
  'una-reduccion': [
    { hechos: 11, mira: 'estado' },
    { hechos: 11, mira: 'casilla' },
    { hechos: 11, mira: 'quitado' },
    { hechos: 11, mira: 'resto' },
    { hechos: 11, mira: 'ir' },
    { hechos: 12, mira: 'estado' },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const COLUMNA = 2.1;
const FILA = 1.35;
const TABLA_X = -20.4;
const TABLA_Z = -8.6;

function tabla(marcha: Marcha, mira: Mira | undefined): readonly Solido[] {
  const ir = mira === 'ir';
  const buscando = mira === 'casilla' || ir;
  const debajo = marcha.pila.at(-1 - largoDelMango(marcha))?.estado ?? 0;
  const fila = ir ? debajo : arriba(marcha).estado;
  const columna = COLUMNAS.indexOf(ir ? (regla(marcha)?.[0] ?? '') : viene(marcha));
  const en = (f: number, c: number): V3 => [
    TABLA_X + c * COLUMNA + (c > FICHAS.length ? 0.6 : 0),
    SUELO,
    TABLA_Z + f * FILA,
  ];
  const una = (f: number, c: number, texto: string, luz: number, cabeza: boolean): Solido =>
    caja(
      `casilla-${String(f)}-${String(c)}`,
      cabeza ? 'tabla' : c > FICHAS.length ? 'tabla/ir' : 'tabla/accion',
      en(f, c),
      [COLUMNA - 0.12, cabeza ? 0.5 : luz === 1 ? 0.9 : 0.35, FILA - 0.12],
      cabeza ? 'cobre' : 'papel',
      {
        luz,
        tono: !cabeza && f % 2 === 0 ? -0.08 : 0,
        aparte: [0, cabeza ? 0.6 : 1.6, 0],
        turno: 0,
        impresos: texto === '' || texto === '.' ? [] : [letra(texto, 0.85)],
      },
    );
  const luzDe = (f: number, c: number): number => {
    if (!buscando) return 0;
    if (f === fila && c === columna) return 1;
    // Hasta donde se cruzan: por la fila del estado y por la columna de lo que viene.
    return (f === fila && c < columna) || (c === columna && f < fila) ? 0.22 : 0;
  };
  const suyas = [
    ...COLUMNAS.map((simbolo, c) => una(0, c + 1, simbolo, buscando && c === columna ? 0.7 : 0, true)),
    ...TABLA.flatMap((casillas, f) => [
      una(f + 1, 0, String(f), buscando && f === fila ? 0.7 : 0, true),
      ...casillas.map((texto, c) => una(f + 1, c + 1, texto, luzDe(f, c), false)),
    ]),
  ];
  return [bandeja('mesa-de-la-tabla', 'tabla', suyas, { margen: 0.5, grosor: SUELO }), ...suyas];
}

const PELDANO = 2.5;
const PILA_X = 3;
const PILA_Z = 8;
const subida = (i: number): number => 0.55 * (i + 1);

function pila(marcha: Marcha, mira: Mira | undefined): readonly Solido[] {
  const mango = largoDelMango(marcha);
  const primero = marcha.pila.length - mango;
  const enMano = mira === 'quitado';
  const ya = mira === 'resto' || mira === 'ir';
  const suyos = marcha.pila.slice(0, ya ? primero : undefined);
  const ultimo = suyos.length - 1;
  const suelta = (i: number): boolean => enMano && i >= primero;
  const peldanos = suyos.flatMap(({ simbolo, estado }, i): readonly Solido[] => {
    const x = PILA_X + i * PELDANO;
    const z = PILA_Z + (suelta(i) ? 3.4 : 0);
    const mas: Mas = { aparte: [0, 0.5 * i, 0], turno: 0.4 };
    const deArriba = i === ultimo;
    const alto = subida(i);
    const luzEstado =
      (deArriba && (mira === 'estado' || mira === 'resto' || mira === 'casilla')) ||
      (i === 0 && mira === 'fondo');
    const deSimbolo = (mira === 'mango' && i >= primero) || suelta(i) || (deArriba && mira === 'desplaza');
    return [
      ...(i === 0
        ? []
        : [
            caja(
              `simbolo-${String(i)}`,
              'pila/simbolo',
              [x, SUELO, z - 0.65],
              [PELDANO - 0.15, alto, 1.7],
              'papel',
              {
                ...mas,
                luz: deSimbolo || (deArriba && mira === 'estado') ? 0.8 : 0,
                impresos: [letra(simbolo, 1.2)],
              },
            ),
          ]),
      caja(
        `estado-${String(i)}`,
        i === 0 ? 'pila/fondo' : 'pila/estado',
        [x, SUELO, z + 0.85],
        [PELDANO - 0.15, alto, 1.2],
        'cobre',
        { ...mas, luz: luzEstado ? 1 : 0, impresos: [letra(String(estado), 0.95)] },
      ),
    ];
  });
  const hayMango = mango > 0 && !ya;
  const ancho = mango * PELDANO - 0.15;
  const barra = hayMango
    ? [
        tarjeta(
          'el-mango',
          'pila/mango',
          [PILA_X + (primero + (mango - 1) / 2) * PELDANO, SUELO, PILA_Z + (enMano ? 5.7 : 2.3)],
          { renglones: ['mango'], cuerpo: 0.85, ancho, fondo: 1.4, grosor: 0.3, letra: 'interfaz' },
          { luz: mira === 'mango' || enMano ? 1 : 0, aparte: [0, 0.8, 0], turno: 0.4 },
        ),
      ]
    : [];
  return [
    caja('mesa-de-la-pila', 'pila', [PILA_X + 2.5 * PELDANO, 0, PILA_Z + 2.4], [16.4, SUELO, 8.6], 'carton'),
    ...peldanos,
    ...barra,
  ];
}

const ENTRADA_Z = 3.6;
const enLaEntrada = (i: number): V3 => [PILA_X + i * PELDANO, SUELO, ENTRADA_Z];

function entrada(marcha: Marcha, mira: Mira | undefined): readonly Solido[] {
  const mas: Mas = { aparte: [0, 0.8, 0], turno: 0.6 };
  const suyas = FRASE.map((ficha, i) => {
    const leida = i < marcha.leidas;
    return caja(
      `entrada-${String(i)}`,
      ficha === '$' ? 'entrada/final' : 'entrada',
      enLaEntrada(i),
      [PELDANO - 0.15, leida ? 0.08 : 0.8, 1.7],
      'papel',
      {
        ...mas,
        tono: leida ? -0.3 : 0,
        luz: i === marcha.leidas && mira === 'casilla' ? 1 : 0,
        impresos: [letra(ficha, 1.1)],
      },
    );
  });
  const [x, y, z] = enLaEntrada(Math.min(marcha.leidas, FRASE.length - 1));
  return [
    bandeja('mesa-de-la-entrada', 'entrada', suyas, { margen: 0.5, grosor: SUELO }),
    ...suyas,
    tarjeta(
      'la-que-viene',
      'entrada/viene',
      [x, y, z - 1.55],
      {
        renglones: ['viene'],
        cuerpo: 0.65,
        ancho: PELDANO - 0.15,
        fondo: 1.1,
        grosor: 0.3,
        material: 'cobre',
        letra: 'interfaz',
      },
      { ...mas, luz: mira === 'casilla' ? 1 : 0 },
    ),
  ];
}

/** Los dos movimientos que hay. Está encendido el que manda la casilla. */
function movimientos(marcha: Marcha, mira: Mira | undefined): readonly Solido[] {
  const suya = regla(marcha);
  const que = accion(marcha);
  const mas: Mas = { aparte: [0, 1.2, 0], turno: 0.8 };
  const x = PILA_X + 7.4 * PELDANO;
  const una = (
    cual: 'desplazar' | 'reducir',
    renglones: readonly string[],
    z: number,
    toca: boolean,
  ): Solido =>
    tarjeta(
      cual,
      cual,
      [x, SUELO, z],
      { renglones, cuerpo: 0.9, ancho: 7.2, fondo: 3, grosor: 0.6 },
      { ...mas, luz: toca ? (mira === 'casilla' ? 1 : 0.4) : 0 },
    );
  const ultima = marcha.nodos.at(-1) ?? '';
  const desplaza = que.startsWith('d') || mira === 'desplaza';
  const suyas = [
    una(
      'desplazar',
      ['desplazar', que.startsWith('d') ? `y va al ${que.slice(1)}` : 'la que viene'],
      ENTRADA_Z,
      desplaza,
    ),
    una(
      'reducir',
      [
        'reducir',
        suya === null ? (que === 'ok' ? 'ya no queda nada' : 'el mango') : `${suya[1]}  a  ${suya[0]}`,
      ],
      PILA_Z,
      suya !== null || (mira === 'reduce' && ultima.startsWith('reducida')),
    ),
  ];
  const [fichaX, fichaY] = enLaEntrada(Math.min(marcha.leidas, FRASE.length - 1));
  const cima = PILA_X + (marcha.pila.length - 1) * PELDANO;
  return [
    ...suyas.map((una_, i) =>
      caja(
        `mesa-de-movimiento-${String(i)}`,
        una_.pieza ?? null,
        [x, 0, una_.en[2]],
        [8.2, SUELO, 4],
        'carton',
      ),
    ),
    ...suyas,
    ...flecha(
      'entra',
      'desplazar',
      [fichaX, fichaY + 0.8, ENTRADA_Z + 0.6],
      [cima + (que.startsWith('d') ? PELDANO : 0), SUELO + 0.1, PILA_Z - 0.6],
      { tendida: que.startsWith('d'), arco: 0.6 },
      mas,
    ),
  ];
}

/** El árbol entero está siempre dibujado, tumbado. Cada nodo se levanta cuando se hace. */
const RAICES: Rama = {
  id: 'reducida-8',
  hijos: [
    {
      id: 'reducida-3',
      hijos: [{ id: 'reducida-2', hijos: [{ id: 'reducida-1', hijos: [{ id: 'ficha-0' }] }] }],
    },
    { id: 'ficha-1' },
    {
      id: 'reducida-7',
      hijos: [
        { id: 'reducida-5', hijos: [{ id: 'reducida-4', hijos: [{ id: 'ficha-2' }] }] },
        { id: 'ficha-3' },
        { id: 'reducida-6', hijos: [{ id: 'ficha-4' }] },
      ],
    },
  ],
};
const ROTULOS: Readonly<Record<string, string>> = {
  ...Object.fromEntries(FRASE.map((ficha, i) => [`ficha-${String(i)}`, ficha])),
  ...Object.fromEntries(
    ['F', 'T', 'E', 'F', 'T', 'F', 'T', 'E'].map((n, i) => [`reducida-${String(i + 1)}`, n]),
  ),
};
const NODOS = sitiosDelArbol(RAICES, {
  entreHojas: 4.6,
  entreNiveles: 2.1,
  centro: [PILA_X + 4.6 * PELDANO, SUELO, -3.8],
});

function arbol({ nodos }: Marcha, mira: Mira | undefined): readonly Solido[] {
  const hecho = (id: string): boolean => nodos.includes(id);
  const piezaDe = (id: string): string =>
    id === 'reducida-7' ? 'arbol/producto' : id === 'reducida-8' ? 'arbol/suma' : 'arbol';
  const mas: Mas = { aparte: [0, 1.4, 0], turno: 1 };
  const alto = (id: string): number => (hecho(id) ? 0.8 : 0.1);
  const suyos = [...NODOS].map(([id, en]) =>
    caja(id, piezaDe(id), en, [2.6, alto(id), 1.35], id.startsWith('ficha') ? 'papel' : 'cobre', {
      ...mas,
      luz: mira === 'nodo' && id === nodos.at(-1) ? 1 : 0,
      tono: hecho(id) ? 0 : -0.25,
      impresos: [letra(ROTULOS[id] ?? '', 0.95)],
    }),
  );
  const ramas = (rama: Rama): readonly Solido[] =>
    (rama.hijos ?? []).flatMap((hijo) => {
      const [de, a] = [NODOS.get(hijo.id), NODOS.get(rama.id)];
      if (de === undefined || a === undefined) return [];
      return [
        ...(hecho(rama.id)
          ? flecha(
              `rama-${hijo.id}`,
              piezaDe(rama.id),
              [de[0], de[1] + 0.8, de[2] - 0.5],
              [a[0] + Math.sign(de[0] - a[0]) * 0.9, a[1] + 0.4, a[2] + 0.72],
              { arco: 0.15, radio: 0.06 },
              { ...mas, luz: 0 },
            )
          : []),
        ...ramas(hijo),
      ];
    });
  return [
    bandeja('mesa-del-arbol', 'arbol', suyos, { margen: 0.6, grosor: SUELO }),
    ...suyos,
    ...ramas(RAICES),
  ];
}

const solidos = ({ hechos, mira }: Estado): readonly Solido[] => {
  const marcha = trasMover(hechos);
  return [
    ...tabla(marcha, mira),
    ...pila(marcha, mira),
    ...entrada(marcha, mira),
    ...movimientos(marcha, mira),
    ...arbol(marcha, mira),
  ];
};

const POSE = conCamara(solidos(REPOSO), { grados: 0, altura: 54 }).pose;
// La misma en todos los pasos, para que el dibujo no dé saltos.
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: solidos(estado) });
