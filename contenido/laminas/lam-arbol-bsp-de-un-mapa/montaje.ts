/**
 * El mapa desde arriba, con las paredes de pie, y al lado el árbol que se ha hecho con ellas. Cada pared lleva la letra
 * de su nodo. Delante van cayendo las letras en el orden en que salen, y la pared se levanta cuando le toca.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** Cuántas han salido ya, y cuántas de ellas acaban de salir. */
  readonly salen: number;
  readonly nuevas: number;
  readonly mira: 'ojo' | 'nodo-b' | null;
  /** Por dónde va el reparto de las paredes en el nodo de B, o `null` si el árbol está hecho. */
  readonly reparto: 'llegan' | 'signos' | 'cortada' | 'lejos' | 'cerca' | null;
}
export const REPOSO: Estado = { salen: 10, nuevas: 0, mira: null, reparto: null };
const EN_CAMINO: Estado = { ...REPOSO, salen: 0 };

export const estadoDelPaso = pasosDe({
  'desde-la-esquina': [
    { ...EN_CAMINO, mira: 'ojo' },
    { ...EN_CAMINO, salen: 1, nuevas: 1 },
    { ...EN_CAMINO, salen: 1, mira: 'nodo-b' },
    { ...EN_CAMINO, salen: 3, nuevas: 2 },
    { ...EN_CAMINO, salen: 7, nuevas: 4 },
    { ...EN_CAMINO, salen: 8, nuevas: 1 },
    { ...EN_CAMINO, salen: 10, nuevas: 2 },
  ],
  'partir-la-e': [
    { ...EN_CAMINO, reparto: 'llegan' },
    { ...EN_CAMINO, reparto: 'signos' },
    { ...EN_CAMINO, reparto: 'cortada' },
    { ...EN_CAMINO, reparto: 'lejos' },
    { ...EN_CAMINO, reparto: 'cerca' },
  ],
}) satisfies EstadoDelPaso<Estado>;

/* — Las paredes y el árbol ————————————————————————————————————————————————————— */

type Punto = readonly [x: number, y: number];
type Quien = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'E2' | 'F2';

