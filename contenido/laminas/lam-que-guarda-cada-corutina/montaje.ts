/**
 * Lo que guarda una corutina parada, todo a la misma escala: un cuadro son 8 bytes. A la izquierda, las dieciséis
 * páginas que se reservan para una pila en C. De las quince de abajo está solo el andamio, porque el sistema todavía no
 * ha puesto memoria en ellas. En la de arriba solo se usan 21 cuadros. Después, los 52 de Java, los 26 de Python y los 2 de la
 * máquina hecha a mano, que se ve además doce veces más grande.
 *
 * Los tamaños son los que imprimen los programas del capítulo. Los 21 cuadros se han contado mirando la pila de
 * `arbol.c` al pararse.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, letra, medidaDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const RECORRIDOS = {
  'de-mas-a-menos': ['pila-propia', 'trozo', 'generador', 'maquina', 'numero'],
} as const;
type Pieza = (typeof RECORRIDOS)['de-mas-a-menos'][number];
const ORDEN = RECORRIDOS['de-mas-a-menos'];

export interface Estado {
  /** Cuántas de las cinco se han contado ya. Las que faltan están vacías. */
  readonly contadas: number;
  readonly toca: Pieza | null;
}
export const REPOSO: Estado = { contadas: ORDEN.length, toca: null };
export const estadoDelPaso = ((nombre, paso) => ({
  contadas: paso + 1,
  toca: suPaso(RECORRIDOS[suRecorrido(RECORRIDOS, nombre)], paso),
})) satisfies EstadoDelPaso<Estado>;

/* ---- A escala ---- */

/** Un cuadro son 8 bytes, y mide esto de lado. */
const CUADRO = 0.5;
const BYTES = 8;
const CARA = CUADRO * 0.84;
const SUELO = 0.4;
const ALTO = { vacio: 0.07, lleno: 0.5 } as const;

interface Rejilla {
  readonly bytes: number;
  readonly porFila: number;
  /** El centro de la rejilla. */
  readonly en: V3;
  readonly material: Material;
  readonly lleno: boolean;
  readonly luz: number;
}
/** Tantos cuadros como hacen falta para esos bytes. */
function rejilla(id: string, pieza: string, { bytes, porFila, en, material, lleno, luz }: Rejilla): Solido {
  const filas = bytes / BYTES / porFila;
  return {
    id,
    pieza,
    forma: 'caja',
    en: [en[0] - ((porFila - 1) / 2) * CUADRO, en[1], en[2] - ((filas - 1) / 2) * CUADRO],
    mide: [CARA, lleno ? ALTO.lleno : ALTO.vacio, CARA],
    material,
    luz,
    copias: { cuantas: [porFila, 1, filas], paso: [CUADRO, 1, CUADRO] },
  };
}

/** Un rótulo de pie delante de lo suyo. `en` es la mitad de su borde de abajo. */
function rotulo(
  id: string,
  pieza: string | null,
  [x, y, z]: V3,
  renglones: readonly string[],
  { luz, inclinado = 38, tono = 0 }: { luz: number; inclinado?: number; tono?: number },
): Solido {
  const que = { renglones, cuerpo: 0.92, letra: 'interfaz', grosor: 0.2 } as const;
  const medio = medidaDe(que)[1] / 2;
  const g = (inclinado * Math.PI) / 180;
  return tarjeta(id, pieza, [x, y + medio * Math.sin(g), z - medio * Math.cos(g)], que, {
    giro: [inclinado, 0, 0],
    luz,
    tono,
    aparte: [0, 0, 1],
  });
}

/* ---- La pila de C ---- */

