/**
 * El mismo mundo de seis cosas, guardado de dos maneras. A la izquierda, una tabla por combinación de componentes, y al
 * lado el array que dice dónde está cada una. A la derecha, un almacén por componente. Al darle velocidad al barril, su
 * fila vuela entera a la tabla de los duendes y el tonel tapa el hueco. En los almacenes solo cae un dado al final.
 *
 * Lo alto que es un dado es lo que ocupa: 4 bytes la vida, 8 la posición y la velocidad, y 16 el dibujo. Cuando se copia
 * una fila, sus dados enseñan el número. Quién está en cada sitio en cada paso lo dice `mundo.ts`.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { ARBOL, BARRIL, FLECHA, TONEL, figura } from './figuras.ts';
import { BYTES, COLUMNAS, REPOSO, estadoDelPaso as delPaso } from './mundo.ts';
import type { Componente, Copia, Estado, Letra } from './mundo.ts';

export { REPOSO } from './mundo.ts';
export type { Estado } from './mundo.ts';
export const estadoDelPaso = delPaso satisfies EstadoDelPaso<Estado>;

/**
 * Cada componente es siempre del mismo material: así se le sigue de una tabla a otra. Ninguno es metal, porque un metal
 * cambia de color con lo que tiene alrededor.
 */
const DE: Readonly<Record<Componente, { material: Material; tono: number }>> = {
  pos: { material: 'carton', tono: -0.72 },
  vel: { material: 'oxido', tono: -0.85 },
  vida: { material: 'laca', tono: 0.9 },
  dib: { material: 'papel', tono: -0.05 },
};
const altoDe = (componente: Componente): number => BYTES[componente] * 0.056;

const LADO = 2;
const PASO = LADO + 0.12;
const FONDO = 1.8;
const PASO_Z = FONDO + 0.12;
const SUELO = 0.35;
const encima = { aparte: [0, 0.9, 0] } as const;
/** Lo que sube lo que se está leyendo. */
const AL_LEERLO = 0.7;
const alzado = ([x, y, z]: V3, cuanto: number): V3 => [x, y + cuanto, z];
const TODAS = [0, 1, BARRIL, 3, TONEL, FLECHA] as const;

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
    impresos: [letra(escrito, escrito.length > 2 ? 0.74 : 1.2)],
    ...mas,
  });
const copiado = (copia: Copia | undefined, quien: number, componente: Componente): boolean =>
  copia?.quien === quien && copia.datos.includes(componente);

interface Tabla {
  readonly id: 'duendes' | 'barriles' | 'arboles' | 'flechas';
  readonly letra: Letra;
  /** Las filas que caben a la vista. */
  readonly filas: number;
  /** El borde del fondo. */
  readonly z: number;
}
const TABLAS: readonly Tabla[] = [
  { id: 'duendes', letra: 'A', filas: 3, z: 0 },
  { id: 'barriles', letra: 'B', filas: 2, z: 6.7 },
  { id: 'arboles', letra: 'D', filas: 1, z: 14.4 },
  { id: 'flechas', letra: 'C', filas: 1, z: 11.5 },
];
/** La peana de una entidad: su número a la izquierda y su figura a la derecha. */
const PEANA = 3.2;
const enPeana = ({ z }: Tabla, fila: number): V3 => [PEANA / 2, SUELO, z + (fila + 0.5) * PASO_Z];
const celda = ({ z }: Tabla, fila: number, columna: number): V3 => [
  PEANA + 0.12 + (columna + 0.5) * PASO,
  SUELO,
  z + (fila + 0.5) * PASO_Z,
];
const anchoDe = ({ letra: cual }: Tabla): number => PEANA + 0.12 + COLUMNAS[cual].length * PASO;

/** De qué pieza es la fila de cada entidad. La del barril es otra cuando está con los duendes. */
const PIEZA_DE_LA_FILA: Readonly<Record<number, string>> = {
  [ARBOL]: 'tablas/arboles',
  1: 'tablas/duendes',
  [BARRIL]: 'tablas/barriles',
  3: 'tablas/duendes',
  [TONEL]: 'tablas/barriles/tonel',
  [FLECHA]: 'tablas/flechas',
};

