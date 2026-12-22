/**
 * El archivo `mapa` y las páginas que salen de él, levantados en papel.
 *
 * El archivo es una tira tumbada delante, con cada trozo en su sitio. Detrás, de pie, hay una tarjeta por página
 * de memoria. Antes de cargarlas están tumbadas encima del trozo de archivo del que salen, y al cargarse se
 * levantan y se van a su dirección. Como las páginas 2 y 3 salen del mismo trozo, se ve a la segunda irse 4096
 * bytes más allá.
 *
 * Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. A lo largo de x todo está a escala, y una
 * unidad son 512 bytes. Cada unidad es un centímetro de papel.
 */
export const BYTES_DEL_ARCHIVO = 16_184;
const PAGINA = 4096;
const BYTES_POR_UNIDAD = 512;

export interface Estado {
  /** Cuántas páginas se han proyectado ya, de 0 a 5. */
  readonly cargadas: number;
  /** Si `mprotect` ha cerrado ya la página de las tablas. */
  readonly cerrada: boolean;
}

export const INICIAL: Estado = { cargadas: 5, cerrada: true };

type Punto = readonly [x: number, y: number, z: number];

interface Comun {
  readonly id: string;
  readonly pieza: string;
  readonly en: Punto;
  readonly giro?: Punto;
  readonly material: 'papel' | 'carton';
  readonly tono?: number;
  readonly luz?: number;
  readonly aparte?: Punto;
  readonly turno: number;
  readonly impresos?: readonly {
    readonly texto: string;
    readonly en: readonly [x: number, z: number];
    readonly cuerpo: number;
    readonly letra: 'codigo';
  }[];
}

/** Los dos tipos de sólido que usa esta lámina, con los nombres del motor. */
type Solido = Comun &
  (
    | { readonly forma: 'caja'; readonly mide: Punto }
    | { readonly forma: 'hilo'; readonly hasta: Punto; readonly radio: number; readonly arco: number }
  );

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
const BSS = { desde: 0x3010, hasta: 0x3018 };

const ANCHO_DE_LA_MEMORIA = (PAGINAS.length * PAGINA) / BYTES_POR_UNIDAD;
const FRENTE_DEL_ARCHIVO = 9.5;
const FONDO_DEL_ARCHIVO = 5;
const SITIO_DE_LA_MEMORIA = -4;
const ALTO_DE_TARJETA = 5;
/** Entre dos páginas seguidas no hay nada en la memoria. En el dibujo, una rendija para que se distingan. */
const RENDIJA = 0.3;
const APENAS = 0.12;

const aLoLargo = (bytes: number): number => bytes / BYTES_POR_UNIDAD - ANCHO_DE_LA_MEMORIA / 2;

function deLosBytes({ desde, hasta }: Pick<Trozo, 'desde' | 'hasta'>): { centro: number; ancho: number } {
  return { centro: (aLoLargo(desde) + aLoLargo(hasta)) / 2, ancho: (hasta - desde) / BYTES_POR_UNIDAD };
}

const ANCHO_QUE_SE_COGE = 1;

/** La tira del archivo. Los huecos entre trozos son huecos de verdad: ahí solo hay ceros de relleno. */
const ARCHIVO: readonly Solido[] = [
  {
    id: 'tira',
    pieza: 'archivo',
    forma: 'caja',
    en: [
      deLosBytes({ desde: 0, hasta: BYTES_DEL_ARCHIVO }).centro,
      0,
      FRENTE_DEL_ARCHIVO - FONDO_DEL_ARCHIVO / 2,
    ],
    mide: [BYTES_DEL_ARCHIVO / BYTES_POR_UNIDAD, 0.2, FONDO_DEL_ARCHIVO],
    material: 'carton',
    turno: 0,
  },
  ...TROZOS.flatMap(({ pieza, desde, hasta }, lugar): readonly Solido[] => {
    const { centro, ancho } = deLosBytes({ desde, hasta });
    const turno = 0.1 + (0.4 * lugar) / TROZOS.length;
    const id = pieza.replace('archivo/', 'trozo-');
    const aparte: Punto = [0, 1.4 + 0.5 * (lugar % 2), 0];
    const trozo: Extract<Solido, { forma: 'caja' }> = {
      id,
      pieza,
      forma: 'caja',
      en: [centro, 0.2, FRENTE_DEL_ARCHIVO - FONDO_DEL_ARCHIVO / 2],
      mide: [ancho, 0.3, FONDO_DEL_ARCHIVO - 0.6],
      material: 'papel' as const,
      tono: lugar % 2 === 0 ? 0.2 : -0.2,
      aparte,
      turno,
    };
    if (ancho > ANCHO_QUE_SE_COGE) return [trozo];
    // La cabecera y `.data` son a escala una raya. Una pestaña que sobresale por delante permite cogerlas.
    const pestana: Solido = {
      ...trozo,
      id: `${id}-pestaña`,
      en: [centro, 0.2, FRENTE_DEL_ARCHIVO + 0.5],
      mide: [0.9, 0.1, 1.4],
    };
    return [trozo, pestana];
  }),
];