interface Trozo {
  readonly id: Quien;
  readonly de: Punto;
  readonly a: Punto;
  /** Lo que se señala al tocar la pared, y al tocar su letra o su nodo. */
  readonly pared: string;
  readonly nodo: string;
  /** Dónde está su letra en el mapa. */
  readonly letrero: Punto;
  /** De quién cuelga en el árbol, y a qué lado. */
  readonly padre: Quien | null;
  readonly lado: 'delante' | 'detrás' | null;
  /** Su sitio en el árbol: a cuánto del centro, y en qué nivel. */
  readonly en: readonly [x: number, nivel: number];
}
/** `E2` y `F2` son los pedazos que quedan al otro lado de la recta de B. */
export const TROZOS: readonly Trozo[] = [
  {
    id: 'A',
    de: [2, 2],
    a: [2, 6],
    pared: 'derecha',
    nodo: 'raiz',
    letrero: [1.15, 4],
    padre: null,
    lado: null,
    en: [-5.4, 0],
  },
  {
    id: 'B',
    de: [2, 6],
    a: [6, 6],
    pared: 'derecha',
    nodo: 'nodo-b',
    letrero: [4, 5.15],
    padre: 'A',
    lado: 'detrás',
    en: [-2, 1],
  },
  {
    id: 'C',
    de: [6, 6],
    a: [6, 2],
    pared: 'derecha',
    nodo: 'derecha',
    letrero: [6.85, 4],
    padre: 'B',
    lado: 'detrás',
    en: [2.6, 2],
  },
  {
    id: 'D',
    de: [6, 2],
    a: [2, 2],
    pared: 'derecha',
    nodo: 'derecha',
    letrero: [4, 1.15],
    padre: 'C',
    lado: 'detrás',
    en: [6.6, 3],
  },
  {
    id: 'E',
    de: [9, 4],
    a: [11, 6],
    pared: 'trozo-cerca',
    nodo: 'trozo-cerca',
    letrero: [10.75, 4.75],
    padre: 'C',
    lado: 'delante',
    en: [-0.4, 3],
  },
  {
    id: 'E2',
    de: [11, 6],
    a: [12, 7],
    pared: 'trozo-lejos',
    nodo: 'trozo-lejos',
    letrero: [10.4, 7.25],
    padre: 'B',
    lado: 'delante',
    en: [-7.6, 2],
  },
  {
    id: 'F2',
    de: [12, 7],
    a: [13, 6],
    pared: 'trozo-lejos',
    nodo: 'trozo-lejos',
    letrero: [13.6, 7.25],
    padre: 'E2',
    lado: 'detrás',
    en: [-4.6, 3],
  },
  {
    id: 'F',
    de: [13, 6],
    a: [15, 4],
    pared: 'trozo-cerca',
    nodo: 'trozo-cerca',
    letrero: [13.25, 4.75],
    padre: 'E',
    lado: 'detrás',
    en: [2.4, 4],
  },
  {
    id: 'G',
    de: [15, 4],
    a: [12, 1],
    pared: 'torcida',
    nodo: 'torcida',
    letrero: [14.35, 1.95],
    padre: 'F',
    lado: 'detrás',
    en: [5, 5],
  },
  {
    id: 'H',
    de: [12, 1],
    a: [9, 4],
    pared: 'torcida',
    nodo: 'torcida',
    letrero: [9.65, 1.95],
    padre: 'G',
    lado: 'detrás',
    en: [7.6, 6],
  },
];
/** En qué orden salen con el ojo en (0, 0). */
export const ORDEN: readonly Quien[] = ['A', 'D', 'C', 'E', 'H', 'G', 'F', 'B', 'E2', 'F2'];
export const letraDe = (quien: Quien): string => quien.charAt(0);
const OJO: Punto = [0, 0];

const haSalido = (quien: Quien, { salen }: Estado): boolean => ORDEN.indexOf(quien) < salen;
const acabaDeSalir = (quien: Quien, { salen, nuevas }: Estado): boolean =>
  haSalido(quien, { ...REPOSO, salen }) && ORDEN.indexOf(quien) >= salen - nuevas;

/** Si se habla de esa pared: porque acaba de salir o porque se está repartiendo. */
function seMira(quien: Quien, estado: Estado): boolean {
  switch (estado.reparto) {
    case 'llegan':
      return quien !== 'A';
    case 'cortada':
      return quien === 'E' || quien === 'E2';
    case 'lejos':
      return quien === 'E2';
    case 'cerca':
      return quien === 'E';
    // Los signos van encima de la recta. No son de ninguna pared.
    case 'signos':
    case null:
      return acabaDeSalir(quien, estado);
  }
}

/* — El mapa ——————————————————————————————————————————————————————————————————— */

const SUELO = 0.4;
/** Lo que no está todavía se queda dentro del cartón, donde no se ve. */
const DENTRO = 0.1;
const UNO = 1.45;
const MAPA = { izquierda: -22.8, derecha: 2.3, fondo: -9.9, frente: 2.4 };
const enMapa = ([x, y]: Punto): readonly [x: number, z: number] => [
  MAPA.izquierda + 1.35 + x * UNO,
  MAPA.frente - 0.9 - y * UNO,
];
const DE_PIE = 1.5;
const TUMBADA = 0.22;

