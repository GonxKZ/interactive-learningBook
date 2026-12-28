/**
 * Dos arrays en dos atriles, uno detrás de otro, con las mismas quince claves. El de atrás está en orden. El de delante va
 * por pisos, y los pisos son peldaños. Al colocar las claves, cada ficha baja de un atril al otro. Al levantar el de
 * delante pasa lo contrario: las fichas suben entre los dos y se quedan en forma de árbol, cada una debajo de su sitio en
 * el array ordenado.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { atril, caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Las de `arboles-para-la-cache/eytzinger`. */
const CLAVES = Array.from({ length: 15 }, (_, sitio) => 2 * sitio + 2);
const CASILLAS = CLAVES.length + 1;
const PISOS = ['uno', 'dos', 'tres', 'cuatro'] as const;

/** Qué clave va a cada casilla, recorriendo el árbol en orden. La casilla 0 no se usa. */
function porPisos(): readonly (number | null)[] {
  const casillas: (number | null)[] = Array.from({ length: CASILLAS }, () => null);
  let siguiente = 0;
  const poner = (casilla: number): void => {
    if (casilla >= CASILLAS) return;
    poner(2 * casilla);
    casillas[casilla] = CLAVES[siguiente] ?? null;
    siguiente += 1;
    poner(2 * casilla + 1);
  };
  poner(1);
  return casillas;
}
export const POR_PISOS = porPisos();

const pisoDe = (casilla: number): number => Math.floor(Math.log2(Math.max(1, casilla)));

export interface Estado {
  /** Cuántos pisos se han colocado ya. Lo que falta sigue en el array ordenado. */
  readonly colocados: number;
  /** Las casillas por las que ha pasado la búsqueda. */
  readonly camino: readonly number[];
  /** Si se ha pedido la línea de cuatro pasos más allá. */
  readonly pedida: boolean;
  /** Lo que se enciende, por el `id` del sólido. */
  readonly luces: readonly string[];
}

const lasDelPiso = (piso: number): readonly string[] =>
  POR_PISOS.flatMap((clave, casilla) =>
    clave !== null && casilla > 0 && pisoDe(casilla) === piso ? [`ficha-${String(clave)}`] : [],
  );
const CAMINO = [1, 2, 5, 11] as const;
const tras = (pasos: number): Estado => ({
  ...REPOSO,
  camino: CAMINO.slice(0, pasos),
  luces: [
    `ficha-${String(POR_PISOS[CAMINO[pasos - 1] ?? 1])}`,
    ...CAMINO.slice(1, pasos).map((casilla) => `arco-${String(casilla)}`),
  ],
});