/** La fila de una entidad. El `id` es de ella y no del sitio, y por eso vuela entera. */
function fila(
  { copia, nueva, lee, hallado }: Estado,
  quien: number,
  tabla: Tabla,
  cual: number,
): readonly Solido[] {
  const id = `fila-${String(quien)}`;
  const enLaDeLosDuendes = quien === BARRIL && tabla.letra === 'A';
  const pieza = enLaDeLosDuendes ? 'tablas/duendes/nueva' : (PIEZA_DE_LA_FILA[quien] ?? 'tablas');
  const alza = hallado === 'fila' && quien === BARRIL ? AL_LEERLO : 0;
  const [x, y, z] = alzado(enPeana(tabla, cual), alza);
  const seLee = (componente: Componente): boolean =>
    lee === tabla.letra && (componente === 'pos' || componente === 'vel');
  const luzDe = (componente: Componente): number =>
    componente === 'vel' && enLaDeLosDuendes && (nueva === 'fila' || nueva === 'las-dos')
      ? 0.9
      : copiado(copia, quien, componente) || seLee(componente) || alza > 0
        ? 0.35
        : 0;
  return [
    caja(`${id}/quien`, pieza, [x, y, z], [PEANA, 0.3, FONDO], 'ceramica', {
      ...encima,
      tono: 0.25,
      impresos: [letra(String(quien), 1.2, [-1.08, 0])],
    }),
    ...figura(`${id}/figura`, pieza, quien, [x + 0.62, y + 0.3, z], encima),
    ...COLUMNAS[tabla.letra].map((componente, i) =>
      dado(
        `${id}/${componente}`,
        pieza,
        alzado(celda(tabla, cual, i), alza + (seLee(componente) ? AL_LEERLO : 0)),
        componente,
        copiado(copia, quien, componente) ? String(BYTES[componente]) : componente,
        { luz: luzDe(componente) },
      ),
    ),
  ];
}

/** Los sitios de fila que se ven aunque no haya nadie, y de qué pieza son. */
const MARCAS: Readonly<Record<string, readonly [id: string, pieza: string]>> = {
  'A 0': ['hueco-de-arriba', 'tablas/duendes'],
  'A 2': ['sitio-nuevo', 'tablas/duendes/nueva'],
  'B 0': ['hueco', 'tablas/barriles/hueco'],
  'B 1': ['detras', 'tablas/barriles'],
};

function laTabla(estado: Estado, tabla: Tabla): readonly Solido[] {
  const { id, letra: nombre, filas, z } = tabla;
  const estan = estado.tablas[nombre];
  if (estan === undefined) return [];
  const [ancho, fondo] = [anchoDe(tabla), filas * PASO_Z];
  const vale = estado.valen?.includes(nombre) === true;
  const marcas = Array.from({ length: filas }, (_, cual) => {
    const marca = MARCAS[`${nombre} ${String(cual)}`];
    const hueco = estan[cual] === null;
    if (marca === undefined || (nombre === 'A' && cual === 0 && !hueco)) return [];
    return [
      caja(
        marca[0],
        marca[1],
        [ancho / 2, SUELO, enPeana(tabla, cual)[2]],
        [ancho, 0.04, FONDO],
        hueco ? 'dato' : 'plastico',
        { luz: hueco ? 0.12 : 0 },
      ),
    ];
  }).flat();
  return [
    caja(
      `tabla-${id}`,
      `tablas/${id}`,
      [ancho / 2, 0, z + fondo / 2],
      [ancho + 0.6, SUELO, fondo + 0.5],
      'carton',
      { tono: -0.15 },
    ),
    tarjeta(
      `tabla-${id}/letra`,
      `tablas/${id}`,
      [-1.55, vale ? AL_LEERLO : 0, z + fondo / 2],
      {
        renglones: [nombre],
        cuerpo: 1.7,
        ancho: 2,
        fondo: Math.min(fondo, 2.6),
        grosor: SUELO,
        letra: 'interfaz',
      },
      { luz: vale ? 0.6 : 0 },
    ),
    ...marcas,
    ...estan.flatMap((quien, cual) => (quien === null ? [] : fila(estado, quien, tabla, cual))),
  ];
}
const tablas = (estado: Estado): readonly Solido[] => TABLAS.flatMap((tabla) => laTabla(estado, tabla));

