/**
 * Tres cajas, una dentro de otra. La de fuera es la capa de líneas, dentro va la que convierte, y dentro de esa, el flujo
 * del archivo. Al fondo está el programa y delante, el sistema. Las peticiones van hacia delante y los datos, hacia atrás.
 *
 * Los bytes y las letras comparten columnas: la `ñ` ocupa las dos de sus bytes. El último byte del búfer es un 195 que no
 * tiene pareja, y su 177 está debajo, en el archivo, esperando a que se lea otro trozo.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const RECORRIDOS = {
  'pedir-una-linea': [
    'programa',
    'lineas/bufer',
    'letras/bufer',
    'archivo',
    'letras/codificacion',
    'programa',
  ],
  cerrar: ['cierre', 'letras', 'archivo', 'archivo/descriptor'],
} as const;
type Recorrido = keyof typeof RECORRIDOS;
type Tocada = (typeof RECORRIDOS)[Recorrido][number];

/** De fuera adentro, y cada una pide a la siguiente. */
const CAPAS = ['lineas', 'letras', 'archivo'] as const;
type Capa = (typeof CAPAS)[number];

export interface Estado {
  /** Los trozos que ya se han leído del archivo. */
  readonly leido: boolean;
  /** Si los bytes ya se han pasado a letras. */
  readonly convertido: boolean;
  /** Si el programa ya tiene su línea. Con ella salen sus letras del búfer. */
  readonly entregada: boolean;
  /** Quién le está pidiendo algo al siguiente: 0, el programa; 1, 2 y 3, las capas. */
  readonly pide: number | null;
  /** Cuántas capas se han cerrado, de fuera adentro, y si el descriptor ha vuelto al sistema. */
  readonly cerradas: number;
  readonly devuelto: boolean;
  readonly toca: Tocada | null;
}
const VACIO: Estado = {
  leido: false,
  convertido: false,
  entregada: false,
  pide: null,
  cerradas: 0,
  devuelto: false,
  toca: null,
};
/** Con la línea ya entregada. En reposo se ve además el camino entero de los datos. */
const LEIDA = { leido: true, convertido: true, entregada: true } as const;
export const REPOSO: Estado = { ...VACIO, ...LEIDA };
const HISTORIAS: Readonly<Record<Recorrido, readonly Partial<Estado>[]>> = {
  'pedir-una-linea': [
    { pide: 0 },
    { pide: 1 },
    { pide: 2 },
    { pide: 3, leido: true },
    { leido: true, convertido: true },
    LEIDA,
  ],
  cerrar: [
    { ...LEIDA, pide: 0, cerradas: 1 },
    { ...LEIDA, pide: 1, cerradas: 2 },
    { ...LEIDA, pide: 2, cerradas: 3 },
    { ...LEIDA, pide: 3, cerradas: 3, devuelto: true },
  ],
};
export const estadoDelPaso = ((nombre, paso) => {
  const recorrido = suRecorrido(RECORRIDOS, nombre);
  return {
    ...VACIO,
    ...suPaso(HISTORIAS[recorrido], paso),
    toca: suPaso(RECORRIDOS[recorrido], paso),
  };
}) satisfies EstadoDelPaso<Estado>;

/* ---- El texto ---- */

const LINEA = 'año';
const SALTO = '\n';
const TROZO = 8192;
/** Los bytes de cada letra, en UTF-8. */
const BYTES: readonly (readonly number[])[] = Array.from(LINEA + SALTO, (una) => [
  ...new TextEncoder().encode(una),
]);
const PRIMEROS = BYTES.flat();
const [PRINCIPIO, FINAL] = new TextEncoder().encode('ñ');
/** Un salto de línea no se puede dibujar, y se escribe como en el código. */
const comoSeVe = (una: string): string => (una === SALTO ? String.raw`\n` : una);

/* ---- La mesa ---- */

/** Media anchura de lo que hay dentro de la caja más pequeña. */
const MEDIA = 14.6;
const [SUELO, PARED, ALTO_DE_PARED] = [0.3, 0.35, 1];
const COLUMNA = 4.3;
const HUECO = 0.14;
/** Dónde está cada fila, de atrás adelante. */
const FILA = {
  programa: -12.9,
  nombreDeLineas: -8.6,
  letras: -5.85,
  codificacion: -2.55,
  bytes: 0.2,
  nombreDeLetras: 3.08,
  archivo: 6.35,
  sistema: 12.45,
} as const;
const HONDO = { fila: 3, nombre: 2.2 } as const;
/** El suelo de cada caja, sus paredes y lo que se aparta al despiezarlas. Se sacan hacia delante, una de otra. */
const CAJAS: Readonly<
  Record<
    Capa,
    { suelo: number; media: number; detras: number; delante: number; material: Material; aparte: V3 }
  >