const PAGINA = { porFila: 32, filas: 16, bytes: 4096 } as const;
/** 64 KiB. */
const PAGINAS = 16;
const PISO = 0.62;
const TORRE = { x: -10.4, ancho: PAGINA.porFila * CUADRO, fondo: PAGINA.filas * CUADRO } as const;
const ARRIBA = SUELO + (PAGINAS - 1) * PISO;
/** Las que no tienen memoria, una encima de otra. */
const VACIAS = {
  material: 'aluminio',
  copias: { cuantas: [1, PAGINAS - 1, 1], paso: [1, PISO, 1] },
} as const;
/** De los 512 cuadros de la página, los que tenían algo: los marcos, y lo que mete `cambia` antes de irse. */
const EN_USO = { marcos: 14, registros: 7 } as const;

/** Un tramo de la primera fila de la página. La pila crece hacia las direcciones bajas, que aquí son las de la derecha. */
function tramo(
  id: string,
  pieza: string,
  {
    desde,
    cuantos,
    material,
    luz,
    alto,
  }: { desde: number; cuantos: number; material: Material; luz: number; alto: number },
): Solido {
  return {
    id,
    pieza,
    forma: 'caja',
    en: [TORRE.x - TORRE.ancho / 2 + (desde + 0.5) * CUADRO, ARRIBA + 0.2, TORRE.fondo / 2 - CUADRO / 2],
    mide: [CARA, alto, CARA],
    material,
    luz,
    aparte: [0, 1.4, 1.2],
    copias: { cuantas: [cuantos, 1, 1], paso: [CUADRO, 1, 1] },
  };
}

function pila(luz: number): readonly Solido[] {
  const { marcos, registros } = EN_USO;
  const usados = marcos + registros;
  return [
    // Direcciones reservadas, sin memoria detrás: de cada página está solo el marco.
    ...[-1, 1].flatMap((lado): readonly Solido[] => [
      {
        id: `reservadas/largo-${String(lado)}`,
        pieza: 'sin-usar',
        forma: 'caja',
        en: [TORRE.x, SUELO, lado * (TORRE.fondo / 2 + 0.12)],
        mide: [TORRE.ancho, 0.14, 0.14],
        ...VACIAS,
      },
      {
        id: `reservadas/corto-${String(lado)}`,
        pieza: 'sin-usar',
        forma: 'caja',
        en: [TORRE.x + lado * (TORRE.ancho / 2 + 0.12), SUELO, 0],
        mide: [0.14, 0.14, TORRE.fondo],
        ...VACIAS,
      },
    ]),
    ...[-1, 1].flatMap((dx) =>
      [-1, 1].map((dz) =>
        caja(
          `poste-${String(dx)}-${String(dz)}`,
          'pila-propia',
          [TORRE.x + dx * (TORRE.ancho / 2 + 0.12), SUELO, dz * (TORRE.fondo / 2 + 0.12)],
          [0.24, ARRIBA - SUELO, 0.24],
          'tungsteno',
        ),
      ),
    ),
    caja(
      'pagina',
      'pila-propia',
      [TORRE.x, ARRIBA, 0],
      [TORRE.ancho + 0.5, 0.2, TORRE.fondo + 0.5],
      'aluminio',
      {
        luz: luz * 0.35,
      },
    ),
    tramo('marcos', 'marcos', { desde: 0, cuantos: marcos, material: 'cobre', luz, alto: 0.7 }),
    tramo('registros', 'registros', { desde: marcos, cuantos: registros, material: 'oro', luz, alto: 0.7 }),
    tramo('sin-usar/primera-fila', 'sin-usar', {
      desde: usados,
      cuantos: PAGINA.porFila - usados,
      material: 'papel',
      luz: 0,
      alto: 0.12,
    }),
    {
      ...rejilla('sin-usar', 'sin-usar', {
        bytes: PAGINA.bytes - PAGINA.porFila * BYTES,
        porFila: PAGINA.porFila,
        en: [TORRE.x, ARRIBA + 0.2, -CUADRO / 2],
        material: 'papel',
        lleno: false,
        luz: 0,
      }),
      aparte: [0, 1.4, 0],
    },
    // La escala, debajo de los cuadros que se usan.
    rotulo('un-cuadro', null, [TORRE.x - 3.1, ARRIBA - 1.5, TORRE.fondo / 2 + 0.9], ['un cuadro, 8 bytes'], {
      luz: 0,
      inclinado: 66,
    }),
    // La única que tiene memoria de verdad.
    rotulo(
      'pila-propia/con-memoria',
      'pila-propia',
      [TORRE.x + 5.2, ARRIBA - 1.5, TORRE.fondo / 2 + 0.9],
      ['4096 bytes'],
      { luz, inclinado: 66 },
    ),
    rotulo(
      'pila-propia/reservado',
      'pila-propia',
      [TORRE.x, SUELO, TORRE.fondo / 2 + 2.6],
      ['C, con pila: 64 KiB', 'tres llamadas'],
      { luz },
    ),
  ];
}