/** Una pared va de punto a punto y deja un hueco en cada extremo, para que se vea que son ocho. */
function pared({ id, de, a, pared: pieza }: Trozo, estado: Estado): Solido {
  const { reparto } = estado;
  // Mientras no se ha cortado, sus dos pedazos se tocan.
  const entera = reparto !== null && (letraDe(id) === 'F' || (letraDe(id) === 'E' && !yaSeHaCortado(estado)));
  const largo = Math.hypot(a[0] - de[0], a[1] - de[1]);
  const quita = (p: Punto): number => (entera && p[1] === 6 ? 0 : 0.17);
  const en = (t: number): Punto => [
    de[0] + (t / largo) * (a[0] - de[0]),
    de[1] + (t / largo) * (a[1] - de[1]),
  ];
  const [desde, hasta] = [quita(de), largo - quita(a)];
  const [x, z] = enMapa(en((desde + hasta) / 2));
  const dePie = reparto !== null || haSalido(id, estado);
  return caja(
    `pared-${id}`,
    pieza,
    [x, SUELO, z],
    [(hasta - desde) * UNO, dePie ? DE_PIE : TUMBADA, 0.5],
    'ceramica',
    {
      giro: [0, (Math.atan2(a[1] - de[1], a[0] - de[0]) * 180) / Math.PI, 0],
      luz: seMira(id, estado) ? 1 : 0,
      aparte: [0, 2.5, 0],
      turno: 0,
    },
  );
}
const yaSeHaCortado = ({ reparto }: Estado): boolean => reparto !== 'llegan' && reparto !== 'signos';
/** Un pedazo de los de arriba no existe hasta que se corta su pared. */
const existe = (quien: Quien, estado: Estado): boolean =>
  estado.reparto === null || (quien === 'E2' ? yaSeHaCortado(estado) : quien !== 'F2');

function letrero({ id, nodo, letrero: donde }: Trozo, estado: Estado): Solido {
  const [x, z] = enMapa(donde);
  const esta = existe(id, estado);
  return caja(`letrero-${id}`, nodo, [x, esta ? SUELO : DENTRO, z], [1.9, esta ? 0.18 : 0.1, 1.85], 'papel', {
    luz: esta && (seMira(id, estado) || (id === 'B' && estado.mira === 'nodo-b')) ? 1 : 0,
    aparte: [0, 1.2, 0],
    turno: 0.2,
    impresos: esta ? [letra(letraDe(id), 1.8, [0, 0], { letra: 'interfaz' })] : [],
  });
}

/** Lo que sale en cada punta de E al mirar de qué lado de la recta está. */
function signo(
  id: string,
  texto: string,
  [x, z]: readonly [number, number],
  alto: number,
  { reparto }: Estado,
): Solido {
  const esta = reparto !== null && reparto !== 'llegan';
  return caja(id, 'pared-e', [x, esta ? alto : DENTRO, z], esta ? [1.3, 0.3, 1.3] : [1, 0.1, 1], 'papel', {
    luz: reparto === 'signos' ? 1 : 0,
    impresos: esta ? [letra(texto, 1.7, [0, 0], { letra: 'interfaz' })] : [],
  });
}

/** El punto en el que la recta de B cruza a E, clavado con un alfiler que asoma por encima de las paredes. */
function alfiler({ reparto }: Estado): readonly Solido[] {
  const [x, z] = enMapa([11, 6]);
  const esta = reparto === 'cortada';
  const comun = { pieza: 'pared-e', luz: esta ? 1 : 0, material: 'cobre' } as const;
  return [
    {
      ...comun,
      id: 'alfiler',
      forma: 'cilindro',
      en: [x, esta ? SUELO : DENTRO, z],
      mide: esta ? [0.24, DE_PIE + 1, 0.24] : [0.2, 0.1, 0.2],
    },
    {
      ...comun,
      id: 'alfiler-cabeza',
      forma: 'esfera',
      en: [x, esta ? SUELO + DE_PIE + 0.8 : DENTRO, z],
      mide: esta ? [0.9, 0.9, 0.9] : [0.1, 0.1, 0.1],
    },
  ];
}

