/**
 * Las piezas de papel con las que se montan los tres ordenadores: las tarjetas, sus paredes, el dibujo de cada servicio,
 * las banderas de los turnos, las páginas de memoria y los hilos. Aquí no se sabe en qué paso está cada caso.
 *
 * Ejes: x a la derecha, y hacia arriba, z hacia quien mira. Dentro de cada isla se cuenta desde su centro.
 */
import { cuaternion, girar } from '#dominio/montaje/algebra.ts';
import type { Impreso, Material, Solido, V3 } from '#dominio/montaje/montaje.ts';

/* ---- Medidas ---- */

export const ISLA_X = { mono: -19.6, micro: 0, exo: 19.6 } as const;
export type Diseno = keyof typeof ISLA_X;
export const ISLA = { ancho: 18, fondo: 29.4, alto: 0.5 } as const;
export const ORO = 0.3;
export const EN_EL_ORO = ISLA.alto + ORO;
export const EN_SU_CAJA = ISLA.alto + 0.2;

/** Lo que está unido por un hilo sube lo mismo al separarse, para que ninguno se suelte. */
const VUELO = 3.4;
export const JUNTO: V3 = [0, VUELO, 0];
/** Lo que va encima de una tarjeta sube solo un poco más, para no tapar el nombre de la que tiene detrás. */
export const ENCIMA: V3 = [0, VUELO + 0.6, 0.3];
const PAREDES: V3 = [0, 1.5, 0];
/** Lo que está escondido no sale al separarse las piezas. */
export const EN_SU_SITIO: V3 = [0, 0, 0];
/** Lo que va suelto encima de una tarjeta. */
export const SUELTO = { aparte: ENCIMA, turno: 0.25 } as const;

/** Una tarjeta en su sitio: su centro y lo que mide. El alto de su cara es donde se apoya lo demás. */
export interface Sitio {
  readonly x: number;
  readonly z: number;
  readonly ancho: number;
  readonly fondo: number;
  readonly base: number;
  readonly alto: number;
}
export const sitio = (
  isla: Diseno,
  x: number,
  z: number,
  ancho: number,
  fondo: number,
  base: number,
  alto = 0.8,
): Sitio => ({ x: ISLA_X[isla] + x, z, ancho, fondo, base, alto });

export const cara = ({ base, alto }: Sitio): number => base + alto;
/** Un punto encima de una tarjeta, contando desde su centro. */
export const sobre = (donde: Sitio, dx = 0, dz = 0, dy = 0): V3 => [
  donde.x + dx,
  cara(donde) + dy,
  donde.z + dz,
];
/** El centro de una tarjeta por dentro, donde se guarda lo que todavía no se ve. */
export const dentroDe = ({ x, z, base }: Sitio): V3 => [x, base + 0.1, z];
export const enLaEsquina = (donde: Sitio): V3 => sobre(donde, donde.ancho / 2 - 1, -donde.fondo / 2 + 1);

/* ---- Papel, cajas e hilos ---- */

type Resto = Partial<
  Pick<Solido, 'tono' | 'luz' | 'aparte' | 'turno' | 'giro' | 'impresos' | 'copias' | 'canto'>
>;
export type Pieza = string | undefined;
const deQuien = (pieza: Pieza) => (pieza === undefined ? {} : { pieza });
const solido =
  (forma: 'caja' | 'cilindro' | 'esfera') =>
  (id: string, pieza: Pieza, en: V3, mide: V3, material: Material, resto: Resto = {}): Solido => ({
    id,
    ...deQuien(pieza),
    forma,
    en,
    mide,
    material,
    ...resto,
  });
export const caja = solido('caja');
export const cilindro = solido('cilindro');
export const esfera = solido('esfera');

const GRUESO = 0.25;
/** Las paredes que separan una memoria de las demás. La de delante es baja, para que se lea lo que hay dentro. */
export const paredes = (
  id: string,
  pieza: Pieza,
  { x, z, ancho, fondo }: Sitio,
  base: number,
  alto: number,
  { delante = 0.95, material = 'papel' }: { readonly delante?: number; readonly material?: Material } = {},
): readonly Solido[] => {
  const [medio, hondo] = [ancho / 2 + GRUESO, fondo / 2 + GRUESO];
  const resto = { tono: 0.2, aparte: PAREDES, turno: 0.7 } as const;
  return [
    ...([-1, 1] as const).map((lado) =>
      caja(
        `${id}-${lado < 0 ? 'izquierda' : 'derecha'}`,
        pieza,
        [x + lado * medio, base, z],
        [GRUESO, alto, 2 * hondo + GRUESO],
        material,
        resto,
      ),
    ),
    caja(`${id}-detras`, pieza, [x, base, z - hondo], [2 * medio - GRUESO, alto, GRUESO], material, resto),
    caja(
      `${id}-delante`,
      pieza,
      [x, base, z + hondo],
      [2 * medio - GRUESO, delante, GRUESO],
      material,
      resto,
    ),
  ];
};

