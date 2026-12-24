/**
 * El árbol de `v[i + 2]`, con las baldosas metidas debajo de los nodos que tapan. A la derecha están las tres maneras de
 * cubrirlo, y lo que cuesta cada una es la altura de su columna.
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
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const RAIZ: Rama = {
  id: 'carga',
  hijos: [
    {
      id: 'suma-16',
      hijos: [
        { id: 'suma-v', hijos: [{ id: 'v' }, { id: 'mul', hijos: [{ id: 'i' }, { id: 'ocho' }] }] },
        { id: 'dieciseis' },
      ],
    },
  ],
};
const ROTULOS: Readonly<Record<string, string>> = {
  carga: 'carga',
  'suma-16': '+',
  dieciseis: '16',
  'suma-v': '+',
  v: 'v  rdi',
  mul: '*',
  i: 'i  rsi',
  ocho: '8',
};
const PADRES: ReadonlyMap<string, string> = new Map(
  (function deAbajo(rama: Rama): readonly (readonly [string, string])[] {
    return (rama.hijos ?? []).flatMap((hijo) => [[hijo.id, rama.id] as const, ...deAbajo(hijo)]);
  })(RAIZ),
);

interface Baldosa {
  readonly id: string;
  readonly pieza: string;
  readonly tapa: readonly string[];
  readonly material: Material;
  readonly tono?: number;
}
type Cobertura = 'una' | 'dos' | 'cuatro';
const COBERTURAS: Readonly<
  Record<
    Cobertura,
    {
      readonly coste: number;
      readonly baldosas: readonly Baldosa[];
      /** Una tarjeta por pieza. */
      readonly escrito: readonly (readonly [pieza: string, renglones: readonly string[]])[];
    }
  >
> = {
  cuatro: {
    coste: 104,
    baldosas: [
      { id: 'imulq', pieza: 'cuatro', tapa: ['mul', 'ocho'], material: 'cobre' },
      { id: 'addq-v', pieza: 'cuatro', tapa: ['suma-v'], material: 'resina' },
      { id: 'addq-16', pieza: 'cuatro', tapa: ['suma-16', 'dieciseis'], material: 'cobre', tono: 0.25 },
      { id: 'movq-sola', pieza: 'cuatro', tapa: ['carga'], material: 'resina', tono: 0.25 },
    ],
    escrito: [['cuatro', ['imulq  y  addq', 'addq  y  movq']]],
  },
  dos: {
    coste: 62,
    baldosas: [
      { id: 'leaq', pieza: 'dos/leaq', tapa: ['mul', 'ocho', 'suma-v'], material: 'cobre' },
      { id: 'movq-16', pieza: 'dos/movq', tapa: ['suma-16', 'dieciseis', 'carga'], material: 'resina' },
    ],
    escrito: [
      ['dos/leaq', ['leaq (%rdi,%rsi,8), %rax']],
      ['dos/movq', ['movq 16(%rax), %rax']],
    ],
  },
  una: {
    coste: 51,
    baldosas: [
      {
        id: 'movq-entera',
        pieza: 'una',
        tapa: ['mul', 'ocho', 'suma-v', 'suma-16', 'dieciseis', 'carga'],
        material: 'oro',
      },
    ],
    escrito: [['una', ['movq 16(%rdi,%rsi,8), %rax']]],
  },
};
const LISTA = ['cuatro', 'dos', 'una'] as const satisfies readonly Cobertura[];