> = {
  lineas: {
    suelo: 0,
    media: MEDIA + 1.75,
    detras: -10.2,
    delante: 9.45,
    material: 'aluminio',
    aparte: [0, 0, 0],
  },
  letras: {
    suelo: SUELO,
    media: MEDIA + 1.1,
    detras: -4.15,
    delante: 8.85,
    material: 'cobre',
    aparte: [0, 1.2, 3.2],
  },
  archivo: {
    suelo: 2 * SUELO,
    media: MEDIA + 0.45,
    detras: 4.45,
    delante: 8.25,
    material: 'silicio',
    aparte: [0, 2.4, 6.4],
  },
};
const encimaDe = (capa: Capa): number => CAJAS[capa].suelo + SUELO;
const conSuCapa = (capa: Capa): Mas => ({ aparte: CAJAS[capa].aparte });

/** Una caja sin tapa. */
function cajon(capa: Capa, luz: number): readonly Solido[] {
  const { suelo, media, detras, delante, material } = CAJAS[capa];
  const [z, fondo] = [(detras + delante) / 2, delante - detras];
  const mas: Mas = { luz, ...conSuCapa(capa) };
  return [
    caja(`${capa}/fondo`, capa, [0, suelo, z], [2 * media, SUELO, fondo], material, mas),
    ...[-1, 1].flatMap((lado) => [
      caja(
        `${capa}/costado/${String(lado)}`,
        capa,
        [lado * (media - PARED / 2), suelo, z],
        [PARED, ALTO_DE_PARED, fondo],
        material,
        mas,
      ),
      caja(
        `${capa}/frente/${String(lado)}`,
        capa,
        [0, suelo, z + lado * (fondo / 2 - PARED / 2)],
        [2 * media, ALTO_DE_PARED, PARED],
        material,
        mas,
      ),
    ]),
  ];
}

/** Lo que va de una columna a otra de una fila, en una caja. */
function celda(
  id: string,
  pieza: string,
  capa: Capa,
  { desde, hasta, z, alto = 0.7 }: { desde: number; hasta: number; z: number; alto?: number },
  material: Material,
  { texto = '', cuerpo = CUERPO, ...mas }: Mas & { texto?: string; cuerpo?: number } = {},
): Solido {
  return caja(
    id,
    pieza,
    [(desde + hasta) / 2, encimaDe(capa), z],
    [hasta - desde - HUECO, alto, HONDO.fila],
    material,
    { ...conSuCapa(capa), ...mas, impresos: texto === '' ? [] : [letra(texto, cuerpo, [0, -0.2])] },
  );
}

const CUERPO = 2.15;
const NOMBRE = 1.9;
const CLASES: Readonly<Record<Capa, string>> = {
  lineas: 'BufferedReader',
  letras: 'InputStreamReader',
  archivo: 'FileInputStream',
};
const estaCerrada = (capa: Capa, { cerradas }: Estado): boolean => CAPAS.indexOf(capa) < cerradas;
/** El letrero de una caja, a la derecha. Al cerrarla se le da la vuelta. */
function letrero(capa: Capa, z: number, estado: Estado): Solido {
  const cerrada = estaCerrada(capa, estado);
  const ancho = CLASES[capa].length * 0.62 * NOMBRE + 0.6;
  return caja(
    `${capa}/nombre`,
    capa,
    [MEDIA - ancho / 2, encimaDe(capa), z],
    [ancho, 0.5, capa === 'archivo' ? HONDO.fila - 0.4 : HONDO.nombre],
    cerrada ? 'resina' : 'papel',
    {
      ...conSuCapa(capa),
      impresos: [
        cerrada
          ? letra('cerrado', NOMBRE, [0, 0], { letra: 'interfaz', tinta: 'claro' })
          : letra(CLASES[capa], NOMBRE),
      ],
    },
  );
}

/* ---- La capa de líneas ---- */

