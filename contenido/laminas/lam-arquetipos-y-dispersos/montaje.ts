/**
 * El mismo mundo de seis cosas, guardado de dos maneras. A la izquierda, una tabla por combinación de componentes, y al
 * lado el array que dice dónde está cada una. A la derecha, un almacén por componente. Al darle velocidad al barril, su
 * fila vuela entera a la tabla de los duendes y el tonel tapa el hueco. En los almacenes solo cae un dado al final.
 *
 * Lo alto que es un dado es lo que ocupa: 4 bytes la vida, 8 la posición y la velocidad, y 16 el dibujo.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { ARBOL, BARRIL, FLECHA, TONEL, figura } from './figuras.ts';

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
  readonly mira: 'barril' | 'hueco' | 'tonel' | 'sitio' | 'velocidad' | 'lugar' | 'recorrer' | null;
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
    { ...REPOSO, recorre: true, mira: 'recorrer' },
  ],
}) satisfies EstadoDelPaso<Estado>;

type Componente = 'pos' | 'vel' | 'vida' | 'dib';
/**
 * Cada componente es siempre del mismo material: así se le sigue de una tabla a otra. Ninguno es metal, porque un metal
 * cambia de color con lo que tiene alrededor.
 */
const DE: Readonly<Record<Componente, { material: Material; tono: number; bytes: number }>> = {
  pos: { material: 'carton', tono: -0.72, bytes: 8 },
  vel: { material: 'oxido', tono: -0.85, bytes: 8 },
  vida: { material: 'laca', tono: 0.9, bytes: 4 },
  dib: { material: 'papel', tono: -0.05, bytes: 16 },
};
const altoDe = (componente: Componente): number => DE[componente].bytes * 0.056;

const LADO = 2;
const PASO = LADO + 0.12;
const FONDO = 1.8;
const PASO_Z = FONDO + 0.12;
const SUELO = 0.35;
const encima = { aparte: [0, 0.9, 0] } as const;

const dado = (
  id: string,
  pieza: string,
  en: V3,
  componente: Componente,
  escrito: string,
  mas: Mas = {},
): Solido =>
  caja(id, pieza, en, [LADO, altoDe(componente), FONDO], DE[componente].material, {
    ...encima,
    tono: DE[componente].tono,
    impresos: [letra(escrito, escrito.length > 1 ? 0.74 : 1.2)],
    ...mas,
  });

interface Tabla {
  readonly id: 'duendes' | 'barriles' | 'arboles' | 'flechas';
  readonly letra: string;
  readonly lleva: readonly Componente[];
  readonly filas: number;
  /** El borde del fondo. */
  readonly z: number;
}
const TABLAS: Readonly<Record<Tabla['id'], Tabla>> = {
  duendes: { id: 'duendes', letra: 'A', lleva: ['pos', 'vel', 'vida', 'dib'], filas: 3, z: 0 },
  barriles: { id: 'barriles', letra: 'B', lleva: ['pos', 'vida', 'dib'], filas: 2, z: 6.7 },
  flechas: { id: 'flechas', letra: 'C', lleva: ['pos', 'vel', 'dib'], filas: 1, z: 11.5 },
  arboles: { id: 'arboles', letra: 'D', lleva: ['pos', 'dib'], filas: 1, z: 14.4 },
};
/** La peana de una entidad: su número a la izquierda y su figura a la derecha. */
const PEANA = 3.2;
const enPeana = ({ z }: Tabla, fila: number): V3 => [PEANA / 2, SUELO, z + (fila + 0.5) * PASO_Z];
const celda = ({ z }: Tabla, fila: number, columna: number): V3 => [
  PEANA + 0.12 + (columna + 0.5) * PASO,
  SUELO,
  z + (fila + 0.5) * PASO_Z,
];
const anchoDe = ({ lleva }: Tabla): number => PEANA + 0.12 + lleva.length * PASO;

/** La fila de una entidad. El `id` es de ella y no del sitio, y por eso vuela entera. */
function fila(
  quien: number,
  tabla: Tabla,
  cual: number,
  pieza: string,
  luces: Partial<Record<Componente, number>> = {},
): readonly Solido[] {
  const id = `fila-${String(quien)}`;
  const [x, y, z] = enPeana(tabla, cual);
  return [
    caja(`${id}/quien`, pieza, [x, y, z], [PEANA, 0.3, FONDO], 'ceramica', {
      ...encima,
      tono: 0.25,
      impresos: [letra(String(quien), 1.2, [-1.08, 0])],
    }),
    ...figura(`${id}/figura`, pieza, quien, [x + 0.62, y + 0.3, z], encima),
    ...tabla.lleva.map((componente, i) =>
      dado(`${id}/${componente}`, pieza, celda(tabla, cual, i), componente, componente, {
        luz: luces[componente] ?? 0,
      }),
    ),
  ];
}