/** Del índice de segmentos a los cuatro tramos que describe. */
const HILOS: readonly Solido[] = ['consulta', 'codigo', 'constantes', 'tablas'].flatMap((nombre) => {
  const indice = TROZOS.find(({ pieza }) => pieza === 'archivo/segmentos');
  const destino = TROZOS.find(({ pieza }) => pieza === `archivo/${nombre}`);
  if (indice === undefined || destino === undefined) return [];
  return [
    {
      id: `hilo-${nombre}`,
      pieza: 'archivo/segmentos',
      forma: 'hilo',
      en: [deLosBytes(indice).centro, 0.5, FRENTE_DEL_ARCHIVO - 1],
      hasta: [deLosBytes(destino).centro, 0.5, FRENTE_DEL_ARCHIVO - 1],
      radio: 0.05,
      arco: 0.12,
      material: 'papel' as const,
      turno: 0.15,
    },
  ];
});

const MEMORIA: Solido = {
  id: 'peana',
  pieza: 'memoria',
  forma: 'caja',
  en: [0, 0, SITIO_DE_LA_MEMORIA],
  mide: [ANCHO_DE_LA_MEMORIA + 1, 0.2, 2.4],
  material: 'carton',
  turno: 0.5,
};

/** Lo que va cogido a una tarjeta, medido desde el centro de su borde de abajo con la tarjeta de pie. */
interface EnLaTarjeta {
  readonly id: string;
  readonly pieza: string;
  readonly desde: Punto;
  readonly mide: Punto;
  readonly material: 'papel' | 'carton';
  readonly tono?: number;
  readonly luz?: number;
}

function deLaTarjeta(numero: number, { archivo }: Pagina, reciente: boolean): readonly EnLaTarjeta[] {
  const id = `pagina-${String(numero)}`;
  const pieza = `memoria/${id}`;
  const enLaPagina = (
    { desde, hasta }: Pick<Trozo, 'desde' | 'hasta'>,
    alto: number,
  ): Pick<EnLaTarjeta, 'desde' | 'mide'> => {
    const { centro, ancho } = deLosBytes({ desde, hasta });
    const medio = aLoLargo(archivo + PAGINA / 2);
    return {
      desde: [centro - medio, (ALTO_DE_TARJETA - alto) / 2, APENAS],
      mide: [ancho, alto, 0.1],
    };
  };
  // La última página se borra detrás de `.data`, así que lo que había en el archivo no aparece.
  const visibles = TROZOS.filter(
    ({ desde }) =>
      desde >= archivo && desde < archivo + PAGINA && (numero !== PAGINAS.length - 1 || desde < BSS.desde),
  );
  return [
    {
      id,
      pieza,
      desde: [0, 0, 0],
      mide: [PAGINA / BYTES_POR_UNIDAD - RENDIJA, ALTO_DE_TARJETA, 0.12],
      material: 'papel',
    },
    ...visibles.map((trozo, lugar) => ({
      id: `${id}-${trozo.pieza.replace('archivo/', '')}`,
      pieza,
      ...enLaPagina(trozo, ALTO_DE_TARJETA - 1.6),
      material: 'papel' as const,
      tono: lugar % 2 === 0 ? -0.3 : -0.55,
      luz: reciente ? 1 : 0,
    })),
    ...(numero === PAGINAS.length - 1
      ? [
          {
            id: `${id}-bss`,
            pieza: `${pieza}/bss`,
            ...enLaPagina(BSS, ALTO_DE_TARJETA - 0.8),
            material: 'papel' as const,
            tono: 0.6,
          },
        ]
      : []),
  ];
}

/** Una página, de pie en su dirección o tumbada sobre el trozo de archivo del que sale. */
function pagina(numero: number, dato: Pagina, { cargadas, cerrada }: Estado): readonly Solido[] {
  const cargada = numero < cargadas;
  const turno = 0.55 + 0.08 * numero;
  const aparte: Punto = [0, 0, -1.2];
  const pie: Punto = cargada
    ? [aLoLargo(dato.direccion + PAGINA / 2), 0.2, SITIO_DE_LA_MEMORIA]
    : [aLoLargo(dato.archivo + PAGINA / 2), 0.6 + 0.3 * numero, FRENTE_DEL_ARCHIVO];
  const poner = ([x, y, z]: Punto): Punto =>
    cargada ? [pie[0] + x, pie[1] + y, pie[2] + z] : [pie[0] + x, pie[1] + z, pie[2] - y];
  const permisos = cerrada && numero === DE_LAS_TABLAS ? 'r--' : dato.permisos;
  return [
    ...deLaTarjeta(numero, dato, numero === cargadas - 1).map(({ desde, ...resto }): Solido => ({
      ...resto,
      forma: 'caja',
      en: poner(desde),
      giro: [cargada ? 0 : -90, 0, 0],
      aparte,
      turno,
    })),
    {
      id: `pagina-${String(numero)}-permisos`,
      pieza: `memoria/pagina-${String(numero)}`,
      forma: 'caja',
      // Tumbadas, la 2 y la 3 están una encima de otra: la etiqueta de la de arriba asoma más.
      en: [pie[0], pie[1], pie[2] + (!cargada && numero === DE_LAS_TABLAS ? 3.2 : 1.6)],
      mide: [3.4, 0.12, 1.3],
      material: 'papel' as const,
      tono: permisos.includes('w') ? -0.4 : 0.3,
      impresos: [{ texto: permisos, en: [0, 0] as const, cuerpo: 0.9, letra: 'codigo' as const }],
      aparte,
      turno,
    },
  ];
}

export function montaje(estado: Estado) {
  return {
    metros: 0.01,
    pose: { mira: [0, 1, 2] as const, distancia: 58, grados: -14, altura: 38 },
    solidos: [
      ...ARCHIVO,
      ...HILOS,
      MEMORIA,
      ...PAGINAS.flatMap((dato, numero) => pagina(numero, dato, estado)),
    ],
  };
}