/** Dónde empieza cada letra, contando en bytes. */
const COLUMNAS = BYTES.map((suyos, i) => ({
  desde: BYTES.slice(0, i).reduce((van, otros) => van + otros.length, 0),
  cuantas: suyos.length,
}));
const enX = (columna: number): number => -MEDIA + columna * COLUMNA;

function lineas(estado: Estado): readonly Solido[] {
  const { toca, entregada } = estado;
  const luz = toca === 'lineas/bufer' ? 1 : 0;
  const convertido = estado.convertido && !estaCerrada('lineas', estado);
  const enReposo = toca === null;
  // Al entregar la línea, sus letras salen del búfer.
  const quedan = convertido && (enReposo || !entregada);
  return [
    ...cajon('lineas', 0),
    letrero('lineas', FILA.nombreDeLineas, estado),
    ...Array.from(LINEA + SALTO, (una, i) => {
      const { desde = 0, cuantas = 0 } = COLUMNAS[i] ?? {};
      return celda(
        `lineas/bufer/${String(i)}`,
        'lineas/bufer',
        'lineas',
        { desde: enX(desde), hasta: enX(desde + cuantas), z: FILA.letras },
        quedan ? 'oro' : 'papel',
        { luz, texto: quedan ? comoSeVe(una) : '' },
      );
    }),
    celda(
      'lineas/bufer/resto',
      'lineas/bufer',
      'lineas',
      { desde: enX(PRIMEROS.length), hasta: MEDIA, z: FILA.letras },
      convertido ? 'oro' : 'papel',
      { luz, texto: convertido ? '…' : '' },
    ),
  ];
}

/* ---- La que convierte ---- */

function letras(estado: Estado): readonly Solido[] {
  const { toca } = estado;
  // Al cerrar una capa se pierde lo que tuviera guardado.
  const leido = estado.leido && !estaCerrada('letras', estado);
  const convertido = estado.convertido && !estaCerrada('lineas', estado);
  const luz = toca === 'letras/bufer' ? 1 : 0;
  const viva = toca === 'letras/codificacion' ? 1 : 0;
  const arriba = encimaDe('letras') + 0.7;
  const byte = (columna: number, valor: number): Solido =>
    celda(
      `letras/bufer/${String(columna)}`,
      'letras/bufer',
      'letras',
      { desde: enX(columna), hasta: enX(columna + 1), z: FILA.bytes },
      'papel',
      { luz, texto: leido ? String(valor) : '' },
    );
  return [
    ...cajon('letras', toca === 'letras' ? 1 : 0),
    letrero('letras', FILA.nombreDeLetras, estado),
    caja(
      'letras/codificacion',
      'letras/codificacion',
      [0, encimaDe('letras'), FILA.codificacion],
      [2 * MEDIA, 0.5, HONDO.nombre],
      'resina',
      {
        ...conSuCapa('letras'),
        luz: viva,
        impresos: [letra('UTF-8', CUERPO, [MEDIA - 4.2, 0], { tinta: 'claro' })],
      },
    ),
    ...PRIMEROS.map((valor, columna) => byte(columna, valor)),
    celda(
      'letras/bufer/resto',
      'letras/bufer',
      'letras',
      { desde: enX(PRIMEROS.length), hasta: MEDIA - COLUMNA, z: FILA.bytes },
      'papel',
      { luz, texto: leido ? '…' : '' },
    ),
    celda(
      'letras/bufer/mitad',
      'letras/bufer/mitad',
      'letras',
      { desde: MEDIA - COLUMNA, hasta: MEDIA, z: FILA.bytes },
      'electrodo',
      { luz, texto: leido ? String(PRINCIPIO) : '' },
    ),
    // Por aquí entra el trozo entero, que son los 8192 bytes a la vez.
    caja(
      'letras/bufer/borde',
      'letras/bufer',
      [0, encimaDe('letras'), ENTRADA],
      [2 * MEDIA, 0.45, 0.26],
      'cobre',
      { ...conSuCapa('letras'), luz: Math.max(luz, toca === 'archivo' && leido ? 1 : 0) },
    ),
    // De cada byte sale un hilo a su letra. Los dos de la ñ acaban en la misma.
    ...COLUMNAS.flatMap(({ desde, cuantas }) =>
      Array.from({ length: cuantas }, (_, i) => {
        const [x, medio] = [enX(desde + i + 0.5), enX(desde + cuantas / 2)];
        return flecha(
          `letras/convierte/${String(desde + i)}`,
          'letras/codificacion',
          [x, convertido ? arriba : arriba - 0.4, FILA.bytes - HONDO.fila / 2 + 0.25],
          [medio + (x - medio) * 0.45, encimaDe('lineas') + 0.7 + 0.15, FILA.letras + HONDO.fila / 2 - 0.3],
          { radio: 0.13, arco: 0.5, tendida: convertido },
          { ...conSuCapa('letras'), luz: viva },
        );
      }).flat(),
    ),
  ];
}