function tablas({ pasado, tapado, mira }: Estado): readonly Solido[] {
  const { duendes, barriles, arboles, flechas } = TABLAS;
  const bandejas = Object.values(TABLAS).flatMap((tabla) => {
    const { id, letra: nombre, filas, z } = tabla;
    const [ancho, fondo] = [anchoDe(tabla), filas * PASO_Z];
    return [
      caja(
        `tabla-${id}`,
        `tablas/${id}`,
        [ancho / 2, 0, z + fondo / 2],
        [ancho + 0.6, SUELO, fondo + 0.5],
        'carton',
        { tono: -0.15 },
      ),
      tarjeta(`tabla-${id}/letra`, `tablas/${id}`, [-1.55, 0, z + fondo / 2], {
        renglones: [nombre],
        cuerpo: 1.7,
        ancho: 2,
        fondo: Math.min(fondo, 2.6),
        grosor: SUELO,
        letra: 'interfaz',
      }),
    ];
  });
  /** El sitio de una fila, marcado en la tabla: se ve cuando no hay nadie encima. */
  const marca = (id: string, pieza: string, tabla: Tabla, cual: number, luz: number): Solido => {
    const ancho = anchoDe(tabla);
    return caja(
      id,
      pieza,
      [ancho / 2, SUELO, enPeana(tabla, cual)[2]],
      [ancho, 0.04, FONDO],
      luz > 0 ? 'dato' : 'plastico',
      { luz },
    );
  };
  return [
    ...bandejas,
    marca('sitio-nuevo', 'tablas/duendes/nueva', duendes, 2, 0),
    marca('hueco', 'tablas/barriles/hueco', barriles, 0, mira === 'hueco' ? 0.12 : 0),
    marca('detras', 'tablas/barriles', barriles, 1, 0),
    ...fila(1, duendes, 0, 'tablas/duendes'),
    ...fila(3, duendes, 1, 'tablas/duendes'),
    ...fila(ARBOL, arboles, 0, 'tablas/arboles'),
    ...fila(FLECHA, flechas, 0, 'tablas/flechas'),
    ...fila(TONEL, barriles, tapado ? 0 : 1, 'tablas/barriles/tonel'),
    ...(pasado
      ? fila(BARRIL, duendes, 2, 'tablas/duendes/nueva', {
          vel: mira === null || mira === 'barril' ? 0.9 : 0,
        })
      : fila(BARRIL, barriles, 0, 'tablas/barriles')),
  ];
}

const SITIO_X = 15.4;
const SITIO_Z = 1.6;
const PASO_SITIO = 2.45;
const enSitio = (quien: number): V3 => [SITIO_X, SUELO, SITIO_Z + quien * PASO_SITIO];

/** Una casilla por entidad, con la letra de su tabla y su fila. */
function sitio({ corregido, mira }: Estado): readonly Solido[] {
  const dice = ['D 0', 'A 0', corregido ? 'A 2' : 'B 0', 'A 1', corregido ? 'B 0' : 'B 1', 'C 0'];
  const casillas = dice.map((texto, quien) =>
    tarjeta(
      `sitio-${String(quien)}`,
      'sitio',
      enSitio(quien),
      { renglones: [texto], cuerpo: 1.15, ancho: 2.9, fondo: 2.2, grosor: 0.4 },
      { ...encima, luz: mira === 'sitio' && (quien === BARRIL || quien === TONEL) ? 0.6 : 0 },
    ),
  );
  const indices = dice.map((_, quien) => {
    const [x, y, z] = enSitio(quien);
    return tarjeta(`sitio-${String(quien)}/indice`, 'sitio', [x + 2.45, y, z], {
      renglones: [String(quien)],
      cuerpo: 1.1,
      ancho: 1.4,
      fondo: 1.7,
      grosor: 0.05,
      material: 'ceramica',
    });
  });
  const hilo = (quien: number, tabla: Tabla, cual: number): readonly Solido[] => {
    const [x, y, z] = enSitio(quien);
    const [, , hastaZ] = enPeana(tabla, cual);
    return flecha(
      `lleva-${String(quien)}`,
      'sitio',
      [x - 1.3, y + 0.4, z],
      [anchoDe(tabla) + 0.1, SUELO + 0.5, hastaZ],
      { tendida: mira === 'sitio', arco: 1, radio: 0.11 },
      { ...encima, luz: mira === 'sitio' ? 0.3 : 0 },
    );
  };
  const encimaDeLaBandeja = [...casillas, ...indices];
  return [
    bandeja(
      'bandeja-del-sitio',
      'sitio',
      encimaDeLaBandeja,
      { margen: 0.35, grosor: SUELO },
      { tono: -0.15 },
    ),
    ...encimaDeLaBandeja,
    ...hilo(BARRIL, TABLAS.duendes, 2),
    ...hilo(TONEL, TABLAS.barriles, 0),
  ];
}

const ALMACEN_X = 24.4;
const VELOCIDADES = [1, 3, FLECHA, BARRIL] as const;
const columna = (lugar: number): number => ALMACEN_X + (lugar + 0.5) * PASO;
const Z = { figuras: 0.6, lugar: 2.7, vel: 6.1, pos: 9.4, vida: 12.7, dib: 15.4 } as const;
const enFilaDe = (fila: keyof typeof Z, lugar: number): V3 => [columna(lugar), SUELO, Z[fila]];