const SITIO_X = 15.4;
const SITIO_Z = 1.6;
const PASO_SITIO = 2.45;
const enSitio = (quien: number): V3 => [SITIO_X, SUELO, SITIO_Z + quien * PASO_SITIO];
const seMira = ({ casillas }: Estado, de: 'sitio' | 'lugar', quien: number): boolean =>
  casillas?.de === de && casillas.quienes.includes(quien);

/** Una casilla por entidad, con la letra de su tabla y su fila. */
const casillasDelSitio = (estado: Estado): readonly Solido[] =>
  estado.sitio.flatMap((texto, quien) => {
    const [x, y, z] = enSitio(quien);
    return [
      tarjeta(
        `sitio-${String(quien)}`,
        'sitio',
        [x, y, z],
        { renglones: [texto], cuerpo: 1.15, ancho: 2.9, fondo: 2.2, grosor: 0.4 },
        { ...encima, luz: seMira(estado, 'sitio', quien) ? 0.6 : 0 },
      ),
      tarjeta(`sitio-${String(quien)}/indice`, 'sitio', [x + 2.45, y, z], {
        renglones: [String(quien)],
        cuerpo: 1.1,
        ancho: 1.4,
        fondo: 1.7,
        grosor: 0.05,
        material: 'ceramica',
      }),
    ];
  });
/** De cada casilla que se mira, un hilo a la fila que dice. */
const hilosDelSitio = (estado: Estado): readonly Solido[] =>
  estado.sitio.flatMap((texto, quien) => {
    const [cual, suFila] = texto.split(' ');
    const tabla = TABLAS.find((una) => una.letra === cual);
    if (tabla === undefined) return [];
    const mirada = seMira(estado, 'sitio', quien);
    const [x, y, z] = enSitio(quien);
    const [, , hastaZ] = enPeana(tabla, Number(suFila));
    return flecha(
      `lleva-${String(quien)}`,
      'sitio',
      [x - 1.3, y + 0.4, z],
      [anchoDe(tabla) + 0.1, SUELO + 0.5, hastaZ],
      { tendida: mirada, arco: 1, radio: 0.11 },
      { ...encima, luz: mirada ? 0.3 : 0 },
    );
  });
const sitio = (estado: Estado): readonly Solido[] => [
  // La bandeja es siempre la de seis casillas, aunque a la flecha todavía no le haya tocado la suya.
  bandeja(
    'bandeja-del-sitio',
    'sitio',
    casillasDelSitio(REPOSO),
    { margen: 0.35, grosor: SUELO },
    { tono: -0.15 },
  ),
  ...casillasDelSitio(estado),
  ...hilosDelSitio(estado),
];

const ALMACEN_X = 24.4;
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

/** Cada almacén, con su pieza y con cómo empiezan los nombres de sus dados. */
const ALMACENES = {
  vel: { pieza: 'almacenes/velocidad', nombre: 'velocidad' },
  pos: { pieza: 'almacenes/posicion', nombre: 'posicion' },
  vida: { pieza: 'almacenes', nombre: 'vida' },
  dib: { pieza: 'almacenes', nombre: 'dibujo' },
} as const satisfies Readonly<Record<Componente, { pieza: string; nombre: string }>>;

/** Los valores de un componente, uno detrás de otro, con el número de su dueño. */
function almacen(estado: Estado, componente: Componente): readonly Solido[] {
  const { lee, nueva, hallado, tapan = [] } = estado;
  const { pieza, nombre } = ALMACENES[componente];
  const conVelocidad = (quien: number): boolean => estado.almacenes.vel.includes(quien);
  const seLee = (quien: number): boolean =>
    componente === 'vel'
      ? lee === 'velocidades' || lee === 'posiciones' || (hallado === 'velocidad' && quien === BARRIL)
      : componente === 'pos' && lee === 'posiciones' && conVelocidad(quien);
  return estado.almacenes[componente].map((quien, lugar) => {
    const estrena =
      componente === 'vel' && quien === BARRIL && (nueva === 'velocidad' || nueva === 'las-dos');
    const movido = tapan.some((una) => copiado(una, quien, componente));
    return dado(
      `${nombre}-${String(quien)}`,
      componente === 'vel' && quien === BARRIL ? 'almacenes/velocidad/nueva' : pieza,
      alzado(enFilaDe(componente, lugar), seLee(quien) && lee !== 'posiciones' ? AL_LEERLO : 0),
      componente,
      String(quien),
      { luz: estrena ? 0.9 : movido ? 0.6 : seLee(quien) ? 0.35 : 0 },
    );
  });
}