/* ---- El flujo del archivo y el sistema ---- */

const FICHA: V3 = [3.4, 0.9, 2.5];
/** El borde de delante del búfer de bytes, y la columna por la que sube el trozo. */
const ENTRADA = FILA.bytes + HONDO.fila / 2 + 0.13;
const SUBIDA = enX(1);
/** El número con el que el sistema conoce el archivo. En el ejemplo del capítulo había cinco abiertos, del 0 al 4. */
const NUMERO = 5;

function archivo(estado: Estado): readonly Solido[] {
  const { toca, devuelto } = estado;
  const luz = toca === 'archivo' ? 1 : 0;
  const alza = encimaDe('archivo');
  const llega = estado.leido && estado.cerradas === 0;
  return [
    ...cajon('archivo', luz),
    letrero('archivo', FILA.archivo, estado),
    caja(
      'archivo/descriptor',
      'archivo/descriptor',
      [DEL_DESCRIPTOR, devuelto ? 0.62 : alza, devuelto ? FILA.sistema : FILA.archivo],
      FICHA,
      'cobre',
      {
        aparte: devuelto ? CAJAS.archivo.aparte : [0, 3.4, 6.4],
        luz: toca === 'archivo/descriptor' ? 1 : 0,
        impresos: [letra(String(NUMERO), CUERPO)],
      },
    ),
    // El trozo pasa del sistema al búfer sin quedarse aquí. Son dos tramos para que cada caja se lleve el suyo.
    ...flecha(
      'archivo/trozo',
      'archivo',
      [SUBIDA, llega ? 0.5 : 0.2, FILA.sistema - 1.3],
      [SUBIDA, alza + 0.3, FILA.archivo + 0.3],
      { radio: 0.22, arco: 1.6, tendida: llega },
      { ...conSuCapa('archivo'), luz },
    ),
    ...flecha(
      'archivo/entrega',
      'archivo',
      [SUBIDA, llega ? alza + 0.3 : alza - 0.1, FILA.archivo + 0.3],
      [SUBIDA, encimaDe('letras') + 0.65, ENTRADA],
      { radio: 0.22, arco: 1, tendida: llega },
      { ...conSuCapa('letras'), luz },
    ),
  ];
}

/** El sistema guarda el número justo delante de donde lo tiene la capa. */
const DEL_DESCRIPTOR = -MEDIA + 1.9;

function sistema(estado: Estado): readonly Solido[] {
  const { toca, leido, devuelto } = estado;
  const z = FILA.sistema;
  // Con su flujo, para que los hilos que los unen sigan enchufados.
  const mas = conSuCapa('archivo');
  // La otra mitad de la `ñ`, mientras en el búfer esté la primera.
  const pareja = leido && !estaCerrada('letras', estado);
  const porDonde = `va por el byte ${String(leido ? TROZO : 0)}`;
  const escrito = (texto: string, x: number): Impreso => letra(texto, 1.6, [x, 0], { letra: 'interfaz' });
  return [
    caja('sistema', 'sistema', [0, 0, z], [2 * MEDIA + 3.5, 0.5, 3.5], 'carton', {
      ...mas,
      impresos: [devuelto ? escrito('libre', -7) : escrito(porDonde, -0.4)],
    }),
    // El hueco del número, y el byte por el que empezará el trozo siguiente.
    caja('sistema/sitio', 'sistema', [DEL_DESCRIPTOR, 0.5, z], [3.9, 0.12, 2.9], 'papel', mas),
    ...(devuelto
      ? []
      : [
          caja(
            pareja ? 'letras/bufer/mitad/pareja' : 'sistema/siguiente',
            pareja ? 'letras/bufer/mitad' : 'sistema',
            [MEDIA - COLUMNA / 2, 0.5, z],
            [COLUMNA - HUECO, 0.5, 2.4],
            pareja ? 'electrodo' : 'papel',
            { ...mas, impresos: [letra(String(leido ? FINAL : PRIMEROS[0]), CUERPO)] },
          ),
        ]),
    ...flecha(
      'archivo/descriptor/a-su-sitio',
      'archivo/descriptor',
      [DEL_DESCRIPTOR, encimaDe('archivo') + (devuelto ? 0.1 : 0.9), FILA.archivo + 1],
      [DEL_DESCRIPTOR, 0.95, z - 0.6],
      { radio: 0.2, arco: 1.6, tendida: !devuelto },
      { luz: toca === 'archivo/descriptor' ? 1 : 0, aparte: CAJAS.archivo.aparte },
    ),
  ];
}