/* ---- Los tres que caben en la mano ---- */

const EN_MEDIO = 2.6;
/** Lo que se levantan de donde se apoyan, para que su rótulo no los tape. */
const PEANA = 1.9;
/** El de detrás está en un escalón: así el de delante no le tapa el suyo. */
const ESCALON = 1.9;
const montones = (contadas: number, toca: Pieza | null): readonly Solido[] =>
  (
    [
      { pieza: 'trozo', bytes: 416, z: -3.8, y: SUELO + ESCALON, dice: ['Java: 416 bytes', 'diez llamadas'] },
      { pieza: 'generador', bytes: 208, z: 2, y: SUELO, dice: ['Python: 208 bytes', 'una función'] },
    ] as const
  ).flatMap(({ pieza, bytes, z, y, dice }) => {
    const luz = toca === pieza ? 1 : 0;
    const porFila = 13;
    const filas = bytes / BYTES / porFila;
    return [
      caja(
        `${pieza}/fondo`,
        pieza,
        [EN_MEDIO, y, z],
        [porFila * CUADRO + 0.4, PEANA, filas * CUADRO + 0.4],
        'silicio',
        { luz: luz * 0.35 },
      ),
      rejilla(pieza, pieza, {
        bytes,
        porFila,
        en: [EN_MEDIO, y + PEANA, z],
        material: 'cobre',
        lleno: contadas > ORDEN.indexOf(pieza),
        luz,
      }),
      // A los dos les da la sombra de la torre, y más al de detrás: su papel es más claro para que se lea igual.
      rotulo(`${pieza}/nombre`, pieza, [EN_MEDIO, y, z + (filas * CUADRO) / 2 + 2.7], dice, {
        luz,
        tono: pieza === 'trozo' ? 0.5 : 0.15,
      }),
    ];
  });

/* ---- La máquina hecha a mano ---- */

const VECES = 12;
const MAQUINA: V3 = [13.6, SUELO, 3.6];
const LUPA = { y: 5, z: -3.4, inclinada: 50 } as const;
/** El `struct cuenta` parado la tercera vez: ha dado el 2 y todavía no ha comprobado si acaba. */
const CAMPOS = [
  { nombre: 'estado', vale: '1', pieza: 'numero' },
  { nombre: 'i', vale: '2', pieza: 'vivas' },
  { nombre: 'hasta', vale: '3', pieza: 'vivas' },
  { nombre: 'valor', vale: '2', pieza: 'vivas' },
] as const;
/** Cada campo son 4 bytes, medio cuadro. */
const CAMPO = CUADRO / 2;