/** Encima de los almacenes, quién es cada una, y debajo, en qué lugar de las velocidades está la suya. */
function lugares(estado: Estado): readonly Solido[] {
  const vivas = TODAS.filter((quien) => estado.almacenes.pos.includes(quien));
  return [
    ...vivas.flatMap((quien) =>
      figura(`mundo-${String(quien)}`, 'almacenes/lugar', quien, enFilaDe('figuras', quien), encima),
    ),
    rotulo('rotulo-lugar', 'almacenes/lugar', 'lugar', Z.lugar),
    ...estado.lugar.map((lugar, quien) =>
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
        { ...encima, luz: seMira(estado, 'lugar', quien) ? 0.7 : 0 },
      ),
    ),
  ];
}

/** De la casilla que se mira, un hilo al lugar que dice. Y al recorrer, uno de cada velocidad a la posición de su dueño. */
function hilosDeLosAlmacenes({
  lugar: enCual,
  almacenes: { vel, pos },
  ...estado
}: Estado): readonly Solido[] {
  const encimaDe = (componente: Componente): number => SUELO + altoDe(componente);
  const alza = estado.hallado === 'velocidad' ? AL_LEERLO : 0;
  const salta = estado.lee === 'posiciones';
  return [
    ...enCual.flatMap((lugar, quien) => {
      if (lugar === null) return [];
      const mirada = estado.casillas?.de === 'lugar' && estado.casillas.quienes.includes(quien);
      return flecha(
        `apunta-${String(quien)}`,
        'almacenes/lugar',
        [columna(quien), SUELO + 0.4, Z.lugar + 0.8],
        [columna(lugar), encimaDe('vel') + 0.1 + alza, Z.vel - 0.6],
        { tendida: mirada, arco: 0.8, radio: 0.11 },
        { ...encima, luz: mirada ? 0.3 : 0 },
      );
    }),
    ...vel.flatMap((quien, lugar) =>
      flecha(
        `salta-${String(quien)}`,
        'almacenes/velocidad',
        [columna(lugar), encimaDe('vel'), Z.vel + 0.85],
        [columna(pos.indexOf(quien)), encimaDe('pos') + 0.1, Z.pos - 0.75],
        { tendida: salta, arco: 0.7, radio: 0.09 },
        { ...encima, luz: salta ? 0.25 : 0 },
      ),
    ),
  ];
}

function enLosAlmacenes(estado: Estado): readonly Solido[] {
  // Donde se escribirá la próxima velocidad o, con las cuatro, debajo de la del barril.
  const [x, y, z] = enFilaDe('vel', Math.min(3, estado.almacenes.vel.length));
  return [
    ...lugares(estado),
    caja('velocidad-al-final', 'almacenes/velocidad/nueva', [x, y, z], [LADO, 0.04, FONDO], 'plastico'),
    // La vida y el dibujo tienen los suyos, y con la patada no cambian.
    ...almacen(estado, 'vel'),
    ...almacen(estado, 'pos'),
    ...almacen(estado, 'vida'),
    ...almacen(estado, 'dib'),
    rotulo('rotulo-velocidad', 'almacenes/velocidad', 'vel', Z.vel),
    rotulo('rotulo-posicion', 'almacenes/posicion', 'pos', Z.pos),
    rotulo('rotulo-vida', 'almacenes', 'vida', Z.vida),
    rotulo('rotulo-dibujo', 'almacenes', 'dib', Z.dib),
  ];
}
const almacenes = (estado: Estado): readonly Solido[] => [
  bandeja(
    'bandeja-de-los-almacenes',
    'almacenes',
    enLosAlmacenes(REPOSO),
    { margen: 0.4, grosor: SUELO },
    { tono: -0.15 },
  ),
  ...enLosAlmacenes(estado),
  ...hilosDeLosAlmacenes(estado),
];

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...tablas(estado),
  ...sitio(estado),
  ...almacenes(estado),
];
const { pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 52 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