function mapa(estado: Estado): readonly Solido[] {
  const { izquierda, derecha, fondo, frente } = MAPA;
  const { mira, reparto } = estado;
  const [ancho, medio] = [derecha - izquierda, (izquierda + derecha) / 2];
  const [ojoX, ojoZ] = enMapa(OJO);
  const [, corteZ] = enMapa([0, 6]);
  const centroZ = (fondo + frente) / 2;
  const saleB = acabaDeSalir('B', estado);
  return [
    caja('mesa-del-mapa', 'mapa', [medio, 0, centroZ], [ancho, SUELO, frente - fondo], 'carton', {
      impresos: [letra('(0, 0)', 1.3, [ojoX + 3 - medio, ojoZ + 0.1 - centroZ], { letra: 'interfaz' })],
    }),
    ...TROZOS.flatMap((trozo) => [pared(trozo, estado), letrero(trozo, estado)]),
    caja('recta-de-b', 'corte', [medio, SUELO, corteZ], [ancho, 0.14, 0.2], 'cobre', {
      luz: mira === 'nodo-b' || reparto === 'signos' || saleB ? 1 : 0,
      aparte: [0, 1.2, 0],
      turno: 0.4,
    }),
    ...alfiler(estado),
    signo('signo-menos', '−', enMapa([9.05, 4.05]), SUELO + DE_PIE, estado),
    signo('signo-mas', '+', enMapa([12, 7.05]), SUELO + DE_PIE, estado),
    {
      id: 'ojo',
      pieza: 'ojo',
      forma: 'esfera',
      en: [ojoX, SUELO, ojoZ],
      mide: [1.8, 1.8, 1.8],
      material: 'papel',
      luz: mira === 'ojo' ? 1 : 0,
    },
    {
      id: 'pupila',
      pieza: 'ojo',
      forma: 'esfera',
      en: [ojoX + 0.5, SUELO + 0.75, ojoZ - 0.05],
      mide: [0.95, 0.95, 0.95],
      material: 'resina',
    },
  ];
}

/* — El árbol —————————————————————————————————————————————————————————————————— */

const ARBOL = { x: 12.9, ancho: 20.2, primero: -8.6, nivel: 2.62 };
const FICHA = [2.6, 0.7, 2] as const;
const DELANTE_DE_B = 'E2';
const DETRAS_DE_B = 'C';
const sitioDe = (quien: Quien): V3 => {
  const [x, nivel] = TROZOS.find(({ id }) => id === quien)?.en ?? [0, 0];
  return [ARBOL.x + x, SUELO, ARBOL.primero + nivel * ARBOL.nivel];
};

/** Mientras se reparte solo están A y B, y a cada lado de B, el pedazo de E que le ha tocado. */
function dondeEsta(quien: Quien, { reparto }: Estado): V3 | null {
  if (reparto === null || quien === 'A' || quien === 'B') return sitioDe(quien);
  if (quien === 'E2' && (reparto === 'lejos' || reparto === 'cerca')) return sitioDe(DELANTE_DE_B);
  if (quien === 'E' && reparto === 'cerca') return sitioDe(DETRAS_DE_B);
  return null;
}

function nodo({ id, nodo: pieza }: Trozo, estado: Estado): Solido {
  const donde = dondeEsta(id, estado);
  const [x, y, z] = donde ?? [sitioDe(id)[0], DENTRO, sitioDe(id)[2]];
  return caja(`nodo-${id}`, pieza, [x, y, z], donde === null ? [1, 0.1, 1] : FICHA, 'papel', {
    luz: donde !== null && (seMira(id, estado) || (id === 'B' && estado.mira === 'nodo-b')) ? 1 : 0,
    aparte: [0, 1.5, 0],
    turno: 0.2,
    impresos: donde === null ? [] : [letra(letraDe(id), 1.74, [0, 0], { letra: 'interfaz' })],
  });
}