export type Tramo = readonly [en: V3, hasta: V3];
export const hilo = (
  id: string,
  pieza: Pieza,
  [en, hasta]: Tramo,
  arco: number,
  encendido: boolean,
  resto: Partial<Pick<Solido, 'luz' | 'aparte' | 'turno'>> & { readonly radio?: number } = {},
): Solido => ({
  id,
  ...deQuien(pieza),
  forma: 'hilo',
  en,
  hasta,
  radio: encendido ? 0.15 : 0.1,
  arco,
  material: 'cobre',
  luz: encendido ? 0.9 : 0,
  aparte: JUNTO,
  turno: 0.4,
  ...resto,
});

const bajo = ([x, y, z]: V3, cuanto: number): V3 => [x, y - cuanto, z];
/** Un hilo que solo se ve cuando está tendido. Hasta entonces está recogido debajo de donde empieza. */
export const hiloQueSale = (
  id: string,
  pieza: Pieza,
  tramo: Tramo | null,
  desde: V3,
  arco: number,
  resto: Parameters<typeof hilo>[5] = {},
): Solido =>
  tramo === null
    ? hilo(id, pieza, [bajo(desde, 0.5), bajo(desde, 0.49)], 0, false, { radio: 0.05 })
    : hilo(id, pieza, tramo, arco, true, resto);

export const letra = (
  texto: string,
  cuerpo: number,
  en: Impreso['en'],
  tinta: Impreso['tinta'] = 'tinta',
): Impreso => ({ texto, en, cuerpo, tinta, letra: 'interfaz' });

export const tarjeta = (
  id: string,
  pieza: Pieza,
  donde: Sitio,
  texto: string,
  cuerpo: number,
  resto: Resto & { readonly dz?: number; readonly dx?: number } = {},
): Solido => {
  const { dz = donde.fondo / 2 - 0.35 - cuerpo / 2, dx = 0, ...lo } = resto;
  return caja(id, pieza, [donde.x, donde.base, donde.z], [donde.ancho, donde.alto, donde.fondo], 'carton', {
    tono: 0.25,
    aparte: JUNTO,
    turno: 0.5,
    impresos: [letra(texto, cuerpo, [dx, dz])],
    ...lo,
  });
};

/* ---- El dibujo de cada servicio ---- */

/** El cuerpo de los nombres que hay que poder leer con la lámina entera a la vista. */
export const NOMBRE = 1.5;

type Dibujo = 'archivos' | 'memoria' | 'red' | 'controlador' | 'programa';

/** Lo que lleva encima la tarjeta de cada servicio. El mismo en las tres islas. */
export function dibujo(cual: Dibujo, id: string, pieza: Pieza, [x, y, z]: V3): readonly Solido[] {
  switch (cual) {
    case 'archivos':
      // Tres carpetas de pie, cada una con su pestaña.
      return [0, 1, 2].flatMap((i): readonly Solido[] => [
        caja(`${id}-carpeta-${String(i)}`, pieza, [x, y, z - 0.5 + i * 0.5], [3, 1.1, 0.18], 'papel', {
          tono: 0.3 - i * 0.15,
          ...SUELTO,
        }),
        caja(
          `${id}-pestana-${String(i)}`,
          pieza,
          [x - 0.95 + i * 0.95, y + 1.1, z - 0.5 + i * 0.5],
          [0.9, 0.35, 0.18],
          'cobre',
          SUELTO,
        ),
      ]);
    case 'memoria':
      return [
        caja(`${id}-chip`, pieza, [x, y + 0.12, z], [3, 0.4, 1.5], 'silicio', SUELTO),
        caja(`${id}-patas`, pieza, [x - 1.2, y, z - 0.95], [0.22, 0.3, 0.4], 'oro', {
          copias: { cuantas: [7, 1, 2], paso: [0.4, 0, 1.9] },
          ...SUELTO,
        }),
      ];
    case 'red':
      return [
        ...[-1.4, 0, 1.4].map((dx, i) =>
          cilindro(
            `${id}-poste-${String(i)}`,
            pieza,
            [x + dx, y, z],
            [0.26, i === 1 ? 1.7 : 1.1, 0.26],
            'cobre',
            SUELTO,
          ),
        ),
        ...[-1.4, 1.4].map((dx, i): Solido =>
          hilo(
            `${id}-cable-${String(i)}`,
            pieza,
            [
              [x + dx, y + 1.1, z],
              [x, y + 1.7, z],
            ],
            -0.35,
            false,
            { radio: 0.07, ...SUELTO },
          ),
        ),
      ];
    case 'controlador':
      // Un mando con su palanca.
      return [
        cilindro(`${id}-mando`, pieza, [x - 0.5, y, z], [1.8, 0.5, 1.8], 'laca', SUELTO),
        hilo(
          `${id}-palanca`,
          pieza,
          [
            [x - 0.5, y + 0.4, z],
            [x + 0.5, y + 1.6, z - 0.3],
          ],
          0,
          false,
          { radio: 0.13, ...SUELTO },
        ),
        esfera(`${id}-pomo`, pieza, [x + 0.5, y + 1.4, z - 0.3], [0.6, 0.6, 0.6], 'cobre', SUELTO),
        ...[0, 1].map((i) =>
          cilindro(
            `${id}-boton-${String(i)}`,
            pieza,
            [x + 1.5, y, z - 0.4 + i * 0.9],
            [0.55, 0.3, 0.55],
            i === 0 ? 'oro' : 'cobre',
            SUELTO,
          ),
        ),
      ];
    case 'programa':
      return [2.9, 2, 2.6].map((largo, i) =>
        caja(
          `${id}-linea-${String(i)}`,
          pieza,
          [x - (2.9 - largo) / 2 + (i === 1 ? 0.5 : 0), y, z - 0.75 + i * 0.7],
          [largo, 0.14, 0.34],
          'laca',
          SUELTO,
        ),
      );
  }
}

