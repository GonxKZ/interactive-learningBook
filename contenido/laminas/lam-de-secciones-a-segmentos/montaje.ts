/**
 * El archivo `mapa` y las páginas que salen de él, en papel y cartón.
 *
 * El archivo es una tira tumbada delante, con cada trozo en su sitio y las posiciones impresas en el borde. Detrás
 * hay un atril con las direcciones de la memoria. Cada página es una tarjeta que se despega del archivo, con una
 * copia de lo que había en ese trozo, y se apoya en su dirección. Un hilo dice de dónde ha salido. Los de las
 * páginas 2 y 3 empiezan en el mismo sitio, y por eso la segunda acaba 4096 bytes más allá.
 *
 * Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. A lo largo de x todo está a escala. Cada
 * unidad es un centímetro de papel.
 */
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export const BYTES_DEL_ARCHIVO = 16_184;
const PAGINA = 4096;
const BYTES_POR_UNIDAD = 640;
const LARGO_DE_PAGINA = PAGINA / BYTES_POR_UNIDAD;

export interface Estado {
  /** Cuántas páginas se han proyectado ya, de 0 a 5. */
  readonly cargadas: number;
  /** Si se ha borrado ya lo que venía detrás de `.data` en la última página. Ahí queda `.bss`. */
  readonly ceros: boolean;
  /** Si `mprotect` ha cerrado ya la página de las tablas. */
  readonly cerrada: boolean;
}

/** Con el programa ya cargado, a punto de empezar `main`. */
export const REPOSO: Estado = { cargadas: 5, ceros: true, cerrada: true };

/** Cuántas páginas hay en cada paso de cada recorrido. Los ceros solo llegan al final del primero. */
const PASOS: Readonly<Record<string, readonly number[]>> = {
  'del-indice-a-los-ceros': [0, 0, 4, 5, 5],
  'una-pagina-dos-veces': [2, 2, 3, 4],
};

export function estadoDelPaso(recorrido: string, paso: number): Estado {
  const pasos = PASOS[recorrido];
  const cargadas = pasos?.[paso];
  if (pasos === undefined || cargadas === undefined)
    throw new RangeError(`El montaje no conoce el paso ${String(paso + 1)} de «${recorrido}»`);
  return { cargadas, ceros: cargadas === PAGINAS.length && paso === pasos.length - 1, cerrada: false };
}

interface Trozo {
  readonly pieza: string;
  /** Posición en el archivo. */
  readonly desde: number;
  readonly hasta: number;
}

/** De principio a fin del archivo, con las posiciones que da `readelf`. */
export const TROZOS: readonly Trozo[] = [
  { pieza: 'archivo/cabecera', desde: 0, hasta: 0x40 },
  { pieza: 'archivo/segmentos', desde: 0x40, hasta: 0x350 },
  { pieza: 'archivo/consulta', desde: 0x350, hasta: 0x768 },
  { pieza: 'archivo/codigo', desde: 0x1000, hasta: 0x1329 },
  { pieza: 'archivo/constantes', desde: 0x2000, hasta: 0x2188 },
  { pieza: 'archivo/tablas', desde: 0x2d90, hasta: 0x3000 },
  { pieza: 'archivo/datos', desde: 0x3000, hasta: 0x3010 },
  { pieza: 'archivo/para-enlazar', desde: 0x3010, hasta: 0x3773 },
  { pieza: 'archivo/secciones', desde: 0x3778, hasta: BYTES_DEL_ARCHIVO },
];

interface Pagina {
  /** Dónde queda, contando desde el principio del ejecutable. */
  readonly direccion: number;
  /** De qué posición del archivo sale. */
  readonly archivo: number;
  readonly permisos: string;
}

export const PAGINAS: readonly Pagina[] = [
  { direccion: 0, archivo: 0, permisos: 'r--' },
  { direccion: 0x1000, archivo: 0x1000, permisos: 'r-x' },
  { direccion: 0x2000, archivo: 0x2000, permisos: 'r--' },
  { direccion: 0x3000, archivo: 0x2000, permisos: 'rw-' },
  { direccion: 0x4000, archivo: 0x3000, permisos: 'rw-' },
];
const DE_LAS_TABLAS = 3;
const DE_LOS_DATOS = PAGINAS.length - 1;
const BSS: Trozo = { pieza: `memoria/pagina-${String(DE_LOS_DATOS)}/bss`, desde: 0x3010, hasta: 0x3018 };

