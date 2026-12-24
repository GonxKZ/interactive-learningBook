/**
 * El mismo mundo de seis entidades, guardado de dos maneras. A la izquierda, cuatro tablas, una por combinación de
 * componentes, y el array que dice dónde está cada entidad. A la derecha, un almacén por componente. Al darle velocidad
 * al barril, su fila vuela entera de una tabla a otra y el tonel tapa el hueco. En los almacenes solo se escribe un valor
 * al final de una columna.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const ARBOL = 0;
const BARRIL = 2;
const TONEL = 4;
const FLECHA = 5;

export interface Estado {
  /** El barril ya está en la tabla de los duendes. */
  readonly pasado: boolean;
  /** El tonel ha tapado el hueco. */
  readonly tapado: boolean;
  /** Las casillas de quien se ha movido dicen su sitio nuevo. */
  readonly corregido: boolean;
  /** La velocidad está en su almacén, y se ha apuntado en qué lugar. */
  readonly escrita: boolean;
  readonly apuntada: boolean;
  readonly recorre: boolean;
  readonly mira: 'barril' | 'hueco' | 'tonel' | 'sitio' | 'velocidad' | 'lugar' | null;
}

const ANTES: Estado = {
  pasado: false,
  tapado: false,
  corregido: false,
  escrita: false,
  apuntada: false,
  recorre: false,
  mira: null,
};
export const REPOSO: Estado = {
  pasado: true,
  tapado: true,
  corregido: true,
  escrita: true,
  apuntada: true,
  recorre: false,
  mira: null,
};
export const estadoDelPaso = pasosDe<Estado>({
  'la-patada': [
    ANTES,
    { ...ANTES, pasado: true, mira: 'barril' },
    { ...ANTES, pasado: true, mira: 'hueco' },
    { ...ANTES, pasado: true, tapado: true, mira: 'tonel' },
    { ...ANTES, pasado: true, tapado: true, corregido: true, mira: 'sitio' },
    { ...REPOSO, apuntada: false, mira: 'velocidad' },
    { ...REPOSO, mira: 'lugar' },
    { ...REPOSO, recorre: true },
  ],
}) satisfies EstadoDelPaso<Estado>;

type Componente = 'pos' | 'vel' | 'vida' | 'dib';
/** Cada componente es siempre del mismo material: así se le sigue de una tabla a otra. */
const DE: Readonly<Record<Componente, { readonly material: Material; readonly tono: number }>> = {
  pos: { material: 'cobre', tono: 0 },
  vel: { material: 'oro', tono: 0 },
  vida: { material: 'laca', tono: 0.2 },
  dib: { material: 'papel', tono: -0.1 },
};

const SUELO = 0.4;
const LADO = 2;
const PASO = LADO + 0.12;
const ALTO = 0.7;
const encima = { aparte: [0, 1.8, 0] } as const;

interface Tabla {
  readonly id: 'duendes' | 'barriles' | 'arboles' | 'flechas';
  readonly letra: string;
  readonly lleva: readonly Componente[];
  readonly filas: number;
  /** La esquina del fondo a la izquierda. */
  readonly en: readonly [x: number, z: number];
}
const TABLAS: Readonly<Record<Tabla['id'], Tabla>> = {
  duendes: { id: 'duendes', letra: 'A', lleva: ['pos', 'vel', 'vida', 'dib'], filas: 3, en: [-24, -9.5] },
  barriles: { id: 'barriles', letra: 'B', lleva: ['pos', 'vida', 'dib'], filas: 2, en: [-11.2, -9.5] },
  flechas: { id: 'flechas', letra: 'C', lleva: ['pos', 'vel', 'dib'], filas: 1, en: [-24, 0.6] },
  arboles: { id: 'arboles', letra: 'D', lleva: ['pos', 'dib'], filas: 1, en: [-11.2, 0.6] },
};