/** Un servicio en su tarjeta: el nombre delante y el dibujo detrás. */
export const servicio = (
  id: string,
  pieza: Pieza,
  donde: Sitio,
  cual: Dibujo,
  texto: string,
  cuerpo = NOMBRE,
  resto: Parameters<typeof tarjeta>[5] = {},
): readonly Solido[] => [
  tarjeta(`tarjeta-${id}`, pieza, donde, texto, cuerpo, resto),
  ...dibujo(cual, id, pieza, sobre(donde, 0, -donde.fondo / 2 + 1.2)),
];

/** Tumba un grupo entero sobre un punto, sin descolocar lo que lleva encima. */
export function tumbar(
  solidos: readonly Solido[],
  pivote: V3,
  giro: V3,
  corrido: V3 = [0, 0, 0],
): readonly Solido[] {
  const q = cuaternion(giro);
  const mover = ([x, y, z]: V3): V3 => {
    const [a, b, c] = girar([x - pivote[0], y - pivote[1], z - pivote[2]], q);
    return [pivote[0] + a + corrido[0], pivote[1] + b + corrido[1], pivote[2] + c + corrido[2]];
  };
  return solidos.map((uno) =>
    uno.forma === 'hilo'
      ? { ...uno, en: mover(uno.en), hasta: mover(uno.hasta) }
      : { ...uno, en: mover(uno.en), giro },
  );
}
export const pieDe = ({ x, z, ancho, base }: Sitio): V3 => [x - ancho / 2, base, z];

/* ---- Lo que cambia de un paso a otro ---- */

/** Quien tiene el procesador lleva la bandera arriba. Las de los demás están recogidas al pie de su palo. */
export const bandera = (
  id: string,
  pieza: Pieza,
  [x, y, z]: V3,
  arriba: boolean,
  resto: Resto = SUELTO,
): readonly Solido[] => [
  cilindro(`palo-${id}`, pieza, [x, y, z], [0.16, 2.6, 0.16], 'cobre', resto),
  caja(
    `bandera-${id}`,
    pieza,
    arriba ? [x + 0.73, y + 1.7, z] : [x + 0.33, y, z],
    arriba ? [1.3, 0.8, 0.12] : [0.5, 0.35, 0.3],
    'laca',
    resto,
  ),
];
/** En la esquina de detrás a la izquierda, que es donde no hay nada escrito. */
export const enElMastil = (donde: Sitio): V3 =>
  sobre(donde, -donde.ancho / 2 + 0.35, -donde.fondo / 2 + 0.35);

export const PAGINA = { ancho: 1.35, alto: 0.25, fondo: 1.3, paso: 1.6 } as const;
/** Una fila de casillas en la tarjeta de un programa, contadas desde su centro. */
export interface Fila {
  readonly donde: Sitio;
  readonly cuantas: number;
  readonly dx: number;
  readonly dz: number;
}
export const enLaCasilla = ({ donde, cuantas, dx, dz }: Fila, cual: number, dy = 0): V3 =>
  sobre(donde, dx + (cual - (cuantas - 1) / 2) * PAGINA.paso, dz, 0.05 + dy);