/* ---- El programa y las peticiones ---- */

const GROSOR = 0.9;
function programa(estado: Estado): readonly Solido[] {
  const { toca, entregada, pide, cerradas } = estado;
  const z = FILA.programa;
  const mas: Mas = { aparte: [0, 0, -1.5] };
  const sale = entregada && cerradas === 0;
  const llama = toca === 'programa' && pide === 0 ? 1 : 0;
  const recibe = toca === 'programa' && entregada ? 1 : 0;
  return [
    caja('programa/pide', 'programa', [0.1, 0, z], [13.8, GROSOR, 3.4], 'oxido', {
      ...mas,
      luz: llama,
      impresos: [letra('readLine()', 2.05)],
    }),
    caja('cierre', 'cierre', [12.1, 0, z], [9.7, GROSOR, 3.4], 'oxido', {
      ...mas,
      luz: toca === 'cierre' ? 1 : 0,
      impresos: [letra('close()', 2.05)],
    }),
    caja('programa/linea', 'programa', [-11.8, 0, z], [9.5, 0.4, 3.4], 'papel', {
      ...mas,
      luz: recibe,
      impresos: entregada ? [letra(`"${LINEA}"`, 2.2, [0, -0.4])] : [],
    }),
    ...flecha(
      'lineas/entrega',
      'lineas',
      [enX(1), encimaDe('lineas') + (sale ? 0.7 : 0.2), FILA.letras - HONDO.fila / 2 + 0.25],
      [enX(1), 0.4 + 0.2, z + 1.4],
      { radio: 0.2, arco: 1.4, tendida: sale },
      { luz: recibe, aparte: [0, 0, -0.75] },
    ),
  ];
}

/** Las peticiones, por la derecha. Cada una pide a la de dentro, y la última, al sistema. */
function peticiones({ pide, cerradas }: Estado): readonly Solido[] {
  const x = MEDIA - 0.7;
  /** Lo más alto de la pared de atrás de una caja, que es a quien se le pide. */
  const alBorde = (capa: Capa, enSuX: number): V3 => {
    const { suelo, detras } = CAJAS[capa];
    return [enSuX, suelo + ALTO_DE_PARED + 0.35, detras + PARED / 2];
  };
  const delPrograma = cerradas > 0 ? 12.1 : 0.1;
  const puntos: readonly (readonly [string, V3, V3])[] = [
    ['programa', [delPrograma, GROSOR, FILA.programa + 1.5], alBorde('lineas', delPrograma)],
    ['lineas', [x, encimaDe('lineas') + 0.7, FILA.letras + 1.1], alBorde('letras', x)],
    ['letras', [x, encimaDe('letras') + 0.7, FILA.bytes + 1.1], alBorde('archivo', x)],
    ['archivo', [x, encimaDe('archivo') + 0.5, FILA.archivo + 0.9], [x, 0.9, FILA.sistema - 1.4]],
  ];
  return puntos.flatMap(([quien, de, a], i) => {
    const tendida = pide === i;
    return flecha(
      `pide/${quien}`,
      quien === 'programa' && cerradas > 0 ? 'cierre' : quien,
      [de[0], tendida ? de[1] : 0.2, de[2]],
      a,
      { radio: 0.22, arco: 1.1, tendida, material: 'oxido' },
      { luz: tendida ? 1 : 0 },
    );
  });
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...programa(estado),
  ...lineas(estado),
  ...letras(estado),
  ...archivo(estado),
  ...sistema(estado),
  ...peticiones(estado),
];

const { pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 52 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