/** El centro de una celda. La columna 0 dice de quién es la fila. */
const celda = ({ en: [x, z] }: Tabla, fila: number, columna: number): V3 => [
  x + (columna + 0.5) * PASO,
  SUELO + 0.15,
  z + 1.7 + (fila + 0.5) * PASO,
];

/** La fila de una entidad: su número y un dado por componente. El `id` es de la entidad, y por eso vuela entera. */
function fila(
  quien: number,
  tabla: Tabla,
  cual: number,
  pieza: string,
  luces: { readonly todas?: number; readonly velocidad?: number } = {},
): readonly Solido[] {
  const { todas = 0, velocidad = todas } = luces;
  return [
    caja(`fila-${String(quien)}/quien`, pieza, celda(tabla, cual, 0), [LADO, ALTO, LADO], 'carton', {
      ...encima,
      luz: todas,
      impresos: [letra(String(quien), 1.4)],
    }),
    ...tabla.lleva.map((componente, i) =>
      caja(
        `fila-${String(quien)}/${componente}`,
        pieza,
        celda(tabla, cual, i + 1),
        [LADO, ALTO, LADO],
        DE[componente].material,
        {
          ...encima,
          tono: DE[componente].tono,
          luz: componente === 'vel' ? velocidad : todas,
          impresos: [letra(componente, 0.76)],
        },
      ),
    ),
  ];
}

function tablas({ pasado, tapado, mira }: Estado): readonly Solido[] {
  const { duendes, barriles, arboles, flechas } = TABLAS;
  const bandejas = Object.values(TABLAS).flatMap((tabla) => {
    const { id, letra: nombre, lleva, filas, en } = tabla;
    const ancho = (lleva.length + 1) * PASO;
    const fondo = 1.7 + filas * PASO;
    return [
      caja(
        `tabla-${id}`,
        `tablas/${id}`,
        [en[0] + ancho / 2, 0, en[1] + fondo / 2 - 0.1],
        [ancho + 0.7, SUELO, fondo + 0.6],
        'carton',
        { luz: 0 },
      ),
      tarjeta(`tabla-${id}/letra`, `tablas/${id}`, [en[0] + PASO / 2, SUELO, en[1] + 0.75], {
        renglones: [nombre],
        cuerpo: 1.4,
        ancho: LADO,
        fondo: 1.5,
        grosor: 0.15,
        letra: 'interfaz',
      }),
    ];
  });
  /** El sitio de una fila, marcado en la tabla: se ve cuando no hay nadie encima. */
  const marca = (id: string, pieza: string, tabla: Tabla, cual: number, luz: number): Solido => {
    const [x, , z] = celda(tabla, cual, tabla.lleva.length / 2);
    return caja(id, pieza, [x, SUELO, z], [(tabla.lleva.length + 1) * PASO, 0.15, PASO], 'ceramica', { luz });
  };
  const [delTonel, delBarril] = [tapado ? 0 : 1, pasado ? 1 : 0];
  return [
    bandeja('bandeja-de-las-tablas', 'tablas', bandejas, { margen: 0.6, grosor: 0.3, material: 'papel' }),
    ...bandejas,
    marca('sitio-nuevo', 'tablas/duendes/nueva', duendes, 2, mira === 'barril' ? 0.4 : 0),
    marca('hueco', 'tablas/barriles/hueco', barriles, 0, mira === 'hueco' ? 1 : 0),
    ...fila(1, duendes, 0, 'tablas/duendes'),
    ...fila(3, duendes, 1, 'tablas/duendes'),
    ...fila(ARBOL, arboles, 0, 'tablas/arboles'),
    ...fila(FLECHA, flechas, 0, 'tablas/flechas'),
    ...fila(TONEL, barriles, delTonel, 'tablas/barriles/tonel', { todas: mira === 'tonel' ? 1 : 0 }),
    ...(delBarril === 1
      ? fila(BARRIL, duendes, 2, 'tablas/duendes/nueva', {
          todas: mira === 'barril' ? 0.45 : 0,
          velocidad: 1,
        })
      : fila(BARRIL, barriles, 0, 'tablas/barriles')),
  ];
}