const LARGO_DE_LA_MEMORIA = PAGINAS.length * LARGO_DE_PAGINA;
const aLoLargo = (bytes: number): number => bytes / BYTES_POR_UNIDAD - LARGO_DE_LA_MEMORIA / 2;

function deLosBytes({ desde, hasta }: Pick<Trozo, 'desde' | 'hasta'>): { centro: number; ancho: number } {
  return { centro: (aLoLargo(desde) + aLoLargo(hasta)) / 2, ancho: (hasta - desde) / BYTES_POR_UNIDAD };
}

const enHexadecimal = (numero: number): string => numero.toString(16);

/** La tira, de atrás adelante: los trozos y, en el borde, las posiciones. */
const TIRA = { atras: 4, delante: 11.4 };
const FONDO_DE_TROZO = 5;
const CENTRO_DE_TROZO = TIRA.atras + 0.3 + FONDO_DE_TROZO / 2;
const SOBRE_LA_TIRA = 0.3;
/** Lo que mide menos a lo largo es una raya. Una pestaña que sobresale por delante permite cogerlo. */
const ANCHO_QUE_SE_COGE = 0.9;
/** En el despiece, el índice y lo que describe suben lo mismo, y los hilos con ellos. */
const DESCRITOS: ReadonlySet<string> = new Set(
  ['segmentos', 'consulta', 'codigo', 'constantes', 'tablas'].map((nombre) => `archivo/${nombre}`),
);
const DEL_INDICE = { aparte: [0, 2.2, 0], turno: 0.1 } as const;

const LETRA_DE_POSICION = 1.3;
const CENTRO_DE_LA_TIRA = deLosBytes({ desde: 0, hasta: BYTES_DEL_ARCHIVO }).centro;
const PRINCIPIOS = [...new Set(PAGINAS.map(({ archivo }) => archivo))];

const ARCHIVO: readonly Solido[] = [
  {
    id: 'tira',
    pieza: 'archivo',
    forma: 'caja',
    en: [CENTRO_DE_LA_TIRA, 0, (TIRA.atras + TIRA.delante) / 2],
    mide: [BYTES_DEL_ARCHIVO / BYTES_POR_UNIDAD, SOBRE_LA_TIRA, TIRA.delante - TIRA.atras],
    material: 'carton',
    impresos: PRINCIPIOS.map((posicion) => {
      const texto = enHexadecimal(posicion);
      return {
        texto,
        en: [
          aLoLargo(posicion) + 1 + texto.length * LETRA_DE_POSICION * 0.31 - CENTRO_DE_LA_TIRA,
          (TIRA.delante - TIRA.atras) / 2 - 0.95,
        ] as const,
        cuerpo: LETRA_DE_POSICION,
        letra: 'codigo' as const,
      };
    }),
  },
  // Dónde empieza cada página del archivo.
  ...PRINCIPIOS.slice(1).map((posicion): Solido => ({
    id: `raya-${enHexadecimal(posicion)}`,
    pieza: 'archivo',
    forma: 'caja',
    en: [aLoLargo(posicion), SOBRE_LA_TIRA, TIRA.delante - 0.95],
    mide: [0.08, 0.05, 1.7],
    material: 'carton',
    tono: -0.9,
  })),
  ...TROZOS.flatMap(({ pieza, desde, hasta }, lugar): readonly Solido[] => {
    const { centro, ancho } = deLosBytes({ desde, hasta });
    const id = pieza.replace('archivo/', 'trozo-');
    const trozo = {
      id,
      pieza,
      forma: 'caja',
      en: [centro, SOBRE_LA_TIRA, CENTRO_DE_TROZO],
      mide: [ancho, 0.35, FONDO_DE_TROZO],
      material: 'papel',
      tono: lugar % 2 === 0 ? 0.25 : -0.3,
      ...(DESCRITOS.has(pieza) ? DEL_INDICE : { aparte: [0, 1, 0] as const, turno: 0.3 }),
    } as const satisfies Solido;
    if (ancho > ANCHO_QUE_SE_COGE) return [trozo];
    return [
      trozo,
      {
        ...trozo,
        id: `${id}-pestaña`,
        en: [centro, SOBRE_LA_TIRA + 0.1, TIRA.delante - 0.2],
        mide: [0.9, 0.12, TIRA.delante + 1.3 - (CENTRO_DE_TROZO + FONDO_DE_TROZO / 2)],
      },
    ];
  }),
];

