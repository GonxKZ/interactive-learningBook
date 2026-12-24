/**
 * La plantilla es un troquel, y lo que estampa son funciones. Cada llamada lo lleva a su archivo objeto y deja allí una
 * función entera, sin mirar si en el otro ya había una igual. En medio está el enlazador, por el que tienen que pasar
 * las cuatro, y delante el programa, al que llegan tres.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';

/** Las cuatro funciones que se escriben, en el orden en que se escriben. */
const FUNCIONES = [
  { pieza: 'uno/int', tipo: 'int', x: -5.4 },
  { pieza: 'uno/double', tipo: 'double', x: 2.1 },
  { pieza: 'dos/int', tipo: 'int', x: 10.9 },
  { pieza: 'dos/long', tipo: 'long', x: 18.4 },
] as const;
type Funcion = (typeof FUNCIONES)[number]['pieza'];
/** La que sobra: cuando le toca, ya ha pasado otra que se llama igual. */
const REPETIDA = 2;
/** Dónde queda cada una en el programa, juntas. */
const EN_EL_PROGRAMA = [-5.4, 2.1, null, 9.6] as const;

export interface Estado {
  readonly mira: 'plantilla' | 'enlazador' | 'programa' | Funcion | null;
  /** Cuántas se han estampado ya. */
  readonly escritas: 0 | 1 | 2 | 3 | 4;
  /** El troquel está encima de la última que ha estampado. Si no, descansa delante de la plantilla. */
  readonly estampa: boolean;
  /** Hasta dónde han llegado: siguen en los objetos, están en el enlazador o en el programa. */
  readonly llegan: 'objetos' | 'enlazador' | 'programa';
}