const SITIO_X = -11.2;
const SITIO_Z = 8.6;
const enSitio = (quien: number): V3 => [SITIO_X + (quien - 2.5) * 3.1, SUELO, SITIO_Z];

/** Una casilla por entidad, con la letra de su tabla y su fila. */
function sitio({ corregido, mira }: Estado): readonly Solido[] {
  const dice = ['D 0', 'A 0', corregido ? 'A 2' : 'B 0', 'A 1', corregido ? 'B 0' : 'B 1', 'C 0'];
  const casillas = dice.map((texto, quien) =>
    tarjeta(
      `sitio-${String(quien)}`,
      'sitio',
      enSitio(quien),
      { renglones: [texto], cuerpo: 1.15, ancho: 2.95, fondo: 2.1, grosor: 0.6 },
      { ...encima, luz: mira === 'sitio' && (quien === BARRIL || quien === TONEL) ? 1 : 0 },
    ),
  );
  const pies = dice.map((_, quien) => {
    const [x, y, z] = enSitio(quien);
    return tarjeta(`sitio-${String(quien)}/pie`, 'sitio', [x, y, z + 1.85], {
      renglones: [String(quien)],
      cuerpo: 1,
      ancho: 1.6,
      fondo: 1.2,
      grosor: 0.08,
    });
  });
  const hilo = (quien: number, a: V3): readonly Solido[] => {
    const [x, y, z] = enSitio(quien);
    return flecha(
      `lleva-${String(quien)}`,
      'sitio',
      [x, y + 0.6, z - 0.9],
      [a[0], a[1] + ALTO, a[2]],
      { tendida: mira === 'sitio', arco: 2.4 },
      encima,
    );
  };
  return [
    bandeja('bandeja-del-sitio', 'sitio', [...casillas, ...pies], { margen: 0.5, grosor: SUELO }),
    ...casillas,
    ...pies,
    ...hilo(BARRIL, celda(TABLAS.duendes, 2, 0)),
    ...hilo(TONEL, celda(TABLAS.barriles, 0, 0)),
  ];
}

const ALMACEN_X = 14.2;
const VELOCIDADES = [1, 3, FLECHA, BARRIL] as const;
const enVelocidad = (lugar: number): V3 => [ALMACEN_X + (lugar - 2.5) * PASO, SUELO, -6.1];
const enLugar = (quien: number): V3 => [ALMACEN_X + (quien - 2.5) * PASO, SUELO, -1.6];
const enPosicion = (quien: number): V3 => [ALMACEN_X + (quien - 2.5) * PASO, SUELO, 3.6];

function rotulo(id: string, pieza: string, texto: string, z: number): Solido {
  return tarjeta(id, pieza, [ALMACEN_X - 3 * PASO - 2.6, SUELO, z], {
    renglones: [texto],
    cuerpo: 1.1,
    ancho: 4.4,
    fondo: 1.9,
    grosor: 0.12,
    letra: 'interfaz',
  });
}