/** Del índice de segmentos a los cuatro tramos que describe, por delante de las páginas que aún están encima. */
const HILOS: readonly Solido[] = ['consulta', 'codigo', 'constantes', 'tablas'].flatMap((nombre) => {
  const indice = TROZOS.find(({ pieza }) => pieza === 'archivo/segmentos');
  const destino = TROZOS.find(({ pieza }) => pieza === `archivo/${nombre}`);
  if (indice === undefined || destino === undefined) return [];
  const z = CENTRO_DE_TROZO + FONDO_DE_TROZO / 2 - 0.35;
  const [desde, hasta] = [deLosBytes(indice).centro, deLosBytes(destino).centro];
  return [
    {
      id: `hilo-${nombre}`,
      pieza: 'archivo/segmentos',
      forma: 'hilo',
      en: [desde, SOBRE_LA_TIRA + 0.35, z],
      hasta: [hasta, SOBRE_LA_TIRA + 0.35, z],
      radio: 0.07,
      arco: 0.3 + 0.05 * (hasta - desde),
      material: 'papel',
      tono: -0.7,
      ...DEL_INDICE,
    },
  ];
});

/** El atril donde se apoyan las páginas: una tabla inclinada hacia atrás, con un reborde para que no resbalen. */
const INCLINADO = 46;
const [SENO, COSENO] = [Math.sin((INCLINADO * Math.PI) / 180), Math.cos((INCLINADO * Math.PI) / 180)];
const PIE_DEL_ATRIL = { y: 0.3, z: -1 };
const TABLA = { alto: 8.6, grueso: 0.3 };
const TARJETA = { alto: 6, ancho: LARGO_DE_PAGINA - 0.4, grueso: 0.14 };
const LETRA_DE_DIRECCION = 1.5;

/** Un punto del atril: a lo ancho, subiendo por la tabla y hacia quien mira. */
const enElAtril = (x: number, sube: number, sobre: number): V3 => [
  x,
  PIE_DEL_ATRIL.y + sube * SENO + sobre * COSENO,
  PIE_DEL_ATRIL.z - sube * COSENO + sobre * SENO,
];

const MEMORIA: readonly Solido[] = [
  {
    id: 'peana',
    pieza: 'memoria',
    forma: 'caja',
    en: [0, 0, PIE_DEL_ATRIL.z + 0.9 - 3.9],
    mide: [LARGO_DE_LA_MEMORIA + 1, 0.3, 7.8],
    material: 'carton',
    tono: -0.3,
  },
  {
    id: 'tabla',
    pieza: 'memoria',
    forma: 'caja',
    en: enElAtril(0, TABLA.alto / 2, 0),
    giro: [INCLINADO, 0, 0],
    mide: [LARGO_DE_LA_MEMORIA + 1, TABLA.grueso, TABLA.alto],
    material: 'carton',
    impresos: PAGINAS.map(({ direccion }) => ({
      texto: enHexadecimal(direccion),
      en: [aLoLargo(direccion + PAGINA / 2), 1.2 - TABLA.alto / 2] as const,
      cuerpo: LETRA_DE_DIRECCION,
      letra: 'codigo' as const,
    })),
  },
  {
    id: 'reborde',
    pieza: 'memoria',
    forma: 'caja',
    en: [0, 0.3, PIE_DEL_ATRIL.z + 0.5],
    mide: [LARGO_DE_LA_MEMORIA + 1, 0.55, 0.5],
    material: 'carton',
    tono: -0.15,
  },
];