function maquina(contadas: number, toca: Pieza | null): readonly Solido[] {
  const g = (LUPA.inclinada * Math.PI) / 180;
  const [medio, fondo] = [(CAMPOS.length / 2) * CAMPO, CUADRO / 2];
  /** Un punto de la lupa, dado en unidades de lo que amplía. */
  const enLaLupa = (dx: number, dz: number, sube = 0): V3 => [
    MAQUINA[0] + dx * VECES,
    LUPA.y - dz * VECES * Math.sin(g) + sube * Math.cos(g),
    LUPA.z + dz * VECES * Math.cos(g) + sube * Math.sin(g),
  ];
  const luzDe = (pieza: 'numero' | 'vivas'): number =>
    toca === 'numero' ? Number(pieza === 'numero') : toca === 'maquina' ? Number(pieza === 'vivas') : 0;
  const puesto = (pieza: 'numero' | 'vivas'): boolean => contadas > (pieza === 'numero' ? 4 : 3);
  return [
    caja('maquina/fondo', 'maquina', MAQUINA, [2 * medio + 0.4, PEANA, CUADRO + 0.4], 'silicio'),
    ...CAMPOS.map(({ nombre, pieza }, i) =>
      caja(
        `maquina/${nombre}`,
        pieza,
        [MAQUINA[0] + (i + 0.5) * CAMPO - medio, MAQUINA[1] + PEANA, MAQUINA[2]],
        [CAMPO * 0.8, puesto(pieza) ? ALTO.lleno : ALTO.vacio, CARA],
        pieza === 'numero' ? 'oro' : 'cobre',
        { luz: luzDe(pieza) },
      ),
    ),
    // Lo mismo, visto de cerca. Los dos hilos salen de sus esquinas y llegan a las de la ampliación.
    ...[-1, 1].map((dx): Solido => ({
      id: `lupa/rayo-${String(dx)}`,
      pieza: 'maquina',
      forma: 'hilo',
      en: [MAQUINA[0] + dx * (medio + 0.1), MAQUINA[1] + PEANA, MAQUINA[2] - fondo],
      hasta: enLaLupa(dx * (medio + 0.02), fondo + 0.02),
      radio: 0.05,
      material: 'tungsteno',
    })),
    caja(
      'lupa',
      'maquina',
      enLaLupa(0, 0),
      [2 * medio * VECES + 0.5, 0.25, CUADRO * VECES + 0.5],
      'silicio',
      {
        giro: [LUPA.inclinada, 0, 0],
      },
    ),
    caja(
      'lupa/pie',
      'maquina',
      [MAQUINA[0], SUELO, LUPA.z - 0.6],
      [2 * medio * VECES * 0.5, LUPA.y - SUELO - 0.2, 0.4],
      'tungsteno',
    ),
    ...CAMPOS.map(({ nombre, vale, pieza }, i) => {
      const lleno = puesto(pieza);
      return caja(
        `lupa/${nombre}`,
        pieza,
        enLaLupa((i + 0.5) * CAMPO - medio, 0, 0.25),
        [CAMPO * VECES * 0.94, lleno ? 0.5 : 0.08, CUADRO * VECES * 0.94],
        pieza === 'numero' ? 'oro' : 'cobre',
        {
          giro: [LUPA.inclinada, 0, 0],
          tono: 0.3,
          luz: luzDe(pieza),
          impresos: lleno ? [letra(nombre, 0.74, [0, -1.9]), letra(vale, 1.9, [0, 0.5])] : [],
        },
      );
    }),
    rotulo(
      'maquina/nombre',
      'maquina',
      [MAQUINA[0] + 0.7, SUELO, MAQUINA[2] + 2.9],
      ['C, a mano: 16 bytes', 'una función'],
      { luz: toca === 'maquina' ? 1 : 0 },
    ),
  ];
}

const solidosDe = ({ contadas, toca }: Estado): readonly Solido[] => [
  caja('mesa', null, [0.6, 0, 0.6], [40, SUELO, 12.8], 'carton', { canto: 0.12 }),
  ...pila(toca === 'pila-propia' ? 1 : 0),
  caja('escalon', null, [EN_MEDIO, SUELO, -2.8], [9, ESCALON, 5.6], 'carton', { canto: 0.12 }),
  ...montones(contadas, toca),
  ...maquina(contadas, toca),
];

const { pose } = conCamara(solidosDe(REPOSO), { grados: 14, altura: 36 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