export interface Estado {
  /** Las baldosas que hay puestas debajo del árbol. */
  readonly puestas: readonly string[];
  readonly nodos?: readonly string[];
  readonly nueva?: string;
}
export const REPOSO: Estado = { puestas: ['leaq', 'movq-16'] };
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'la-mas-grande-primero': [
    { puestas: [], nodos: ['carga'] },
    { puestas: ['movq-entera'], nueva: 'movq-entera' },
    { puestas: ['movq-entera'], nodos: ['v'] },
    { puestas: ['movq-entera'], nodos: ['v', 'i'] },
  ],
  'de-abajo-arriba': [
    { puestas: [], nodos: ['mul'] },
    { puestas: [], nodos: ['mul', 'suma-v'] },
    { puestas: ['leaq'], nueva: 'leaq' },
    { puestas: ['leaq'], nodos: ['suma-16'] },
    { puestas: ['leaq', 'movq-16'], nueva: 'movq-16' },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const NODO = [3.6, 1.7] as const;
const LOSA = 0.45;
const ARBOL = sitiosDelArbol(RAIZ, { entreHojas: 4.7, entreNiveles: 3.1, centro: [-13, 0, 0] });
const sitio = (id: string, sitios = ARBOL): V3 => sitios.get(id) ?? [0, 0, 0];

/** Una losa debajo de cada nodo, y otra entre cada dos que tapa la misma baldosa: se ve como una sola pieza. */
function losas(
  { id, pieza, tapa, material, tono = 0 }: Baldosa,
  donde: string,
  sitios: ReadonlyMap<string, V3>,
  escala: number,
  mas: Mas,
): readonly Solido[] {
  const [ancho, fondo] = [(NODO[0] + 0.9) * escala, (NODO[1] + 0.8) * escala];
  const comun: Mas = { tono, canto: 0.02, ...mas };
  return tapa.flatMap((nodo) => {
    const [x, y, z] = sitio(nodo, sitios);
    const padre = PADRES.get(nodo) ?? '';
    const [otraX, , otraZ] = sitio(padre, sitios);
    const [izquierda, derecha] = [Math.min(x, otraX), Math.max(x, otraX)];
    return [
      caja(`${donde}/${id}/${nodo}`, pieza, [x, y, z], [ancho, LOSA, fondo], material, comun),
      ...(tapa.includes(padre)
        ? [
            caja(
              `${donde}/${id}/${nodo}-une`,
              pieza,
              [(izquierda + derecha) / 2, y, (z + otraZ) / 2],
              [derecha - izquierda + 1.6 * escala, LOSA * 0.98, Math.abs(z - otraZ)],
              material,
              comun,
            ),
          ]
        : []),
    ];
  });
}

const TODAS = LISTA.flatMap((cual) => COBERTURAS[cual].baldosas);

function arbol({ puestas, nodos = [], nueva }: Estado): readonly Solido[] {
  const sube: Mas = { aparte: [0, 3, 0], turno: 0 };
  const alto = SUELO + LOSA;
  const suyos = [...ARBOL.keys()].map((id) => {
    const [x, , z] = sitio(id);
    return tarjeta(
      `nodo-${id}`,
      `arbol/${id}`,
      [x, alto, z],
      { renglones: [ROTULOS[id] ?? ''], cuerpo: 1.05, ancho: NODO[0], fondo: NODO[1], grosor: 0.7 },
      { ...sube, luz: nodos.at(-1) === id ? 1 : nodos.includes(id) ? 0.45 : 0 },
    );
  });
  /** Sin baldosa, el nodo se apoya en un pie. */
  const pies = [...ARBOL.keys()].map((id) => {
    const [x, , z] = sitio(id);
    return caja(`pie-${id}`, `arbol/${id}`, [x, SUELO, z], [1.2, LOSA, 0.8], 'aluminio');
  });
  const ramas = [...PADRES].flatMap(([hijo, padre]) => {
    const [[x, , z], [otraX, , otraZ]] = [sitio(hijo), sitio(padre)];
    return flecha(
      `rama-${hijo}`,
      `arbol/${hijo}`,
      [x, alto + 0.7, z - 0.7],
      [otraX + Math.sign(x - otraX) * 1.2, alto + 0.35, otraZ + 0.9],
      { arco: 0.25 },
      { ...sube, luz: nodos.includes(hijo) && nodos.includes(padre) ? 1 : 0 },
    );
  });
  const enElSuelo = new Map([...ARBOL].map(([id, [x, , z]]): [string, V3] => [id, [x, SUELO, z]]));
  return [
    bandeja('mesa-del-arbol', 'arbol', pies, { margen: 2.1, grosor: SUELO }),
    ...pies,
    ...suyos,
    ...ramas,
    ...TODAS.filter(({ id }) => puestas.includes(id)).flatMap((una) =>
      losas(una, 'puesta', enElSuelo, 1, { luz: una.id === nueva ? 0.9 : 0 }),
    ),
  ];
}

const PATRON = 0.3;
const FILA_Z = { cuatro: -5.9, dos: 0, una: 5.9 } as const;

function muestras({ puestas, nueva }: Estado): readonly Solido[] {
  return LISTA.flatMap((cual) => {
    const { coste, baldosas, escrito } = COBERTURAS[cual];
    const z = FILA_Z[cual];
    const patron = sitiosDelArbol(RAIZ, {
      entreHojas: 4.7 * PATRON,
      entreNiveles: 3.1 * PATRON,
      centro: [2.2, SUELO, z],
    });
    const puesta = baldosas.every(({ id }) => puestas.includes(id));
    const mas: Mas = { aparte: [0, 1.2, 0], turno: 0.6 };
    const tarjetas = escrito.map(([pieza, renglones], i) =>
      tarjeta(
        `escrito-${cual}-${String(i)}`,
        pieza,
        [13.6, SUELO, z + (i - (escrito.length - 1) / 2) * 2.4],
        { renglones, cuerpo: 0.85, ancho: 15.4, fondo: escrito.length === 1 ? 3 : 2, grosor: 0.5 },
        { ...mas, luz: baldosas.some(({ id, pieza: suya }) => id === nueva && suya === pieza) ? 1 : 0 },
      ),
    );
    const altura = coste / 26;
    return [
      caja(`mesa-${cual}`, cual, [12.2, 0, z], [27, SUELO, 5.4], 'carton', { tono: puesta ? 0.15 : 0 }),
      ...baldosas.flatMap((una) => losas(una, 'muestra', patron, PATRON, mas)),
      ...tarjetas,
      ...(cual === 'dos'
        ? flecha(
            'por-rax',
            'dos/leaq',
            [20.6, SUELO + 0.5, z - 0.8],
            [20.6, SUELO + 0.5, z + 0.9],
            { arco: 0.9 },
            { ...mas, luz: 0 },
          )
        : []),
      caja(`coste-${cual}`, cual, [23.6, SUELO, z], [2.8, altura, 2.8], 'silicio', {
        ...mas,
        impresos: [letra(String(coste), 1.15, [0, 0], { tinta: 'claro' })],
      }),
    ];
  });
}

const solidos = (estado: Estado): readonly Solido[] => [...arbol(estado), ...muestras(estado)];
const POSE = conCamara(solidos(REPOSO), { grados: -6, altura: 52 }).pose;
// La misma en todos los pasos, para que el dibujo no dé saltos.
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: solidos(estado) });