export const REPOSO: Estado = { colocados: 4, camino: [], pedida: false, luces: [] };
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  colocar: [
    { ...REPOSO, colocados: 0, luces: ['ficha-16'] },
    ...PISOS.map((_, piso): Estado => ({ ...REPOSO, colocados: piso + 1, luces: lasDelPiso(piso) })),
  ],
  buscar: [
    ...CAMINO.map((_, lugar) => tras(lugar + 1)),
    { ...tras(CAMINO.length), pedida: true, luces: ['linea', 'pide'] },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/* ---- Las medidas ---- */

const PASO = 1.8;
const LARGO = CASILLAS * PASO;
const FICHA = { ancho: 1.6, alto: 0.4 } as const;
const CASILLA = { alto: 0.25, fondo: 1.8 } as const;
const TABLA = 0.35;
/** Lo que se levanta cada peldaño del array por pisos. El primer piso es el más alto. */
const PELDANO = 0.42;

/** El de atrás está en alto, para que quepa el árbol entre los dos. */
const DE_ATRAS = { fondo: 2.6, sube: 1.3 } as const;
const DE_DELANTE = { fondo: 3.7, casillas: 2.45, numeros: 0.85 } as const;
const DE_LA_LINEA = { fondo: 2.1, sube: 1.1 } as const;
const atras = atril([0, 8.6, -5.2]);
const delante = atril([0, 0.6, 4]);
const abajo = atril([0, 0, 8.2]);
const { giro } = delante;

const xDe = (sitio: number): number => (sitio - (CASILLAS - 1) / 2) * PASO;
const alturaDe = (casilla: number): number => TABLA + (casilla === 0 ? 0 : (3 - pisoDe(casilla)) * PELDANO);

/** En el array ordenado, en el de pisos y en el árbol que se forma entre los dos. */
const enOrden = (clave: number, encima = 0): V3 =>
  atras.punto(xDe(CLAVES.indexOf(clave) + 0.5), DE_ATRAS.sube, TABLA + CASILLA.alto + encima);
const enSuPiso = (casilla: number, encima = 0): V3 =>
  delante.punto(xDe(casilla), DE_DELANTE.casillas, alturaDe(casilla) + CASILLA.alto + encima);
/** Por detrás de la ficha, para que los arcos no pasen por encima de su número. */
const detrasDe = (casilla: number): V3 =>
  delante.punto(xDe(casilla), DE_DELANTE.casillas + 0.85, alturaDe(casilla) + CASILLA.alto + 0.1);
function enElArbol(casilla: number): V3 {
  const [x] = enOrden(POR_PISOS[casilla] ?? 2);
  const piso = pisoDe(casilla);
  return [x, 8.5 - 1.25 * piso, -2.6 + 0.5 * piso];
}

const luzDe = ({ luces }: Estado, id: string): number => (luces.includes(id) ? 1 : 0);
const piezaDe = (casilla: number): string =>
  casilla === 0 ? 'pisos' : `pisos/${PISOS[pisoDe(casilla)] ?? 'uno'}`;

/* ---- Lo que se ve ---- */

/**
 * El array ordenado. La clave del centro es la única que se mira en todas las búsquedas. Mientras una ficha sigue aquí, el
 * número se lee en ella.
 */
const elOrdenado = ({ colocados }: Estado): readonly Solido[] => [
  caja(
    'tabla-de-atras',
    'orden',
    atras.punto(0, DE_ATRAS.fondo / 2),
    [LARGO, TABLA, DE_ATRAS.fondo],
    'carton',
    {
      giro,
    },
  ),
  ...CLAVES.map((clave) =>
    caja(
      `en-orden-${String(clave)}`,
      clave === 16 ? 'orden/centro' : 'orden',
      atras.punto(xDe(CLAVES.indexOf(clave) + 0.5), DE_ATRAS.sube, TABLA),
      [PASO - 0.14, CASILLA.alto, CASILLA.fondo],
      clave === 16 ? 'oro' : 'papel',
      {
        giro,
        impresos: pisoDe(POR_PISOS.indexOf(clave)) < colocados ? [letra(String(clave), 1.3)] : [],
      },
    ),
  ),
  ...[-1, 1].map((lado): Solido => {
    const [x, y, z] = atras.punto((lado * LARGO) / 2 - lado * 1.2, DE_ATRAS.fondo / 2);
    return {
      ...{ id: lado < 0 ? 'pie-izquierdo' : 'pie-derecho', pieza: 'orden', forma: 'cilindro' },
      ...{ en: [x, 0, z - 0.4], mide: [0.45, y, 0.45], material: 'aluminio' },
    };
  }),
];

/** Los peldaños del array por pisos, con el número de cada casilla delante. */
const losPeldanos: readonly Solido[] = [
  caja(
    'tabla-de-delante',
    'pisos',
    delante.punto(0, DE_DELANTE.fondo / 2),
    [LARGO + 0.4, TABLA, DE_DELANTE.fondo],
    'carton',
    {
      giro,
      impresos: POR_PISOS.map((_, casilla) =>
        letra(String(casilla), 1.22, [xDe(casilla), DE_DELANTE.fondo / 2 - DE_DELANTE.numeros], {
          ...(casilla === 0 && { tinta: 'claro' }),
        }),
      ),
    },
  ),
  ...POR_PISOS.map((_, casilla) =>
    caja(
      `casilla-${String(casilla)}`,
      piezaDe(casilla),
      delante.punto(xDe(casilla), DE_DELANTE.casillas, TABLA),
      [PASO - 0.1, alturaDe(casilla) - TABLA + CASILLA.alto, CASILLA.fondo],
      casilla === 0 ? 'carton' : 'papel',
      { giro, tono: casilla === 0 ? -0.4 : -0.1 * pisoDe(casilla) },
    ),
  ),
];

/** Las quince fichas. Cada una es la misma en los dos arrays, y va de uno a otro. */
const lasFichas = (estado: Estado): readonly Solido[] =>
  POR_PISOS.flatMap((clave, casilla): readonly Solido[] => {
    if (clave === null) return [];
    const puesta = pisoDe(casilla) < estado.colocados;
    const en = puesta ? enSuPiso(casilla) : enOrden(clave);
    const [ax, ay, az] = enElArbol(casilla);
    const id = `ficha-${String(clave)}`;
    return [
      {
        ...{ id, pieza: piezaDe(casilla), forma: 'cilindro', en, giro, material: 'papel' },
        mide: [FICHA.ancho, FICHA.alto, FICHA.ancho],
        impresos: [letra(String(clave), 1.25)],
        luz: Math.max(luzDe(estado, id), estado.camino.includes(casilla) ? 0.45 : 0),
        aparte: [ax - en[0], ay - en[1], az - en[2]],
        turno: (3 - pisoDe(casilla)) / 4,
      },
    ];
  });

/** De cada casilla a las dos que le siguen, por encima. Es la cuenta, y no está escrita en ninguna parte. */
const losArcos = (estado: Estado): readonly Solido[] =>
  POR_PISOS.flatMap((clave, casilla): readonly Solido[] => {
    if (clave === null || casilla < 2) return [];
    const padre = Math.floor(casilla / 2);
    const id = `arco-${String(casilla)}`;
    const visto = estado.camino.includes(casilla);
    const desde = detrasDe(padre);
    const hasta = detrasDe(casilla);
    const puesto = pisoDe(casilla) < estado.colocados;
    return [
      {
        ...{ id, pieza: piezaDe(casilla), forma: 'hilo', material: 'cobre' },
        ...{ en: desde, hasta: puesto ? hasta : desde, radio: visto ? 0.13 : 0.06 },
        ...{ arco: puesto ? 0.6 + 0.14 * (casilla - padre) : 0, luz: visto ? 1 : 0 },
      } satisfies Solido,
    ];
  });

/** La línea que se pide cuatro pasos antes: las dieciséis casillas que habría cuatro pisos más abajo. */
const laLinea = (estado: Estado): readonly Solido[] => {
  const luz = luzDe(estado, 'linea');
  return [
    caja(
      'linea',
      'linea',
      abajo.punto(0, DE_LA_LINEA.fondo / 2),
      [LARGO + 0.4, TABLA, DE_LA_LINEA.fondo],
      'resina',
      {
        ...{ giro, luz },
      },
    ),
    ...Array.from({ length: CASILLAS }, (_, lugar) =>
      caja(
        `de-la-linea-${String(lugar)}`,
        'linea',
        abajo.punto(xDe(lugar), DE_LA_LINEA.sube, TABLA),
        [PASO - 0.14, 0.12, 1.5],
        'aluminio',
        { giro, impresos: [letra(String(CASILLAS + lugar), 1.22)] },
      ),
    ),
    ...flecha(
      'pide',
      'linea',
      // Entre el 0 y el 1, sin tapar ninguno.
      delante.punto(xDe(0.5), DE_DELANTE.casillas - 0.9, TABLA + 0.1),
      abajo.punto(xDe(0.5), DE_LA_LINEA.fondo - 0.25, TABLA),
      { tendida: estado.pedida, arco: 0.6, radio: 0.13 },
      { luz: luzDe(estado, 'pide') },
    ),
  ];
};

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...elOrdenado(estado),
  ...losPeldanos,
  ...lasFichas(estado),
  ...losArcos(estado),
  ...laLinea(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 34 });

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