/** El hueco de cada página. Vacío es un cuadro oscuro. */
export const casillas = (id: string, pieza: Pieza, fila: Fila): Solido => {
  const [x, y, z] = enLaCasilla(fila, 0, -0.05);
  return caja(id, pieza, [x, y, z], [PAGINA.ancho + 0.1, 0.05, PAGINA.fondo + 0.1], 'plastico', {
    copias: { cuantas: [fila.cuantas, 1, 1], paso: [PAGINA.paso, 0, 0] },
    aparte: JUNTO,
    turno: 0.5,
  });
};
export const pagina = (id: string, pieza: Pieza, en: V3, texto = '', resto: Resto = {}): Solido =>
  caja(id, pieza, en, [PAGINA.ancho, PAGINA.alto, PAGINA.fondo], 'silicio', {
    tono: 0.15,
    aparte: JUNTO,
    turno: 0.5,
    impresos: texto === '' ? [] : [letra(texto, texto.length > 1 ? 0.62 : 0.85, [0, 0], 'claro')],
    ...resto,
  });

/** Lo que se cierra, con su letrero. Hasta entonces está plegado dentro de la isla. */
export const tapa = (
  id: string,
  pieza: Pieza,
  puesta: boolean,
  en: V3,
  [ancho, fondo]: readonly [number, number],
  texto: string,
): Solido =>
  caja(id, pieza, puesta ? en : [en[0], 0.1, en[2]], puesta ? [ancho, 0.4, fondo] : [2, 0.2, 1], 'papel', {
    aparte: puesta ? ENCIMA : EN_SU_SITIO,
    turno: 0.2,
    impresos: puesta ? [letra(texto, 1.7, [0, 0], 'claro')] : [],
  });

/** Un letrero que aparece encima de una tarjeta. Mientras no hace falta está guardado dentro de ella. */
export const cartel = (
  id: string,
  pieza: Pieza,
  puesto: boolean,
  {
    en,
    guardado,
    ancho,
    cuerpo = 0.95,
  }: { readonly en: V3; readonly guardado: V3; readonly ancho: number; readonly cuerpo?: number },
  texto: string,
): Solido =>
  caja(id, pieza, puesto ? en : guardado, puesto ? [ancho, 0.22, 1.2] : [0.6, 0.1, 0.4], 'laca', {
    aparte: puesto ? ENCIMA : JUNTO,
    turno: puesto ? 0.2 : 0.5,
    impresos: puesto ? [letra(texto, cuerpo, [0, 0], 'claro')] : [],
  });

/** Lo que se escribe donde no se debe. Hasta entonces está escondido, y al separarse las piezas tampoco asoma. */
export const mancha = (id: string, pieza: Pieza, en: V3, ancho: number, aparte: V3): Solido =>
  cilindro(id, pieza, en, [ancho, 0.12, ancho * 0.8], 'laca', { tono: -0.5, turno: 0.25, aparte });

/** La petición, y el permiso que se pone al pisar el oro. */
export function peticion(cual: Diseno, [x, y, z]: V3, conPermiso: boolean): readonly Solido[] {
  return [
    cilindro(
      `${cual}-permiso`,
      undefined,
      [x, conPermiso ? y : 0.55, z],
      conPermiso ? [2.2, 0.16, 2.2] : [1, 0.1, 1],
      'oro',
      { luz: conPermiso ? 0.4 : 0, aparte: JUNTO, turno: 0.4 },
    ),
    esfera(`${cual}-peticion`, undefined, [x, y + 0.1, z], [1.4, 1.4, 1.4], 'dato', {
      luz: 1,
      aparte: JUNTO,
      turno: 0.4,
    }),
  ];
}

/* ---- El disco ---- */

const DISCO_Z = -11.8;
export const placaDelDisco = (isla: Diseno): Sitio => sitio(isla, 3.6, DISCO_Z, 9.6, 5, ISLA.alto, 0.5);

const BLOQUES = { columnas: 8, paso: 1.08, lado: 0.92, alto: 0.34 } as const;
/** De quién es cada bloque: de tu programa, del otro o de nadie. */
export const REPARTO = 'ttootot-' + 'o-ttoot-';
/** Lo que no es de nadie es oscuro, como los huecos de la memoria. */
export const colorDe = (dueno: string | undefined): Material =>
  dueno === 't' ? 'papel' : dueno === 'o' ? 'cobre' : 'plastico';
