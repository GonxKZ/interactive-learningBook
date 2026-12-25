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
  v: 'v rdi',
  mul: '*',
  i: 'i rsi',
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
      /** La letra más grande con la que cabe lo que lleva escrito. */
      readonly cuerpo: number;
      readonly baldosas: readonly Baldosa[];
      /** Una tarjeta por pieza. */
      readonly escrito: readonly (readonly [pieza: string, renglones: readonly string[]])[];
    }
  >
> = {
  cuatro: {
    coste: 104,
    cuerpo: 1.45,
    baldosas: [
      { id: 'imulq', pieza: 'cuatro', tapa: ['mul', 'ocho'], material: 'cobre' },
      { id: 'addq-v', pieza: 'cuatro', tapa: ['suma-v'], material: 'laca' },
      { id: 'addq-16', pieza: 'cuatro', tapa: ['suma-16', 'dieciseis'], material: 'cobre', tono: 0.25 },
      { id: 'movq-sola', pieza: 'cuatro', tapa: ['carga'], material: 'laca', tono: 0.25 },
    ],
    escrito: [['cuatro', ['imulq  y  addq', 'addq  y  movq']]],
  },
  dos: {
    coste: 62,
    cuerpo: 1.23,
    baldosas: [
      { id: 'leaq', pieza: 'dos/leaq', tapa: ['mul', 'ocho', 'suma-v'], material: 'cobre' },
      { id: 'movq-16', pieza: 'dos/movq', tapa: ['suma-16', 'dieciseis', 'carga'], material: 'laca' },
    ],
    escrito: [
      ['dos/leaq', ['leaq (%rdi,%rsi,8), %rax']],
      ['dos/movq', ['movq 16(%rax), %rax']],
    ],
  },
  una: {
    coste: 51,
    cuerpo: 1.13,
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
const NODO = [3.7, 2.2] as const;
const LOSA = 0.45;
const HOJAS = 4.6;
const NIVELES = 3.95;
const ARBOL = sitiosDelArbol(RAIZ, { entreHojas: HOJAS, entreNiveles: NIVELES, centro: [-12.4, 0, 0] });
const sitio = (id: string, sitios = ARBOL): V3 => sitios.get(id) ?? [0, 0, 0];

type Punto = readonly [x: number, z: number];
/** Un rectángulo en el suelo: de dónde a dónde va, a lo ancho y a lo hondo. */
type Trozo = readonly [x0: number, x1: number, z0: number, z1: number];

/** El borde de unos trozos que se pisan, para recortarlos en una sola pieza. */
function bordeDe(trozos: readonly Trozo[]): readonly Punto[] {
  const tramos = (de: 0 | 2, a: 1 | 3): readonly (readonly [number, number])[] => {
    const filos = [...new Set(trozos.flatMap((uno) => [uno[de], uno[a]]))].sort((p, q) => p - q);
    return filos.slice(1).map((hasta, i) => [filos[i] ?? hasta, hasta]);
  };
  const [xs, zs] = [tramos(0, 1), tramos(2, 3)];
  const tapada = (i: number, j: number): boolean => {
    const [x, z] = [xs[i], zs[j]];
    if (x === undefined || z === undefined) return false;
    return trozos.some(([x0, x1, z0, z1]) => x0 <= x[0] && x[1] <= x1 && z0 <= z[0] && z[1] <= z1);
  };
  // De cada casilla tapada, los lados que dan a una que no lo está, en el sentido de las agujas del reloj.
  const lados = xs.flatMap(([x0, x1], i) =>
    zs.flatMap(([z0, z1], j) => {
      if (!tapada(i, j)) return [];
      const suyos: readonly (readonly [Punto, Punto, boolean])[] = [
        [[x0, z0], [x1, z0], tapada(i, j - 1)],
        [[x1, z0], [x1, z1], tapada(i + 1, j)],
        [[x1, z1], [x0, z1], tapada(i, j + 1)],
        [[x0, z1], [x0, z0], tapada(i - 1, j)],
      ];
      return suyos.filter(([, , dentro]) => !dentro);
    }),
  );
  const sigue = new Map(lados.map(([de, a]) => [de.join(), a]));
  const borde = lados.reduce<readonly Punto[]>(
    (hechos) => {
      const otro = sigue.get(hechos.at(-1)?.join() ?? '');
      return otro === undefined ? hechos : [...hechos, otro];
    },
    lados.slice(0, 1).map(([de]) => de),
  );
  // El último es otra vez el primero, y los que caen en medio de un lado recto sobran.
  const vuelta = borde.slice(1);
  return vuelta.filter(([x, z], i) => {
    const [antes, luego] = [vuelta.at(i - 1), vuelta[(i + 1) % vuelta.length]];
    return !((antes?.[0] === x && luego?.[0] === x) || (antes?.[1] === z && luego?.[1] === z));
  });
}

/** Una baldosa: un trozo debajo de cada nodo que tapa y, entre cada dos, lo que los une por el codo de la rama. */
function baldosa(
  { id, pieza, tapa, material, tono = 0 }: Baldosa,
  donde: string,
  sitios: ReadonlyMap<string, V3>,
  escala: number,
  mas: Mas,
): Solido {
  const [ancho, fondo] = [((NODO[0] + 0.9) * escala) / 2, ((NODO[1] + 0.8) * escala) / 2];
  const trozo = ([x0, , z0]: V3, [x1, , z1]: V3): Trozo => [
    Math.min(x0, x1) - ancho,
    Math.max(x0, x1) + ancho,
    Math.min(z0, z1) - fondo,
    Math.max(z0, z1) + fondo,
  ];
  const trozos = tapa.flatMap((nodo) => {
    const suyo = sitio(nodo, sitios);
    const padre = PADRES.get(nodo) ?? '';
    if (!tapa.includes(padre)) return [trozo(suyo, suyo)];
    const otro = sitio(padre, sitios);
    const codo: V3 = [suyo[0], suyo[1], otro[2]];
    return [trozo(suyo, codo), trozo(codo, otro)];
  });
  const [x, y, z] = sitio(tapa[0] ?? '', sitios);
  return {
    id: `${donde}/${id}`,
    pieza,
    forma: 'hoja',
    en: [x, y, z],
    hoja: { contorno: bordeDe(trozos).map(([a, b]) => [a - x, b - z]) },
    grosor: LOSA,
    material,
    tono,
    ...mas,
  };
}

const TODAS = LISTA.flatMap((cual) => COBERTURAS[cual].baldosas);

function arbol({ puestas, nodos = [], nueva }: Estado): readonly Solido[] {
  const sube: Mas = { aparte: [0, 3, 0], turno: 0 };
  const alto = SUELO + LOSA;
  const suyos = [...ARBOL.keys()].map((id) => {
    const [x, , z] = sitio(id);
    const rotulo = ROTULOS[id] ?? '';
    return caja(
      `nodo-${id}`,
      `arbol/${id}`,
      [x, alto, z],
      [rotulo.length > 2 ? 4.5 : 3.6, 0.7, NODO[1]],
      'papel',
      {
        ...sube,
        luz: nodos.at(-1) === id ? 1 : nodos.includes(id) ? 0.45 : 0,
        impresos: [letra(rotulo, 1.38)],
      },
    );
  });
  /** Sin baldosa, el nodo se apoya en un pie. */
  const pies = [...ARBOL.keys()].map((id) => {
    const [x, , z] = sitio(id);
    return caja(`pie-${id}`, `arbol/${id}`, [x, SUELO, z], [1.2, LOSA, 0.8], 'aluminio', sube);
  });
  const ramas = [...PADRES].flatMap(([hijo, padre]) => {
    const [[x, , z], [otraX, , otraZ]] = [sitio(hijo), sitio(padre)];
    return flecha(
      `rama-${hijo}`,
      `arbol/${hijo}`,
      [x, alto + 0.7, z - 0.9],
      [otraX + Math.sign(x - otraX) * 1.2, alto + 0.35, otraZ + 1.15],
      { arco: 0.25 },
      { ...sube, luz: nodos.includes(hijo) && nodos.includes(padre) ? 1 : 0 },
    );
  });
  const enElSuelo = new Map([...ARBOL].map(([id, [x, , z]]): [string, V3] => [id, [x, SUELO, z]]));
  return [
    bandeja('mesa-del-arbol', 'arbol', pies, { margen: 1.9, grosor: SUELO }),
    ...pies,
    ...suyos,
    ...ramas,
    ...TODAS.filter(({ id }) => puestas.includes(id)).map((una) =>
      baldosa(una, 'puesta', enElSuelo, 1, { luz: una.id === nueva ? 0.9 : 0 }),
    ),
  ];
}

const PATRON = 0.3;
const FILA_Z = { cuatro: -6.9, dos: 0, una: 6.9 } as const;

function muestras({ puestas, nueva }: Estado): readonly Solido[] {
  return LISTA.flatMap((cual) => {
    const { coste, cuerpo, baldosas, escrito } = COBERTURAS[cual];
    const z = FILA_Z[cual];
    const patron = sitiosDelArbol(RAIZ, {
      entreHojas: HOJAS * PATRON,
      entreNiveles: NIVELES * PATRON,
      centro: [2.5, SUELO, z],
    });
    const puesta = baldosas.every(({ id }) => puestas.includes(id));
    const mas: Mas = { aparte: [0, 1.2, 0], turno: 0.6 };
    const tarjetas = escrito.map(([pieza, renglones], i) =>
      tarjeta(
        `escrito-${cual}-${String(i)}`,
        pieza,
        [15.4, SUELO, z + (i - (escrito.length - 1) / 2) * 2.85],
        { renglones, cuerpo, ancho: 19.4, fondo: escrito.length === 1 ? 5 : 2.65, grosor: 0.5 },
        { ...mas, luz: baldosas.some(({ id, pieza: suya }) => id === nueva && suya === pieza) ? 0.5 : 0 },
      ),
    );
    const altura = coste / 26;
    return [
      caja(`mesa-${cual}`, cual, [14.1, 0, z], [29.7, SUELO, 6.6], 'carton', { tono: puesta ? 0.15 : 0 }),
      ...baldosas.map((una) => baldosa(una, 'muestra', patron, PATRON, mas)),
      ...tarjetas,
      ...(cual === 'dos'
        ? flecha(
            'por-rax',
            'dos/leaq',
            [24.4, SUELO + 0.5, z - 1.1],
            [24.4, SUELO + 0.5, z + 1.1],
            { arco: 0.9 },
            { ...mas, luz: 0 },
          )
        : []),
      caja(`coste-${cual}`, cual, [27.1, SUELO, z], [2.9, altura, 2.9], 'silicio', {
        ...mas,
        impresos: [letra(String(coste), 1.45, [0, 0], { tinta: 'claro' })],
      }),
    ];
  });
}

const solidos = (estado: Estado): readonly Solido[] => [...arbol(estado), ...muestras(estado)];
const POSE = conCamara(solidos(REPOSO), { grados: -6, altura: 52 }).pose;
// La misma en todos los pasos, para que el dibujo no dé saltos.
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: solidos(estado) });
