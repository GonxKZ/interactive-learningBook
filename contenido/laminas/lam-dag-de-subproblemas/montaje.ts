/**
 * La tabla, como un mapa con relieve: cada casilla es tan alta como el número que lleva, así que el camino más corto es
 * el que menos sube. Mientras una casilla no está calculada se queda en el suelo. Delante, en un atril, está la palabra que
 * hay en la casilla de la ficha: el principio de la segunda, que ya está puesto, y el final de la primera, sin tocar.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const DE = Array.from('maceta');
type Casilla = readonly [fila: number, columna: number];
type Clase = 'abajo' | 'derecha' | 'diagonal';
/** De qué casilla se viene con cada clase de flecha. */
const CLASES: Readonly<Record<Clase, readonly [fila: number, columna: number]>> = {
  abajo: [1, 0],
  derecha: [0, 1],
  diagonal: [1, 1],
};
const esLa = ([i, j]: Casilla, [k, l]: Casilla): boolean => i === k && j === l;
const esta = (casillas: readonly Casilla[], una: Casilla): boolean =>
  casillas.some((otra) => esLa(otra, una));

const UNA: Casilla = [3, 4];
/** Cambiar la eme, dejar la a, poner la erre, cambiar la ce y dejar «eta». Es el que da el programa. */
const CAMINO: readonly Casilla[] = [
  [0, 0],
  [1, 1],
  [2, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [5, 6],
  [6, 7],
];
/** Cambia la ce por una erre y pone la pe después. */
const EL_OTRO: readonly Casilla[] = CAMINO.map((una) => (esLa(una, [2, 3]) ? [3, 3] : una));
/** Quita la eme y la ce y pone la ce, la erre y la pe. */
const SIN_CAMBIAR: readonly Casilla[] = [[0, 0], [1, 0], [1, 1], [2, 2], [3, 2], [3, 3], ...CAMINO.slice(4)];
const DE_VUELTA = CAMINO.toReversed();
/** Las que se necesitan unas a otras si de «mac» y «carp» sale una flecha hacia «ma» y «ca». */
const EN_CIRCULO: readonly Casilla[] = [2, 3].flatMap((i) => [2, 3, 4].map((j): Casilla => [i, j]));

/** En qué orden se escriben: primero las de número más bajo, y a igual número, por filas. */
const ORDENES = {
  'por-filas': ([i, j]: Casilla) => (i * j === 0 ? 0 : 1),
  'fila-a-fila': ([i]: Casilla) => i,
  'por-columnas': ([, j]: Casilla) => j,
  'por-diagonales': ([i, j]: Casilla) => i + j,
  'desde-el-final': ([i, j]: Casilla) => Math.max(6 - i, 7 - j),
  /** Fuera de la franja, llegar y volver a la última cuesta más de tres. */
  'por-la-franja': ([i, j]: Casilla) => (Math.abs(j - i) + Math.abs(j - i - 1) <= 3 ? 0 : 1),
  'con-circulo': (una: Casilla) => (Math.min(...una) < 2 ? 0 : esta(EN_CIRCULO, una) ? 2 : 1),
} as const;

export interface Estado {
  /** La palabra de arriba. La de la izquierda es siempre «maceta». */
  readonly hasta: 'carpeta' | 'carpetas' | 'maceta';
  readonly cambiar: 1 | 2;
  /** Lo que cuesta dejar una letra que es la misma en las dos. */
  readonly dejar: 0 | 1;
  /** Lo que pone en las casillas: la distancia, o las veces que se pregunta por cada una. */
  readonly pone: 'distancia' | 'preguntas' | 'preguntas-con-libreta';
  readonly orden: keyof typeof ORDENES;
  /** Cuántas hay escritas, en ese orden. */
  readonly escritas: number;
  /** Las filas de arriba que ya se han borrado. */
  readonly borradas: number;
  /** De dónde se ha probado a venir a «mac» y «carp». Tiene lo mejor que haya salido, o nada si no se ha probado. */
  readonly probadas: readonly Clase[] | null;
  /** Las casillas por las que ha pasado la ficha, que está en la última. */
  readonly camino: readonly Casilla[];
  /** Si hay una flecha de «mac» y «carp» a una de las que hacen falta para escribirla. */
  readonly vuelve: boolean;
  readonly alzadas: readonly Casilla[];
}

const ESCRITA: Estado = {
  hasta: 'carpeta',
  cambiar: 1,
  dejar: 0,
  pone: 'distancia',
  orden: 'por-filas',
  escritas: 56,
  borradas: 0,
  probadas: null,
  camino: [],
  vuelve: false,
  alzadas: [],
};
export const REPOSO: Estado = { ...ESCRITA, camino: CAMINO };

const LLEGADA: Casilla = [6, 7];
const andando = (camino: readonly Casilla[], ...alzadas: readonly Casilla[]): Estado => ({
  ...ESCRITA,
  camino,
  alzadas,
});
const alzando = (estado: Partial<Estado>, ...alzadas: readonly Casilla[]): Estado => ({
  ...ESCRITA,
  ...estado,
  alzadas,
});
const enLaFila = (i: number, ...columnas: readonly number[]): readonly Casilla[] =>
  columnas.map((j) => [i, j]);
const enLaColumna = (j: number, ...filas: readonly number[]): readonly Casilla[] => filas.map((i) => [i, j]);
const enLaDiagonal = (cual: number): readonly Casilla[] =>
  [0, 1, 2, 3, 4, 5, 6].flatMap((i): readonly Casilla[] =>
    cual - i >= 0 && cual - i <= 7 ? [[i, cual - i]] : [],
  );

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'el-mas-corto': [
    andando(CAMINO.slice(0, 1), [0, 0]),
    andando(CAMINO.slice(0, 2)),
    andando(CAMINO.slice(0, 3)),
    andando(CAMINO.slice(0, 4)),
    andando(CAMINO.slice(0, 5), UNA),
    andando(CAMINO, LLEGADA),
  ],
  'tres-maneras': [
    alzando({ escritas: 31, probadas: [] }, [2, 3], [2, 4], [3, 3]),
    alzando({ escritas: 31, probadas: ['abajo'], camino: [[2, 4]] }),
    alzando({ escritas: 31, probadas: ['abajo', 'derecha'], camino: [[3, 3]] }),
    alzando({ escritas: 31, probadas: ['abajo', 'derecha', 'diagonal'], camino: [[2, 3]] }),
  ],
  'el-otro-camino': [
    andando(EL_OTRO.slice(0, 3)),
    andando(EL_OTRO.slice(0, 4)),
    andando(EL_OTRO.slice(0, 5)),
    andando(EL_OTRO, LLEGADA),
  ],
  volver: [
    andando(DE_VUELTA.slice(0, 1), LLEGADA),
    andando(DE_VUELTA.slice(0, 4)),
    andando(DE_VUELTA.slice(0, 5)),
    andando(DE_VUELTA.slice(0, 6)),
    andando(DE_VUELTA, [0, 0]),
  ],
  'por-filas': [
    alzando({ escritas: 8 }, ...enLaFila(0, 1, 2, 3, 4, 5, 6, 7)),
    alzando({ escritas: 14 }, ...enLaColumna(0, 1, 2, 3, 4, 5, 6)),
    alzando({ escritas: 32 }, UNA),
    alzando({}, LLEGADA),
  ],
  'por-columnas': [
    alzando({ orden: 'por-columnas', escritas: 7 }, ...enLaColumna(0, 0, 1, 2, 3, 4, 5, 6)),
    alzando({ orden: 'por-columnas', escritas: 32 }, UNA),
    alzando({ orden: 'por-columnas' }, LLEGADA),
  ],
  'por-diagonales': [
    alzando({ orden: 'por-diagonales', escritas: 28 }, ...enLaDiagonal(5), ...enLaDiagonal(6)),
    alzando({ orden: 'por-diagonales', escritas: 35 }, ...enLaDiagonal(7)),
    alzando({ orden: 'por-diagonales', escritas: 41 }, ...enLaDiagonal(8)),
    alzando({ orden: 'por-diagonales' }, LLEGADA),
  ],
  'sin-libreta': [
    alzando({ pone: 'preguntas', orden: 'desde-el-final', escritas: 4 }, [5, 6]),
    alzando({ pone: 'preguntas', orden: 'desde-el-final', escritas: 16 }, UNA),
    alzando({ pone: 'preguntas', orden: 'desde-el-final' }, [0, 1]),
    alzando({ pone: 'preguntas-con-libreta', orden: 'desde-el-final' }),
  ],
  'solo-dos-filas': [
    alzando({ orden: 'fila-a-fila', escritas: 16 }, ...enLaFila(1, 0, 1, 2, 3, 4, 5, 6, 7)),
    alzando({ orden: 'fila-a-fila', escritas: 24, borradas: 1 }, ...enLaFila(2, 0, 1, 2, 3, 4, 5, 6, 7)),
    alzando({ orden: 'fila-a-fila', borradas: 5 }, LLEGADA),
    alzando({ orden: 'fila-a-fila', borradas: 5, camino: DE_VUELTA.slice(0, 2) }),
  ],
  'con-un-tope': [
    andando(enLaFila(0, 0, 1, 2, 3)),
    alzando({ orden: 'por-la-franja', escritas: 26 }),
    alzando({ orden: 'por-la-franja', escritas: 26, camino: CAMINO }, LLEGADA),
  ],
  'una-letra-mas': [
    alzando({ hasta: 'carpetas', orden: 'por-columnas' }),
    alzando(
      { hasta: 'carpetas', orden: 'por-columnas', escritas: 63 },
      ...enLaColumna(8, 0, 1, 2, 3, 4, 5, 6),
    ),
    alzando({ hasta: 'carpetas', orden: 'por-columnas', escritas: 63, camino: [...CAMINO, [6, 8]] }, [6, 8]),
  ],
  'dos-iguales': [
    alzando({ hasta: 'maceta', escritas: 49 }),
    alzando({ hasta: 'maceta', escritas: 49, camino: [0, 1, 2, 3, 4, 5, 6].map((i) => [i, i]) }, [6, 6]),
    alzando(
      { hasta: 'maceta', escritas: 49, dejar: 1, camino: [0, 1, 2, 3, 4, 5, 6].map((i) => [i, i]) },
      [6, 6],
    ),
  ],
  'cambiar-cuesta-dos': [
    alzando({ cambiar: 2 }, LLEGADA),
    alzando({ cambiar: 2, camino: SIN_CAMBIAR.slice(0, 3) }),
    alzando({ cambiar: 2, camino: SIN_CAMBIAR.slice(0, 7) }, UNA),
    alzando({ cambiar: 2, camino: SIN_CAMBIAR }, LLEGADA),
  ],
  'una-que-vuelve': [
    alzando({ orden: 'con-circulo', vuelve: true }, UNA, [2, 2]),
    alzando({ orden: 'con-circulo', vuelve: true, escritas: 50 }),
    alzando({ orden: 'con-circulo', vuelve: true, escritas: 26 }),
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

type Tabla = readonly (readonly number[])[];
const FILAS = [0, 1, 2, 3, 4, 5, 6] as const;
const columnasDe = ({ hasta }: Pick<Estado, 'hasta'>): readonly number[] =>
  Array.from({ length: hasta.length + 1 }, (_, j) => j);
const vecina = ([i, j]: Casilla, clase: Clase): Casilla => [i - CLASES[clase][0], j - CLASES[clase][1]];
const sonIguales = ([i, j]: Casilla, { hasta }: Estado): boolean =>
  i > 0 && j > 0 && DE[i - 1] === hasta[j - 1];
const cuesta = (clase: Clase, casilla: Casilla, estado: Estado): number =>
  clase !== 'diagonal' ? 1 : sonIguales(casilla, estado) ? estado.dejar : estado.cambiar;

/** Cada una sale de las que tiene encima, a la izquierda y en diagonal. */
const distancias = (estado: Estado): Tabla =>
  FILAS.reduce<Tabla>((tabla, i) => {
    const fila: number[] = [];
    for (const j of columnasDe(estado)) {
      const desde = (valor: number | undefined, clase: Clase): number =>
        (valor ?? Infinity) + cuesta(clase, [i, j], estado);
      const encima = tabla[i - 1];
      fila.push(
        i + j === 0
          ? 0
          : Math.min(
              desde(encima?.[j], 'abajo'),
              desde(fila[j - 1], 'derecha'),
              desde(encima?.[j - 1], 'diagonal'),
            ),
      );
    }
    return [...tabla, fila];
  }, []);

/** Las veces que se pregunta por cada una sin apuntar nada: las de quienes la necesitan. Los bordes contestan sin preguntar. */
const PREGUNTAS = FILAS.reduceRight<Tabla>((debajo, i) => {
  const fila = columnasDe(ESCRITA).reduceRight<readonly number[]>(
    (derecha, j) => [
      i === 6 && j === 7
        ? 1
        : (j > 0 ? (debajo[0]?.[j] ?? 0) : 0) + (i > 0 ? (derecha[0] ?? 0) : 0) + (debajo[0]?.[j + 1] ?? 0),
      ...derecha,
    ],
    [],
  );
  return [fila, ...debajo];
}, []);

/** Lo que pone en cada casilla, o `null` si está en blanco. */
type Numeros = (casilla: Casilla) => number | null;
function numerosDe(estado: Estado): Numeros {
  const { orden, escritas, borradas, pone, probadas } = estado;
  const puestas = FILAS.flatMap((i) => columnasDe(estado).map((j): Casilla => [i, j]))
    .toSorted((una, otra) => ORDENES[orden](una) - ORDENES[orden](otra))
    .slice(0, escritas);
  const distancia = distancias(estado);
  const tabla = FILAS.map((i) =>
    columnasDe(estado).map((j) => {
      if (i < borradas || !esta(puestas, [i, j])) return null;
      if (pone === 'preguntas-con-libreta') return 1;
      return (pone === 'preguntas' ? PREGUNTAS : distancia)[i]?.[j] ?? null;
    }),
  );
  /** La mejor de las maneras de llegar que se han probado. */
  const loMejor = Math.min(
    ...(probadas ?? []).map((clase) => {
      const [i, j] = vecina(UNA, clase);
      return (distancia[i]?.[j] ?? Infinity) + cuesta(clase, UNA, estado);
    }),
  );
  return (una) =>
    probadas !== null && esLa(una, UNA)
      ? Number.isFinite(loMejor)
        ? loMejor
        : null
      : (tabla[una[0]]?.[una[1]] ?? null);
}

const PASO = 3.1;
const LADO = 2.2;
/** Con cuatro cifras hace falta más sitio, y ahí las flechas no se siguen. */
const ladoDe = ({ pone }: Estado): number => (pone === 'distancia' ? LADO : 2.75);
const enX = (j: number): number => (j - 3.5) * PASO;
const enZ = (i: number): number => (i - 3) * PASO;
const EN_BLANCO = 0.25;
/** Lo que sube el relieve por cada letra que hay que tocar y, si lo que pone son preguntas, cada vez que se doblan. */
const SUBE_CON = {
  distancia: (cuantas: number) => cuantas * 0.5,
  preguntas: (cuantas: number) => Math.log2(cuantas) * 0.35,
  'preguntas-con-libreta': () => 0,
} as const;
const altoDe = (cuantas: number | null, { pone }: Estado): number =>
  cuantas === null ? EN_BLANCO : 0.7 + SUBE_CON[pone](cuantas);

const ultimaDe = ({ hasta }: Estado): Casilla => [6, hasta.length];
/** Las que pisa la ficha son del camino mientras las pisa. */
const piezaDe = (casilla: Casilla, estado: Estado): string => {
  const [i, j] = casilla;
  if (i + j === 0) return 'tabla/salida';
  if (i === 0) return 'tabla/arriba';
  if (j === 0) return 'tabla/izquierda';
  if (esLa(casilla, UNA)) return 'tabla/casilla';
  if (esLa(casilla, ultimaDe(estado))) return 'camino/llegada';
  return esta(estado.camino, casilla) ? 'camino' : 'tabla/dentro';
};
/** Al separarla suben los bordes y el camino, y lo demás se queda en la mesa. */
const SUBE = { aparte: [0, 1.2, 0], turno: 0.4 } as const;

/** Un número en su casilla, tan grande como quepa. */
const cifras = (numero: number): Impreso => {
  const dice = String(numero);
  return letra(dice, [2.45, 1.9, 1.4, 1.05][dice.length - 1] ?? 1);
};

const casillas = (estado: Estado, numeros: Numeros): readonly Solido[] =>
  FILAS.flatMap((i) =>
    columnasDe(estado).map((j) => {
      const casilla: Casilla = [i, j];
      const pieza = piezaDe(casilla, estado);
      const numero = numeros(casilla);
      const pisada = esta(estado.camino, casilla);
      return caja(
        // La última es siempre la misma, y se corre con la palabra.
        pieza === 'camino/llegada' ? 'casilla-ultima' : `casilla-${String(i)}-${String(j)}`,
        pieza,
        [enX(j), 0, enZ(i)],
        [ladoDe(estado), altoDe(numero, estado), ladoDe(estado)],
        pisada ? 'dato' : 'papel',
        {
          tono: (i + j) % 2 === 0 ? 0 : -0.1,
          luz: esta(estado.alzadas, casilla) ? 1 : pisada ? 0.3 : 0,
          impresos: numero === null ? [] : [cifras(numero)],
          ...(pieza === 'tabla/dentro' ? {} : SUBE),
        },
      );
    }),
  );

/** De qué está hecha cada letra: las de la palabra de la que se sale y las de la palabra a la que se va. */
const DE_DONDE_SALE = { material: 'oxido', tono: -0.7 } as const satisfies {
  material: Material;
  tono: number;
};
const ADONDE_VA = { material: 'carton', tono: 0 } as const satisfies { material: Material; tono: number };

/** Las letras de las dos palabras. Las de arriba suben con su columna y con la de su izquierda, para que no las tapen. */
const palabras = (estado: Estado, numeros: Numeros): readonly Solido[] => [
  ...Array.from(estado.hasta, (cual, j) =>
    caja(
      `letra-columna-${String(j + 1)}`,
      'tabla/arriba',
      [enX(j + 1), 0, enZ(0) - 2.75],
      [2.7, Math.max(...[j, j + 1].map((una) => altoDe(numeros([0, una]), estado))) + 0.05, 2.7],
      ADONDE_VA.material,
      { ...SUBE, tono: ADONDE_VA.tono, impresos: [letra(cual, 2.65)] },
    ),
  ),
  ...DE.map((cual, i) =>
    caja(
      `letra-fila-${String(i + 1)}`,
      'tabla/izquierda',
      [enX(0) - 2.75, 0, enZ(i + 1)],
      [2.7, 0.3, 2.7],
      DE_DONDE_SALE.material,
      { ...SUBE, tono: DE_DONDE_SALE.tono, impresos: [letra(cual, 2.65)] },
    ),
  ),
];

/** Va del borde de una casilla al de la siguiente, a la altura de cada una, y acaba en una bola. */
function flechaHasta(hasta: Casilla, clase: Clase, estado: Estado, numeros: Numeros): readonly Solido[] {
  const de = vecina(hasta, clase);
  if (de[0] < 0 || de[1] < 0) return [];
  const delCirculo = estado.vuelve && esta(EN_CIRCULO, de) && esta(EN_CIRCULO, hasta);
  const [alta, baja] = [numeros(hasta), numeros(de)];
  if (!delCirculo && (alta === null || baja === null)) return [];
  const gratis = clase === 'diagonal' && sonIguales(hasta, estado);
  const andada = estado.camino.some((una, n) => {
    const antes = estado.camino[n - 1];
    return (
      antes !== undefined && ((esLa(antes, de) && esLa(una, hasta)) || (esLa(antes, hasta) && esLa(una, de)))
    );
  });
  // La casilla de «mac» y «carp» prueba una detrás de otra.
  const probada = estado.probadas?.at(-1) === clase && esLa(hasta, UNA);
  const [fila, columna] = CLASES[clase];
  const punto = ([i, j]: Casilla, numero: number | null, lado: 1 | -1): V3 => [
    enX(j) + (columna * lado * ladoDe(estado)) / 2.1,
    altoDe(numero, estado) + 0.05,
    enZ(i) + (fila * lado * ladoDe(estado)) / 2.1,
  ];
  const marcada = andada || probada || delCirculo;
  const comun = {
    pieza: `flechas/${gratis ? 'gratis' : clase}`,
    material: gratis ? 'oro' : 'cobre',
    luz: marcada ? 1 : 0,
    // Las del camino, con sus casillas. Las demás, poco: si no, cruzarían los números de la fila de detrás.
    ...(andada ? SUBE : ({ aparte: [0, 0.3, 0], turno: 0 } as const)),
  } as const;
  const id = `flecha-${clase}-${String(hasta[0])}-${String(hasta[1])}`;
  const punta = punto(hasta, alta, -1);
  const bola = marcada ? 0.6 : gratis ? 0.45 : 0.32;
  return [
    {
      ...comun,
      id,
      forma: 'hilo',
      en: punto(de, baja, 1),
      hasta: punta,
      radio: marcada ? 0.2 : gratis ? 0.15 : 0.07,
      // Lo andado va a saltos, de casilla en casilla.
      arco: marcada ? 0.35 : 0,
    },
    {
      ...comun,
      id: `${id}/punta`,
      forma: 'esfera',
      en: [punta[0], punta[1] - bola / 2, punta[2]],
      mide: [bola, bola, bola],
    },
  ];
}

const flechas = (estado: Estado, numeros: Numeros): readonly Solido[] =>
  FILAS.flatMap((i) =>
    columnasDe(estado).flatMap((j) =>
      (['abajo', 'derecha', 'diagonal'] as const).flatMap((clase) =>
        flechaHasta([i, j], clase, estado, numeros),
      ),
    ),
  );

/** La que no puede haber. Pasa por encima de las demás. */
function laQueVuelve(estado: Estado, numeros: Numeros): readonly Solido[] {
  if (!estado.vuelve) return [];
  const encima = ([i, j]: Casilla, corre: number): V3 => [
    enX(j) + corre,
    altoDe(numeros([i, j]), estado) + 0.1,
    enZ(i) - corre,
  ];
  const [de, a] = [encima(UNA, 0.7), encima([2, 2], 0.7)];
  const comun = { pieza: 'flechas', material: 'dato', luz: 1 } as const;
  return [
    { ...comun, id: 'flecha-que-vuelve', forma: 'hilo', en: de, hasta: a, radio: 0.22, arco: 3.4 },
    {
      ...comun,
      id: 'flecha-que-vuelve/punta',
      forma: 'esfera',
      en: [a[0], a[1] - 0.45, a[2]],
      mide: [0.9, 0.9, 0.9],
    },
  ];
}

/** La ficha que hace el camino. */
function ficha(estado: Estado, numeros: Numeros): readonly Solido[] {
  const aqui = estado.camino.at(-1);
  if (aqui === undefined) return [];
  return [
    {
      id: 'ficha',
      pieza: 'camino',
      forma: 'cilindro',
      en: [enX(aqui[1]) + 0.8, altoDe(numeros(aqui), estado), enZ(aqui[0]) - 0.8],
      mide: [0.75, 1, 0.75],
      material: 'dato',
      luz: 1,
      aparte: [0, 1.6, 0],
      turno: 0.4,
    },
  ];
}

/** La palabra que hay en la casilla de la ficha, en su atril. Caben nueve letras entre el principio de la fila y el borde. */
const PRIMERA_LETRA = -5.9;
const DELANTE = enZ(6) + 3.1;
const ANCHO_DE_LETRA = 2.1;
function palabraAMedias({ camino, hasta }: Estado): readonly Solido[] {
  const aqui = camino.at(-1);
  if (aqui === undefined) return [];
  const [i, j] = aqui;
  const letras = [
    ...Array.from(hasta.slice(0, j), (cual, n) => ({ id: `puesta-${String(n + 1)}`, cual, ...ADONDE_VA })),
    ...DE.slice(i).map((cual, n) => ({ id: `por-tocar-${String(i + n + 1)}`, cual, ...DE_DONDE_SALE })),
  ];
  const enElAire = { aparte: [0, 0, 1.4], turno: 0.2 } as const;
  return [
    caja(
      'atril',
      'camino/palabra',
      [PRIMERA_LETRA + ((letras.length - 1) * ANCHO_DE_LETRA) / 2, 0, DELANTE],
      [letras.length * ANCHO_DE_LETRA + 0.3, 0.25, 2.6],
      'papel',
      enElAire,
    ),
    ...letras.map(({ id, cual, material, tono }, sitio) =>
      caja(
        id,
        'camino/palabra',
        [PRIMERA_LETRA + sitio * ANCHO_DE_LETRA, 0.25, DELANTE],
        [1.95, 0.45, 2.1],
        material,
        { ...enElAire, tono, impresos: [letra(cual, 1.75)] },
      ),
    ),
  ];
}

function solidosDe(estado: Estado): readonly Solido[] {
  const numeros = numerosDe(estado);
  return [
    ...casillas(estado, numeros),
    ...palabras(estado, numeros),
    ...flechas(estado, numeros),
    ...laQueVuelve(estado, numeros),
    ...ficha(estado, numeros),
    ...palabraAMedias(estado),
  ];
}

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -14, altura: 50 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