function rotulo(id: string, pieza: string, texto: string, z: number): Solido {
  return tarjeta(id, pieza, [ALMACEN_X - 2.35, SUELO, z], {
    renglones: [texto],
    cuerpo: 1.15,
    ancho: 4.3,
    fondo: FONDO,
    grosor: 0.05,
    material: 'ceramica',
    letra: 'codigo',
  });
}

function almacenes({ escrita, apuntada, recorre, mira }: Estado): readonly Solido[] {
  const velocidades = VELOCIDADES.filter((quien) => escrita || quien !== BARRIL).map((quien) =>
    dado(
      `velocidad-${String(quien)}`,
      quien === BARRIL ? 'almacenes/velocidad/nueva' : 'almacenes/velocidad',
      enFilaDe('vel', VELOCIDADES.indexOf(quien)),
      'vel',
      String(quien),
      { luz: recorre ? 0.35 : quien === BARRIL && (mira === null || mira === 'velocidad') ? 0.9 : 0 },
    ),
  );
  const [xNueva, , zNueva] = enFilaDe('vel', 3);
  const alFinal = caja(
    'velocidad-al-final',
    'almacenes/velocidad/nueva',
    [xNueva, SUELO, zNueva],
    [LADO, 0.04, FONDO],
    'plastico',
  );
  const casillas = [null, 0, apuntada ? 3 : null, 1, null, 2].map((lugar, quien) =>
    tarjeta(
      `lugar-${String(quien)}`,
      'almacenes/lugar',
      enFilaDe('lugar', quien),
      {
        renglones: [lugar === null ? '–' : String(lugar)],
        cuerpo: 1.2,
        ancho: LADO,
        fondo: FONDO,
        grosor: lugar === null ? 0.15 : 0.4,
        material: lugar === null ? 'carton' : 'papel',
      },
      { ...encima, luz: mira === 'lugar' && quien === BARRIL ? 0.7 : 0 },
    ),
  );
  const mundo = Array.from({ length: 6 }, (_, quien) => {
    const [x, y, z] = enFilaDe('figuras', quien);
    return figura(`mundo-${String(quien)}`, 'almacenes/lugar', quien, [x, y, z], encima);
  }).flat();
  const posiciones = Array.from({ length: 6 }, (_, quien) =>
    dado(`posicion-${String(quien)}`, 'almacenes/posicion', enFilaDe('pos', quien), 'pos', String(quien), {
      luz: recorre && VELOCIDADES.some((una) => una === quien) ? 0.3 : 0,
    }),
  );
  // La vida y el dibujo tienen los suyos, y con la patada no cambian.
  const vidas = [1, BARRIL, 3, TONEL].map((quien, lugar) =>
    dado(`vida-${String(quien)}`, 'almacenes', enFilaDe('vida', lugar), 'vida', String(quien)),
  );
  const dibujos = Array.from({ length: 6 }, (_, quien) =>
    dado(`dibujo-${String(quien)}`, 'almacenes', enFilaDe('dib', quien), 'dib', String(quien)),
  );
  const encimaDeLaBandeja = [
    ...velocidades,
    alFinal,
    ...casillas,
    ...posiciones,
    ...vidas,
    ...dibujos,
    rotulo('rotulo-lugar', 'almacenes/lugar', 'lugar', Z.lugar),
    rotulo('rotulo-velocidad', 'almacenes/velocidad', 'vel', Z.vel),
    rotulo('rotulo-posicion', 'almacenes/posicion', 'pos', Z.pos),
    rotulo('rotulo-vida', 'almacenes', 'vida', Z.vida),
    rotulo('rotulo-dibujo', 'almacenes', 'dib', Z.dib),
  ];
  const [xBarril, , zLugar] = enFilaDe('lugar', BARRIL);
  const apunta = flecha(
    'apunta-al-barril',
    'almacenes/lugar',
    [xBarril, SUELO + 0.4, zLugar + 0.8],
    [xNueva, SUELO + altoDe('vel') + 0.1, zNueva - 0.6],
    { tendida: mira === 'lugar', arco: 0.8, radio: 0.11 },
    { ...encima, luz: mira === 'lugar' ? 0.3 : 0 },
  );
  const saltos = VELOCIDADES.flatMap((quien, lugar) =>
    flecha(
      `salta-${String(quien)}`,
      'almacenes/velocidad',
      [columna(lugar), SUELO + altoDe('vel'), Z.vel + 0.85],
      [columna(quien), SUELO + altoDe('pos') + 0.1, Z.pos - 0.75],
      { tendida: recorre, arco: 0.7, radio: 0.09 },
      { ...encima, luz: recorre ? 0.25 : 0 },
    ),
  );
  return [
    bandeja(
      'bandeja-de-los-almacenes',
      'almacenes',
      [...encimaDeLaBandeja, ...mundo],
      { margen: 0.4, grosor: SUELO },
      { tono: -0.15 },
    ),
    ...mundo,
    ...encimaDeLaBandeja,
    ...apunta,
    ...saltos,
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...tablas(estado),
  ...sitio(estado),
  ...almacenes(estado),
];
const { pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 52 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