export const tintaSobre = (dueno: string | undefined): Impreso['tinta'] =>
  colorDe(dueno) === 'plastico' ? 'claro' : 'tinta';
/** Una página con el color de su dueño y su número encima. */
export const paginaDe = (dueno: string, id: string, pieza: Pieza, en: V3, texto: string): Solido => ({
  ...pagina(id, pieza, en),
  material: colorDe(dueno),
  tono: 0.2,
  impresos: [letra(texto, 0.85, [0, 0], tintaSobre(dueno))],
});

/** Los dieciséis bloques van en dos filas de ocho: a qué distancia del centro cae cada uno. */
export const enLaCuadricula = (i: number): readonly [dx: number, fila: number] => [
  ((i % BLOQUES.columnas) - (BLOQUES.columnas - 1) / 2) * BLOQUES.paso,
  Math.floor(i / BLOQUES.columnas),
];
export const enElDisco = (isla: Diseno, i: number, dy = 0): V3 => {
  const [dx, fila] = enLaCuadricula(i);
  return sobre(placaDelDisco(isla), dx, fila * BLOQUES.paso + 0.35, dy);
};

/** Un bloque copiado del disco. Hasta que se lee está dentro del que se copia. */
export const copiaDelBloque = (isla: Diseno, pieza: Pieza, cual: number, donde: V3 | null): Solido =>
  caja(
    `${isla}-copia`,
    donde === null ? `${isla}-aparato` : pieza,
    donde ?? enElDisco(isla, cual, 0.02),
    donde === null ? [0.8, 0.28, 0.8] : [BLOQUES.lado, BLOQUES.alto, BLOQUES.lado],
    'papel',
    {
      luz: donde === null ? 0 : 1,
      ...SUELTO,
      impresos: donde === null ? [] : [letra(String(cual), 0.7, [0, 0])],
    },
  );

/** Los 100 bytes que se habían pedido. */
export const trozo = (isla: Diseno, pieza: Pieza, desde: V3, hasta: V3 | null): Solido =>
  caja(`${isla}-trozo`, hasta === null ? undefined : pieza, hasta ?? desde, [0.6, 0.24, 0.45], 'dato', {
    luz: hasta === null ? 0 : 1,
    aparte: JUNTO,
    turno: 0.5,
  });

interface Lectura {
  /** El bloque del que se habla, si se está leyendo o escribiendo. */
  readonly bloque: number;
  readonly leyendo: boolean;
  /** Los que llevan su número a la vista. */
  readonly numeros: readonly number[];
  /** Si se ve de quién es cada bloque, y los que han cambiado de dueño. */
  readonly reparto?: string;
}

export function disco(isla: Diseno, { bloque, leyendo, numeros, reparto }: Lectura): readonly Solido[] {
  const pieza = `${isla}-aparato`;
  const x = ISLA_X[isla] - 4.7;
  return [
    ...[0, 1, 2].map((i) =>
      cilindro(
        `${isla}-plato-${String(i)}`,
        pieza,
        [x, ISLA.alto + 0.2 + i * 0.55, DISCO_Z],
        [5.4, 0.2, 5.4],
        'aluminio',
        { tono: i * 0.15, aparte: [0, 0.8 + i * 1.3, 0], turno: 0.3 },
      ),
    ),
    cilindro(`${isla}-eje`, pieza, [x, ISLA.alto, DISCO_Z], [1.3, 1.9, 1.3], 'electrodo', {
      aparte: [0, 4.6, 0],
      turno: 0.2,
    }),
    tarjeta(`${isla}-placa-del-disco`, pieza, placaDelDisco(isla), 'disco', 1.78, { tono: 0, dz: -1.5 }),
    ...Array.from({ length: REPARTO.length }, (_, i): Solido => {
      const suyo = i === bloque && leyendo;
      return caja(
        `${isla}-bloque-${String(i)}`,
        pieza,
        enElDisco(isla, i, suyo ? 0.8 : 0),
        [BLOQUES.lado, BLOQUES.alto, BLOQUES.lado],
        colorDe(reparto === undefined ? 't' : reparto[i]),
        {
          tono: reparto === undefined ? (i % 3) * 0.12 - 0.1 : 0.2,
          luz: suyo ? 1 : 0,
          // Al separar las piezas suben con su placa, para no taparle el nombre.
          aparte: JUNTO,
          turno: 0.5,
          impresos: numeros.includes(i)
            ? [letra(String(i), 0.7, [0, 0], tintaSobre(reparto === undefined ? 't' : reparto[i]))]
            : [],
        },
      );
    }),
  ];
}