function almacenes({ escrita, apuntada, recorre, mira }: Estado): readonly Solido[] {
  const dado = (
    id: string,
    pieza: string,
    en: V3,
    componente: Componente,
    quien: number,
    mas: Mas = {},
  ): Solido =>
    caja(id, pieza, en, [LADO, ALTO, LADO], DE[componente].material, {
      ...encima,
      tono: DE[componente].tono,
      impresos: [letra(String(quien), 1.4)],
      ...mas,
    });
  const velocidades = VELOCIDADES.map((quien, lugar) => {
    const nueva = quien === BARRIL;
    const [x, y, z] = enVelocidad(lugar);
    // Antes de escribirla, la velocidad del barril no está en ninguna parte: espera hundida en la bandeja.
    return dado(
      `velocidad-${String(quien)}`,
      nueva ? 'almacenes/velocidad/nueva' : 'almacenes/velocidad',
      nueva && !escrita ? [x, y - ALTO - 0.05, z] : [x, y, z],
      'vel',
      quien,
      { luz: nueva && mira === 'velocidad' ? 1 : recorre ? 0.5 : 0 },
    );
  });
  const lugares = [null, 0, apuntada ? 3 : null, 1, null, 2].map((lugar, quien) =>
    tarjeta(
      `lugar-${String(quien)}`,
      'almacenes/lugar',
      enLugar(quien),
      {
        renglones: [lugar === null ? '–' : String(lugar)],
        cuerpo: 1.3,
        ancho: LADO,
        fondo: LADO,
        grosor: lugar === null ? 0.2 : 0.5,
        material: lugar === null ? 'carton' : 'papel',
      },
      { ...encima, luz: mira === 'lugar' && quien === BARRIL ? 1 : 0 },
    ),
  );
  const posiciones = Array.from({ length: 6 }, (_, quien) =>
    dado(`posicion-${String(quien)}`, 'almacenes/posicion', enPosicion(quien), 'pos', quien, {
      luz: recorre && VELOCIDADES.some((una) => una === quien) ? 0.6 : 0,
    }),
  );
  // La vida y el dibujo tienen los suyos, y con la patada no cambian.
  const otros = (['vida', 'dib'] as const).flatMap((componente, i) =>
    (componente === 'vida' ? [1, BARRIL, 3, TONEL] : [ARBOL, 1, BARRIL, 3, TONEL, FLECHA]).map(
      (quien, lugar) =>
        dado(
          `${componente}-${String(quien)}`,
          'almacenes',
          [ALMACEN_X + (lugar - 2.5) * PASO, SUELO, 6.6 + i * 2.6],
          componente,
          quien,
        ),
    ),
  );
  const rotulos = [
    rotulo('rotulo-velocidad', 'almacenes/velocidad', 'vel', -6.1),
    rotulo('rotulo-lugar', 'almacenes/lugar', 'lugar', -1.6),
    rotulo('rotulo-posicion', 'almacenes/posicion', 'pos', 3.6),
    rotulo('rotulo-vida', 'almacenes', 'vida', 6.6),
    rotulo('rotulo-dibujo', 'almacenes', 'dib', 9.2),
  ];
  const enSuSitio = (solido: Solido): boolean => solido.en[1] >= SUELO;
  const encimaDeLaBandeja = [
    ...velocidades.filter(enSuSitio),
    ...lugares,
    ...posiciones,
    ...otros,
    ...rotulos,
  ];
  const apunta = flecha(
    'apunta-al-barril',
    'almacenes/lugar',
    [enLugar(BARRIL)[0], SUELO + 0.5, enLugar(BARRIL)[2] - 0.9],
    [enVelocidad(3)[0], SUELO + ALTO, enVelocidad(3)[2] + 0.7],
    { tendida: apuntada && !recorre, arco: 0.8 },
    encima,
  );
  const saltos = VELOCIDADES.flatMap((quien, lugar) =>
    flecha(
      `salta-${String(quien)}`,
      'almacenes/velocidad',
      [enVelocidad(lugar)[0], SUELO + ALTO, enVelocidad(lugar)[2] + 0.8],
      [enPosicion(quien)[0], SUELO + ALTO, enPosicion(quien)[2] - 0.6],
      { tendida: recorre, arco: 3 },
      encima,
    ),
  );
  return [
    bandeja('bandeja-de-los-almacenes', 'almacenes', encimaDeLaBandeja, { margen: 0.6, grosor: SUELO }),
    ...velocidades,
    ...lugares,
    ...posiciones,
    ...otros,
    ...rotulos,
    ...apunta,
    ...saltos,
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...tablas(estado),
  ...sitio(estado),
  ...almacenes(estado),
];
const { pose } = conCamara(solidosDe(REPOSO), { grados: -10, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