/** Lo que va en una tarjeta, medido sobre ella desde su centro: a la derecha, hacia arriba y separándose. */
interface EnLaTarjeta {
  readonly id: string;
  readonly pieza: string;
  readonly en: V3;
  readonly mide: V3;
  readonly material: Material;
  readonly tono?: number;
  readonly luz?: number;
  readonly impreso?: { readonly texto: string; readonly cuerpo: number };
}

/** Los bytes de una página, arriba. Debajo van los permisos. */
const BYTES_EN_TARJETA = { alto: 3.4, centro: 0.95 };
const PERMISOS_EN_TARJETA = { alto: 1.6, centro: 0.98 - TARJETA.alto / 2 };

function losBytes(
  numero: number,
  { archivo }: Pagina,
  { reciente, borrada }: { readonly reciente: boolean; readonly borrada: boolean },
): readonly EnLaTarjeta[] {
  const id = `pagina-${String(numero)}`;
  const pieza = `memoria/${id}`;
  // La tarjeta es un poco más estrecha que la página, así que lo que lleva encima también.
  const encoge = TARJETA.ancho / LARGO_DE_PAGINA;
  const medio = aLoLargo(archivo + PAGINA / 2);
  const sitio = ({ desde, hasta }: Trozo): { x: number; ancho: number } => {
    const { centro, ancho } = deLosBytes({ desde, hasta });
    return { x: (centro - medio) * encoge, ancho: ancho * encoge };
  };
  // Una página se proyecta entera, y con `.data` vienen los bytes que tenía detrás. Al borrarlos queda `.bss`.
  const visibles = TROZOS.filter(
    ({ desde }) => desde >= archivo && desde < archivo + PAGINA && (!borrada || desde < BSS.desde),
  );
  const copias = visibles.map((trozo, lugar): EnLaTarjeta => {
    const { x, ancho } = sitio(trozo);
    return {
      id: `${id}-${trozo.pieza.replace('archivo/', '')}`,
      pieza,
      en: [x, BYTES_EN_TARJETA.centro, TARJETA.grueso],
      mide: [ancho, 0.3, BYTES_EN_TARJETA.alto],
      material: 'carton',
      tono: lugar % 2 === 0 ? -0.2 : -0.6,
      luz: reciente ? 0.8 : 0,
    };
  });
  if (numero !== DE_LOS_DATOS) return copias;
  // `.data` y `.bss` son, a escala, dos rayas pegadas al borde. De cada una sale un banderín con su nombre.
  const banderin = (
    trozo: Trozo,
    suya: string,
    nombre: string,
    arriba: number,
    tono: number,
  ): EnLaTarjeta => {
    const { x, ancho } = sitio(trozo);
    const largo = 3;
    return {
      id: `${id}-banderin-${nombre.slice(1)}`,
      pieza: suya,
      en: [x - ancho / 2 + largo / 2, BYTES_EN_TARJETA.centro + arriba, TARJETA.grueso + 0.3],
      mide: [largo, 0.12, 1.3],
      material: 'papel',
      tono,
      impreso: { texto: nombre, cuerpo: 0.95 },
    };
  };
  const data = banderin({ pieza, desde: 0x3000, hasta: 0x3010 }, pieza, '.data', 0.9, -0.15);
  if (!borrada) return [...copias, data];
  const bss = sitio(BSS);
  return [
    ...copias,
    data,
    {
      id: `${id}-bss`,
      pieza: BSS.pieza,
      en: [bss.x, BYTES_EN_TARJETA.centro, TARJETA.grueso],
      mide: [bss.ancho, 0.3, BYTES_EN_TARJETA.alto],
      material: 'papel',
      tono: 0.6,
    },
    banderin(BSS, BSS.pieza, '.bss', -0.85, 0.5),
  ];
}