/** Cada rama va de un nodo a uno de los suyos. Las dos de B llevan escrito de qué lado son. */
function ramas(estado: Estado): readonly Solido[] {
  return TROZOS.flatMap(({ id, padre, lado }): readonly Solido[] => {
    if (padre === null) return [];
    const [x0, , z0] = sitioDe(padre);
    const [x1, , z1] = sitioDe(id);
    const deB = padre === 'B';
    // Las de B están desde el principio: son los dos montones que se van a llenar.
    const esta = estado.reparto === null || id === 'B' || deB;
    const pieza = !deB ? 'arbol' : lado === 'delante' ? 'delante' : 'detras';
    const y = esta ? SUELO + 0.3 : DENTRO + 0.05;
    return [
      {
        id: `rama-${id}`,
        pieza,
        forma: 'hilo',
        en: [x0, y, z0],
        hasta: esta ? [x1, y, z1] : [x0 + 0.01, y, z0],
        radio: esta ? 0.17 : 0.02,
        arco: 0,
        material: deB ? 'cobre' : 'aluminio',
      },
    ];
  });
}

function arbol(estado: Estado): readonly Solido[] {
  const { x, ancho, primero, nivel } = ARBOL;
  const [bX, , bZ] = sitioDe('B');
  const mas: Mas = { aparte: [0, 1.5, 0], turno: 0.4 };
  const lado = (id: string, pieza: string, texto: string, corre: number, mide: number): Solido =>
    caja(id, pieza, [bX + corre, SUELO, bZ], [mide, 0.12, 1.8], 'papel', {
      ...mas,
      impresos: [letra(texto, 1.4, [0, 0], { letra: 'interfaz' })],
    });
  return [
    caja('mesa-del-arbol', 'arbol', [x, 0, primero + 3 * nivel], [ancho, SUELO, 6 * nivel + 2.6], 'carton'),
    ...ramas(estado),
    lado('lado-delante', 'delante', 'delante', -4.6, 5.2),
    lado('lado-detras', 'detras', 'detrás', 4.2, 4.6),
    ...TROZOS.map((trozo) => nodo(trozo, estado)),
  ];
}

/* — En qué orden salen —————————————————————————————————————————————————————————— */

function salida(estado: Estado): readonly Solido[] {
  const { izquierda, derecha } = MAPA;
  const [desde, hasta] = [MAPA.frente + 0.5, ARBOL.primero + 6 * ARBOL.nivel + 1.3];
  const [medio, z] = [(izquierda + derecha) / 2, (desde + hasta) / 2];
  const paso = 2.42;
  return [
    caja('mesa-de-salida', 'ojo', [medio, 0, z], [derecha - izquierda, SUELO, hasta - desde], 'carton', {
      impresos: [
        letra('más cerca', 1.7, [-7.8, 1.6], { letra: 'interfaz' }),
        letra('más lejos', 1.7, [7.9, 1.6], { letra: 'interfaz' }),
      ],
    }),
    ...ORDEN.flatMap((quien, i): readonly Solido[] => {
      const esta = haSalido(quien, estado);
      const x = medio + (i - (ORDEN.length - 1) / 2) * paso;
      const pieza = quien === 'B' ? 'corte' : (TROZOS.find(({ id }) => id === quien)?.nodo ?? 'ojo');
      return [
        caja(`hueco-${String(i)}`, 'ojo', [x, SUELO, z - 0.95], [2.2, 0.06, 2.3], 'carton', { tono: -0.25 }),
        caja(
          `sale-${quien}`,
          pieza,
          [x, esta ? SUELO + 0.06 : DENTRO, z - 0.95],
          esta ? [2, 0.6, 2.1] : [1, 0.1, 1],
          'papel',
          {
            luz: acabaDeSalir(quien, estado) ? 1 : 0,
            aparte: [0, 1.5, 0],
            turno: 0.6,
            impresos: esta ? [letra(letraDe(quien), 1.74, [0, 0], { letra: 'interfaz' })] : [],
          },
        ),
      ];
    }),
  ];
}

const solidos = (estado: Estado): readonly Solido[] => [...mapa(estado), ...arbol(estado), ...salida(estado)];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidos(REPOSO), { grados: -10, altura: 50 }).pose;

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: solidos(estado) });