const ESCRITAS = { escritas: 4, estampa: false } as const;
export const REPOSO: Estado = { ...ESCRITAS, mira: null, llegan: 'programa' };
export const estadoDelPaso = pasosDe<Estado>({
  'de-las-llamadas-al-programa': [
    { mira: 'plantilla', escritas: 0, estampa: false, llegan: 'objetos' },
    { mira: 'uno/int', escritas: 1, estampa: true, llegan: 'objetos' },
    { mira: 'uno/double', escritas: 2, estampa: true, llegan: 'objetos' },
    { mira: 'dos/int', escritas: 3, estampa: true, llegan: 'objetos' },
    { mira: 'dos/long', escritas: 4, estampa: true, llegan: 'objetos' },
    { ...ESCRITAS, mira: 'enlazador', llegan: 'enlazador' },
    { ...ESCRITAS, mira: 'programa', llegan: 'programa' },
  ],
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
/** Lo que queda en la bandeja donde todavía no hay nada. */
const HUELLA = 0.06;
const LETRA = 1.42;
const FUNCION = { ancho: 7.2, alto: 1.3, fondo: 3.6 } as const;
/** A la izquierda, lo que hace cada fila. */
const NOMBRES = { x: -16.4, ancho: 11.2 } as const;
const Z = { objetos: -6.8, enlazador: 1.2, programa: 7.4 } as const;

const nombreDe = (tipo: string) => [
  letra('maximo', LETRA, [0, -0.62 * LETRA]),
  letra(`<${tipo}>`, LETRA, [0, 0.62 * LETRA]),
];

const rotulo = (id: string, pieza: string, z: number, luz: number): Solido =>
  tarjeta(
    `rotulo-${id}`,
    pieza,
    [NOMBRES.x, SUELO, z],
    {
      renglones: [id],
      cuerpo: 1.5,
      ancho: NOMBRES.ancho,
      fondo: FUNCION.fondo,
      grosor: 0.3,
      letra: 'interfaz',
    },
    { luz },
  );

function plantilla({ mira, escritas, estampa }: Estado): readonly Solido[] {
  const ultima = estampa ? FUNCIONES[escritas - 1] : undefined;
  return [
    tarjeta(
      'plantilla',
      'plantilla',
      [NOMBRES.x, SUELO, Z.objetos],
      { renglones: ['T maximo', '(T a, T b)'], cuerpo: 1.5, ancho: NOMBRES.ancho, fondo: 4.6, grosor: 1.2 },
      { luz: mira === 'plantilla' ? 0.8 : 0 },
    ),
    // En alto y por detrás, para que se vea lo que acaba de dejar.
    tarjeta(
      'troquel',
      'plantilla',
      ultima === undefined ? [NOMBRES.x, SUELO, Z.objetos + 4] : [ultima.x, 4.6, Z.objetos - 0.6],
      {
        renglones: [`T = ${ultima?.tipo ?? '¿?'}`],
        cuerpo: 1.3,
        ancho: FUNCION.ancho + 1.4,
        fondo: 2.4,
        grosor: 1,
        material: 'cobre',
      },
      { luz: ultima === undefined ? 0 : 0.5, aparte: [0, 0.8, 0], turno: 0.1 },
    ),
  ];
}

function objetos({ mira, escritas }: Estado): readonly Solido[] {
  return FUNCIONES.map(({ pieza, tipo, x }, i) => {
    const escrita = i < escritas;
    return caja(
      pieza,
      pieza,
      [x, SUELO, Z.objetos],
      [FUNCION.ancho, escrita ? FUNCION.alto : HUELLA, FUNCION.fondo],
      escrita ? 'papel' : 'carton',
      {
        impresos: escrita ? nombreDe(tipo) : [],
        luz: mira === pieza ? 1 : 0,
        aparte: [0, 2, 0],
        turno: 0.3,
      },
    );
  });
}

/** Las mismas cuatro, camino del programa. Mientras no salen están debajo de la suya, aplastadas, y no se ven. */
function enCamino({ mira, llegan }: Estado): readonly Solido[] {
  return FUNCIONES.map(({ pieza, tipo, x }, i) => {
    const sobra = i === REPETIDA;
    const salido = llegan !== 'objetos';
    const enPrograma = llegan === 'programa' && !sobra;
    const luz = (mira === 'enlazador' && salido) || (mira === 'programa' && enPrograma) ? 1 : 0;
    const alto = FUNCION.alto - 0.3;
    return caja(
      `copia-de-${pieza}`,
      sobra ? 'enlazador' : 'programa',
      !salido
        ? [x, SUELO, Z.objetos]
        : enPrograma
          ? [EN_EL_PROGRAMA[i] ?? x, SUELO, Z.programa]
          : [x - (sobra ? 0.4 : 0), SUELO, Z.enlazador + (sobra ? 0.5 : 0)],
      salido ? [FUNCION.ancho, alto, FUNCION.fondo] : [FUNCION.ancho - 0.6, HUELLA / 2, FUNCION.fondo - 0.6],
      sobra ? 'carton' : 'cobre',
      {
        impresos: salido ? nombreDe(tipo) : [],
        // La que se tira queda torcida y más oscura, fuera de la fila.
        ...(sobra && salido && { giro: [0, 12, 0] as const, tono: -0.35 }),
        luz: sobra ? luz * 0.5 : luz,
        aparte: [0, 1.6, 0],
        turno: 0.7,
      },
    );
  });
}

/** De cada función a su sitio en el programa. La repetida no pasa del enlazador. */
const caminos = ({ mira, llegan }: Estado): readonly Solido[] =>
  FUNCIONES.flatMap(({ pieza, x }, i) => {
    const final = EN_EL_PROGRAMA[i] ?? null;
    const hasta = llegan === 'programa' && final !== null;
    return flecha(
      `camino-de-${pieza}`,
      'enlazador',
      [x + 2.4, SUELO + FUNCION.alto, Z.objetos + 1.5],
      hasta
        ? [final + 2.4, SUELO + FUNCION.alto - 0.3, Z.programa - 1.4]
        : [x + 2.4, SUELO + 1, Z.enlazador - 1.4],
      { radio: 0.13, arco: 1.1, tendida: llegan !== 'objetos' },
      { luz: llegan === 'objetos' ? 0 : mira === 'enlazador' ? 1 : 0.3, aparte: [0, 1.6, 0], turno: 0.7 },
    );
  });

const partes = (estado: Estado) => ({
  plantilla: plantilla(estado),
  objetos: objetos(estado),
  camino: enCamino(estado),
});

const enReposo = partes(REPOSO);
const NOMBRE_DE_OBJETO = { fondo: 2, z: Z.objetos + 3 } as const;
/** El nombre de cada objeto va entre los caminos de sus dos funciones. */
const objeto = (cual: 'uno' | 'dos', suyas: readonly Solido[]): readonly Solido[] => {
  const nombre = tarjeta(
    `nombre-de-${cual}`,
    cual,
    [((suyas[0]?.en[0] ?? 0) + (suyas[1]?.en[0] ?? 0)) / 2 + 2.4, SUELO, NOMBRE_DE_OBJETO.z],
    {
      renglones: [`${cual}.o`],
      cuerpo: 1.3,
      ancho: 5.4,
      fondo: NOMBRE_DE_OBJETO.fondo,
      grosor: 0.2,
      material: 'carton',
    },
    // Sube con sus funciones, que si no los caminos le pasan por encima.
    { aparte: [0, 2, 0], turno: 0.3 },
  );
  return [
    bandeja(`suelo-de-${cual}`, cual, [...suyas, nombre], {
      margen: 0.4,
      grosor: SUELO,
      material: 'aluminio',
    }),
    nombre,
  ];
};
const FIJOS = [
  bandeja('suelo-de-la-plantilla', 'plantilla', enReposo.plantilla, { margen: 0.4, grosor: SUELO }),
  ...objeto('uno', enReposo.objetos.slice(0, 2)),
  ...objeto('dos', enReposo.objetos.slice(2, 4)),
];

/** Las dos filas de delante van de lado a lado, con su nombre a la izquierda. */
const DERECHA = 22.4;
const fila = (cual: 'enlazador' | 'programa', hasta: number, material: 'resina' | 'carton'): Solido => {
  const izquierda = NOMBRES.x - NOMBRES.ancho / 2 - 0.4;
  return caja(
    `fila-del-${cual}`,
    cual,
    [(izquierda + hasta) / 2, 0, Z[cual]],
    [hasta - izquierda, SUELO, FUNCION.fondo + 0.9],
    material,
  );
};

const todo = (estado: Estado): readonly Solido[] => [
  ...FIJOS,
  fila('enlazador', DERECHA, 'resina'),
  fila('programa', 13.6, 'carton'),
  rotulo('enlazador', 'enlazador', Z.enlazador, estado.mira === 'enlazador' ? 1 : 0),
  rotulo('programa', 'programa', Z.programa, estado.mira === 'programa' ? 1 : 0),
  ...Object.values(partes(estado)).flat(),
  ...caminos(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(todo(REPOSO), { grados: -7, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todo(estado) });