/** Una página, apoyada en su dirección o tumbada sobre el trozo de archivo del que sale. */
function pagina(numero: number, dato: Pagina, { cargadas, ceros, cerrada }: Estado): readonly Solido[] {
  const cargada = numero < cargadas;
  const id = `pagina-${String(numero)}`;
  const pieza = `memoria/${id}`;
  const permisos = cerrada && numero === DE_LAS_TABLAS ? 'r--' : dato.permisos;
  // Tumbadas, la 2 y la 3 van sobre el mismo trozo: la de encima se echa atrás y deja ver los permisos de la otra.
  const encima = numero === DE_LAS_TABLAS && cargadas < DE_LAS_TABLAS;
  // Una página sin cargar taparía el hilo de la que sale del mismo trozo. Salen los dos a la vez.
  const tapado = PAGINAS.some(({ archivo }, otra) => otra >= cargadas && archivo === dato.archivo);
  const alza = encima ? 4 : 3;
  const centro = aLoLargo((cargada ? dato.direccion : dato.archivo) + PAGINA / 2);
  const poner = ([x, sube, sobre]: V3): V3 =>
    cargada
      ? enElAtril(centro + x, 0.35 + TARJETA.alto / 2 + sube, TABLA.grueso + sobre)
      : [centro + x, 0.85 + (encima ? 0.6 : 0) + sobre, CENTRO_DE_TROZO - 2.2 - (encima ? 1.8 : 0) - sube];
  // Apoyadas, lo que se separa de frente no se nota: los bytes suben y la tarjeta y sus permisos bajan.
  const aparte: Readonly<Record<'tarjeta' | 'bytes' | 'permisos', V3>> = cargada
    ? { tarjeta: [0, 0.4, 2], bytes: [0, 1.6, 1.2], permisos: [0, 0.4, 3] }
    : { tarjeta: [0, alza, 0], bytes: [0, alza + 1.3, 0], permisos: [0, alza + 0.5, 0] };
  const giro: V3 = [cargada ? INCLINADO : 0, 0, 0];
  const turno = 0.5 + 0.08 * numero;
  return [
    {
      id,
      pieza,
      forma: 'caja',
      en: poner([0, 0, 0]),
      mide: [TARJETA.ancho, TARJETA.grueso, TARJETA.alto],
      giro,
      material: 'papel',
      tono: 0.3,
      aparte: aparte.tarjeta,
      turno,
    },
    ...losBytes(numero, dato, {
      reciente: numero === cargadas - 1,
      borrada: cargada && ceros && numero === DE_LOS_DATOS,
    }).map(({ en, impreso, ...resto }): Solido => ({
      ...resto,
      forma: 'caja',
      en: poner(en),
      giro,
      aparte: aparte.bytes,
      turno,
      ...(impreso === undefined ? {} : { impresos: [{ ...impreso, en: [0, 0], letra: 'codigo' as const }] }),
    })),
    {
      id: `${id}-permisos`,
      pieza,
      forma: 'caja',
      en: poner([0, PERMISOS_EN_TARJETA.centro, TARJETA.grueso]),
      mide: [3.9, 0.14, PERMISOS_EN_TARJETA.alto],
      giro,
      material: 'papel',
      tono: permisos.includes('w') ? -0.35 : 0,
      impresos: [{ texto: permisos, en: [0, 0], cuerpo: 1.4, letra: 'codigo' }],
      aparte: aparte.permisos,
      turno,
    },
    ...(cargada && !tapado
      ? [
          {
            id: `${id}-hilo`,
            pieza,
            forma: 'hilo' as const,
            en: [aLoLargo(dato.archivo + PAGINA / 2), SOBRE_LA_TIRA, TIRA.atras + 0.15] as const,
            hasta: [centro, 0.85, PIE_DEL_ATRIL.z + 0.55] as const,
            radio: 0.09,
            arco: 0.7,
            material: 'papel' as const,
            tono: -0.7,
          },
        ]
      : []),
  ];
}

export function montaje(estado: Estado): Montaje {
  return {
    metros: 0.01,
    pose: { mira: [-1.4, 1.4, 2.5], distancia: 56, grados: -9, altura: 42 },
    solidos: [
      ...ARCHIVO,
      ...HILOS,
      ...MEMORIA,
      ...PAGINAS.flatMap((dato, numero) => pagina(numero, dato, estado)),
    ],
  };
}
