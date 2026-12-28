/**
 * El volumen, tumbado en la mesa y a escala: cuatro mil agujas en filas, como las líneas de una página. Detrás está el
 * módulo de memoria, con una etiqueta en la que cabe lo que hay que saber de cada foto. A la derecha, una sola aguja,
 * tan ampliada que cada byte es un dado.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { apoyado, cartel, enElCuadro, plancha, recorte } from '#dominio/montaje/cuadro.ts';
import type { Cuadro, Punto } from '#dominio/montaje/cuadro.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { DATOS, entradaDe, FOTOS, LA_OCHO, LA_SIETE, LA_ULTIMA, LAS_CUATRO, ocupa } from './volumen.ts';
import type { Aguja, Entrada } from './volumen.ts';

const LEER = ['entrada', 'aguja', 'bandera', 'cookie', 'pie'] as const;
const ARRANCAR = ['indice', 'memoria', 'final', 'borrada'] as const;
type Momento = (typeof LEER)[number] | (typeof ARRANCAR)[number] | 'todo';
export interface Estado {
  readonly va: Momento;
}
export const REPOSO: Estado = { va: 'todo' };
export const estadoDelPaso = pasosDe<Estado>({
  leer: LEER.map((va) => ({ va })),
  arrancar: ARRANCAR.map((va) => ({ va })),
}) satisfies EstadoDelPaso<Estado>;

const HISTORIAS: readonly (readonly Momento[])[] = [LEER, ARRANCAR];
/** Hasta dónde ha llegado una de las dos historias. En la otra no ha empezado, y al acabar está todo. */
const vaPor =
  (va: Momento) =>
  (cual: Momento): boolean => {
    if (va === 'todo') return LEER.some((uno) => uno === cual);
    for (const historia of HISTORIAS)
      if (historia.includes(va))
        return historia.includes(cual) && historia.indexOf(va) >= historia.indexOf(cual);
    return false;
  };

/* — El volumen ——————————————————————————————————————————————————————————————————————— */

/** Las filas en las que se dobla el archivo, con sus fotos. */
export const FILAS = 40;
const POR_FILA = FOTOS / FILAS;
const BYTES_DE_UNA_FILA = POR_FILA * LAS_CUATRO;
const VOLUMEN = { izquierda: -25, ancho: 20, fondo: -4.9, paso: 0.26 } as const;
const enUnidades = (bytes: number): number => (bytes / BYTES_DE_UNA_FILA) * VOLUMEN.ancho;

/** Dónde cae una aguja en la mesa. */
export function sitioDe({ empieza, largo }: Entrada): V3 {
  const fila = Math.floor(empieza / BYTES_DE_UNA_FILA);
  return [
    VOLUMEN.izquierda + enUnidades((empieza % BYTES_DE_UNA_FILA) + largo / 2),
    0.55,
    VOLUMEN.fondo + fila * VOLUMEN.paso,
  ];
}

/** El color de la paja, más oscura cuanto más grande es la foto. */
const PAJA = [
  [0.55, 0.05],
  [0.48, 0.3],
  [0.42, 0.5],
  [0.36, 0.7],
] as const;

function volumen(luz: number): readonly Solido[] {
  const { izquierda, ancho, fondo, paso } = VOLUMEN;
  const hondo = FILAS * paso;
  const centro = fondo + (hondo - paso) / 2;
  return [
    caja(
      'disco',
      'volumen',
      [izquierda + ancho / 2 - 0.5, -0.3, centro],
      [ancho + 2.2, 0.3, hondo + 1.2],
      'resina',
      {
        tono: 0.25,
      },
    ),
    caja('principio', 'volumen/principio', [izquierda - 0.65, 0, fondo + 0.25], [1, 0.9, 0.8], 'oxido', {
      tono: 0.1,
    }),
    ...DATOS.map((datos, cual): Solido => {
      const [alto = 0.4, tono = 0] = PAJA[cual] ?? [];
      const [x, , z] = sitioDe(entradaDe(0, cual));
      return {
        ...caja(
          `fotos/${String(cual)}`,
          'volumen/otras',
          [x, 0, z],
          [enUnidades(ocupa(datos)), alto, paso * 0.94],
          'carton',
          { tono, canto: 0, luz },
        ),
        copias: { cuantas: [POR_FILA, 1, FILAS], paso: [enUnidades(LAS_CUATRO), 0, paso] },
      };
    }),
    cartel('titulo/volumen', 'volumen', [izquierda + 5.8, -0.3, 10.4], {
      renglones: ['volumen'],
      cuerpo: 1.9,
    }),
  ];
}

/** Clavada en su sitio, con el ojo arriba. Por él pasa el hilo que viene de la memoria. */
const LARGA = 5.4;
function clavada(
  id: string,
  pieza: string,
  entrada: Entrada,
  fuera: boolean,
  luz: number,
): readonly Solido[] {
  if (!fuera) return [];
  const [x, y, z] = sitioDe(entrada);
  const barra = (cual: string, en: V3, hasta: V3, arco = 0): Solido => ({
    id: `${id}/${cual}`,
    pieza,
    forma: 'hilo',
    en,
    hasta,
    radio: 0.12,
    arco,
    material: 'estaño',
    tono: 0.4,
    luz,
  });
  const ojo = y + LARGA - 1;
  return [
    caja(`${id}/sitio`, pieza, [x, 0, z], [0.34, 0.75, 0.34], 'cobre', { luz: Math.max(luz, 0.3) }),
    barra('asta', [x, y, z], [x, ojo, z]),
    barra('ojo/izquierda', [x, ojo, z], [x - 0.42, ojo + 0.75, z]),
    barra('ojo/derecha', [x, ojo, z], [x + 0.42, ojo + 0.75, z]),
    barra('ojo/arriba', [x - 0.42, ojo + 0.75, z], [x + 0.42, ojo + 0.75, z], 0.6),
  ];
}
const ojoDe = (entrada: Entrada): V3 => {
  const [x, y, z] = sitioDe(entrada);
  return [x, y + LARGA - 0.4, z];
};

/* — La memoria y su copia ————————————————————————————————————————————————————————————— */

const CUERPO = 0.96;
const ANCHO_DE_TABLA = 13.4;
/** Dónde acaba cada columna: la foto, cuál de las cuatro es, dónde empieza y cuánto ocupa. */
const COLUMNAS = { foto: -3.9, cual: -2.4, empieza: 3, largo: 6.3 } as const;
/** Un renglón de la tabla, con las cifras arrimadas a la derecha. */
const renglon = (entrada: Entrada): readonly Impreso[] =>
  (['foto', 'cual', 'empieza', 'largo'] as const).map((columna) => {
    const texto = String(entrada[columna]);
    return letra(texto, CUERPO, [COLUMNAS[columna] - anchoDeLetra(texto, CUERPO) / 2, 0]);
  });

const AL_LEER = [
  entradaDe(7, 0),
  entradaDe(7, 1),
  entradaDe(7, 2),
  entradaDe(7, 3),
  entradaDe(8, 0),
] as const;
const AL_ARRANCAR = [entradaDe(8, 0), entradaDe(8, 1), null, entradaDe(FOTOS - 1, 3), LA_ULTIMA] as const;
export const LA_COPIA = [entradaDe(FOTOS - 1, 1), entradaDe(FOTOS - 1, 2), entradaDe(FOTOS - 1, 3)] as const;

const MODULO: Cuadro = apoyado([-9.4, 0.2, -6.6], { ancho: 14.8, alto: 9.2, grados: 42 });
const filaDeLaMemoria = (cual: number): number => -0.75 + cual * 1.12;

function memoria(va: Momento): readonly Solido[] {
  const ha = vaPor(va);
  const arranca = ARRANCAR.some((uno) => uno === va);
  const giro: V3 = [MODULO.grados, 0, 0];
  const pegada = (
    id: string,
    pieza: string,
    [x, y]: Punto,
    mide: V3,
    sale: number,
    material: Material,
    mas: Mas,
  ) => caja(id, pieza, enElCuadro(MODULO, x, y, sale), mide, material, { giro, ...mas });
  const filas = arranca ? AL_ARRANCAR : AL_LEER;
  /** La que se está usando. */
  const suya = arranca ? 0 : 2;
  const seSabe = (cual: number): boolean => !arranca || (ha('memoria') && (cual < 4 || ha('final')));
  return [
    caja('zocalo', 'memoria', [-9.4, -0.3, -6.7], [15.8, 0.9, 1.1], 'resina', { tono: 0.1 }),
    plancha('modulo', 'memoria', MODULO, 0.25, 'laca', {
      tono: -0.1,
      impresos: [letra('memoria', 1.9, [-2.6, -3.2], { tinta: 'claro' })],
    }),
    ...[0, 1].map((cual) =>
      pegada(`chip/${String(cual)}`, 'memoria', [3 + cual * 2.4, -3.2], [2, 0.35, 1.9], 0.25, 'resina', {
        tono: 0,
      }),
    ),
    pegada('etiqueta', 'memoria', [0, 1.45], [ANCHO_DE_TABLA + 0.4, 0.08, 6], 0.25, 'papel', { tono: -0.25 }),
    ...filas.map((entrada, cual) => {
      const esta = cual === suya || (cual === 4 && va === 'final');
      const luz =
        (cual === suya && (va === 'entrada' || va === 'borrada')) || (cual === 4 && va === 'final')
          ? 0.7
          : va === 'memoria'
            ? 0.25
            : 0;
      const escrito = entrada === null ? [letra('…', CUERPO, [-4.4, 0])] : renglon(entrada);
      return pegada(
        `fila/${String(cual)}`,
        esta ? 'memoria/entrada' : 'memoria',
        [0, filaDeLaMemoria(cual)],
        [ANCHO_DE_TABLA, esta ? 0.3 : 0.1, 1.02],
        0.33,
        'papel',
        { tono: esta ? 0.5 : 0.2, luz, impresos: seSabe(cual) ? escrito : [] },
      );
    }),
  ];
}

const COPIA: Cuadro = apoyado([-6.3, 0, 10.4], { ancho: 14.2, alto: 4.6, grados: 20 });
/** El índice, en el mismo disco. Es la misma tabla, y se ve su final. */
function indice(luz: number): readonly Solido[] {
  const giro: V3 = [COPIA.grados, 0, 0];
  return [
    plancha('indice', 'indice', COPIA, 0.3, 'papel', { tono: 0.1, luz: luz * 0.4 }),
    caja('indice/titulo', 'indice', enElCuadro(COPIA, 0, -1.55, 0.3), [13.6, 0.15, 1.1], 'carton', {
      giro,
      tono: 0.1,
      impresos: [letra('índice', 1, [-4.6, 0])],
    }),
    ...LA_COPIA.map((entrada, cual) =>
      caja(
        `indice/${String(cual)}`,
        'indice',
        enElCuadro(COPIA, 0, -0.35 + cual * 1.08, 0.3),
        [ANCHO_DE_TABLA, 0.1, 0.98],
        'papel',
        { giro, tono: 0.45, luz, impresos: renglon(entrada) },
      ),
    ),
  ];
}

/* — La aguja, byte a byte ————————————————————————————————————————————————————————————— */

const DADO = 1.32;
const RENGLON = 1.5;
const FOTO = 5.2;
const NOMBRE = 6.4;
const LETRA = 0.92;
/** Cada campo en su renglón, por el orden en que están en el disco. */
const CAMPOS = [
  { id: 'marca', nombre: 'marca' },
  { id: 'cookie', nombre: 'cookie' },
  { id: 'clave', nombre: 'foto' },
  { id: 'cual', nombre: 'cuál' },
  { id: 'bandera', nombre: 'borrada' },
  { id: 'largo', nombre: 'tamaño' },
  { id: 'datos', nombre: 'datos' },
  { id: 'pie', nombre: 'marca, suma' },
  { id: 'relleno', nombre: 'relleno' },
] as const;
type Campo = (typeof CAMPOS)[number]['id'];
const altoDe = (id: Campo): number => (id === 'datos' ? FOTO : RENGLON);
const ALTO = CAMPOS.reduce((suma, { id }) => suma + altoDe(id), 0.8);
const TABLERO: Cuadro = apoyado([12.4, 0, 9.6], { ancho: 18.6, alto: ALTO, grados: 33 });
const PRIMER_DADO = -TABLERO.ancho / 2 + 0.4 + NOMBRE + 0.4 + DADO / 2;
/** Por dónde va el centro de cada campo, de arriba abajo. */
const alturaDe = (id: Campo): number => {
  const cual = CAMPOS.findIndex((campo) => campo.id === id);
  return (
    -ALTO / 2 +
    0.4 +
    CAMPOS.slice(0, cual).reduce((suma, campo) => suma + altoDe(campo.id), 0) +
    altoDe(id) / 2
  );
};
const GIRO: V3 = [TABLERO.grados, 0, 0];

const COLOR: Readonly<Record<Campo, readonly [Material, number]>> = {
  marca: ['oxido', -0.1],
  cookie: ['cobre', 0.65],
  clave: ['ceramica', 0.15],
  cual: ['ceramica', 0.15],
  bandera: ['papel', 0.4],
  largo: ['carton', 0.3],
  datos: ['papel', 0.3],
  pie: ['oxido', -0.1],
  relleno: ['oxido', -0.45],
};

/** Una fila de dados en el tablero, o por encima de él. */
const dados = (
  id: string,
  pieza: string,
  bytes: string,
  abajo: number,
  [material, tono]: readonly [Material, number],
  escrito: boolean,
  luz: number,
): readonly Solido[] =>
  bytes
    .split(' ')
    .map((byte, i) =>
      caja(
        `${id}/${String(i)}`,
        pieza,
        enElCuadro(TABLERO, PRIMER_DADO + i * DADO, abajo, 0.3),
        [DADO - 0.1, 0.6, DADO - 0.1],
        material,
        { giro: GIRO, tono, luz, impresos: escrito ? [letra(byte, LETRA)] : [] },
      ),
    );

const nombreDe = (id: string, pieza: string, nombre: string, abajo: number, mas: Mas = {}): Solido =>
  caja(
    `nombre/${id}`,
    pieza,
    enElCuadro(TABLERO, -TABLERO.ancho / 2 + 0.4 + NOMBRE / 2, abajo, 0.3),
    [NOMBRE, 0.12, RENGLON - 0.3],
    'papel',
    { giro: GIRO, tono: 0.2, impresos: [letra(nombre, LETRA)], ...mas },
  );

/** Un gato sentado, que mira a quien lee. */
const GATO: readonly Punto[] = [
  [-0.72, -2.05],
  [-0.28, -1.62],
  [0.28, -1.62],
  [0.72, -2.05],
  [0.88, -1.1],
  [0.72, -0.45],
  [0.42, -0.15],
  [0.8, 0.35],
  [1.1, 1.1],
  [1.2, 1.75],
  [1.6, 1.55],
  [1.85, 0.9],
  [1.75, 0.3],
  [2.05, 0.2],
  [2.25, 0.9],
  [2, 1.75],
  [1.4, 2.12],
  [-1.2, 2.12],
  [-1.15, 1.1],
  [-0.8, 0.35],
  [-0.42, -0.15],
  [-0.72, -0.45],
  [-0.88, -1.1],
];

/** La foto, que es lo único que alguien ha pedido. Cuando se da por buena sale del tablero. */
function foto(sale: number, revelada: boolean, luz: number): readonly Solido[] {
  const pieza = 'aguja/datos';
  const [x, y] = [PRIMER_DADO - DADO / 2 + 3.8, alturaDe('datos')];
  const marco: Cuadro = { ...TABLERO, en: enElCuadro(TABLERO, x, y, sale), ancho: 7.4, alto: FOTO - 0.5 };
  const pinta = (
    id: string,
    contorno: readonly Punto[],
    material: Material,
    tono: number,
    cuanto: number,
  ): Solido => recorte(id, pieza, marco, { contorno, material, tono, sale: cuanto, grosor: 0.08 });
  const [a, b] = [marco.ancho / 2 - 0.35, marco.alto / 2 - 0.35];
  const ojo = (id: string, derecha: number): Solido => ({
    id,
    pieza,
    forma: 'cilindro',
    en: enElCuadro(marco, derecha, -1.05, 0.34),
    mide: [0.3, 0.05, 0.3],
    giro: GIRO,
    material: 'laca',
    tono: 0.9,
  });
  return [
    plancha('foto', pieza, marco, 0.18, 'papel', { tono: 0.5, luz }),
    ...(revelada
      ? [
          pinta(
            'foto/pared',
            [
              [-a, -b],
              [a, -b],
              [a, 0.9],
              [-a, 0.9],
            ],
            'ceramica',
            0.3,
            0.18,
          ),
          pinta(
            'foto/suelo',
            [
              [-a, 0.9],
              [a, 0.9],
              [a, b],
              [-a, b],
            ],
            'carton',
            -0.35,
            0.18,
          ),
          pinta('foto/gato', GATO, 'resina', 0.05, 0.26),
          ojo('foto/ojo/izquierdo', -0.38),
          ojo('foto/ojo/derecho', 0.38),
        ]
      : []),
  ];
}

function tablero(va: Momento, aguja: Aguja): readonly Solido[] {
  const ha = vaPor(va);
  const leida = ha('aguja') || va === 'borrada';
  const luz = (cual: Momento): number => (va === cual ? 0.75 : 0);
  const luzDe = (id: Campo): number => {
    if (id === 'bandera') return Math.max(luz('bandera'), luz('borrada'));
    if (id === 'cookie') return luz('cookie');
    return id === 'pie' ? luz('pie') : 0;
  };
  const deLaDireccion = alturaDe('marca') - RENGLON - 0.15;
  return [
    plancha('tablero', 'aguja', TABLERO, 0.3, 'resina', { tono: 0.3, luz: luz('aguja') * 0.12 }),
    ...CAMPOS.flatMap(({ id, nombre }) => [
      nombreDe(id, `aguja/${id}`, nombre, alturaDe(id) - (id === 'datos' ? 0.75 : 0)),
      ...(id === 'datos'
        ? []
        : dados(`dado/${id}`, `aguja/${id}`, aguja[id], alturaDe(id), COLOR[id], leida, luzDe(id))),
    ]),
    nombreDe(
      'cuantos',
      'aguja/datos',
      leida ? `${String(aguja.datos)} bytes` : '',
      alturaDe('datos') + 0.65,
      {
        tono: 0,
      },
    ),
    ...foto(ha('pie') ? 1.1 : 0.3, leida, luz('pie') * 0.3),
    // La cookie que viene en la dirección, para mirar byte a byte que es la misma.
    ...(ha('cookie')
      ? [
          nombreDe('direccion', 'aguja/cookie', 'dirección', deLaDireccion, { tono: 0.4 }),
          ...dados(
            'direccion',
            'aguja/cookie',
            aguja.cookie,
            deLaDireccion,
            COLOR.cookie,
            true,
            luz('cookie'),
          ),
        ]
      : []),
  ];
}

/* — Todo junto ————————————————————————————————————————————————————————————————————————— */

export function montaje({ va }: Estado): Montaje {
  const ha = vaPor(va);
  const borrada = va === 'borrada';
  const aguja = borrada ? LA_OCHO : LA_SIETE;
  const seLee = ha('aguja') || borrada;
  const luzAlLeer = va === 'aguja' || borrada ? 0.8 : 0;
  const fila = (cual: number, derecha: number): V3 => enElCuadro(MODULO, derecha, filaDeLaMemoria(cual), 0.5);
  const [x, , z] = sitioDe(aguja.entrada);
  const solidos: readonly Solido[] = [
    ...volumen(va === 'final' ? 0.12 : 0),
    ...memoria(va),
    ...indice(va === 'indice' ? 0.6 : 0),
    ...tablero(va, aguja),
    ...clavada('aguja', 'aguja', aguja.entrada, seLee, luzAlLeer),
    ...clavada('ultima', 'volumen/otras', LA_ULTIMA, va === 'final' || borrada, va === 'final' ? 0.8 : 0),
    // Del renglón de la memoria al ojo de la aguja.
    ...flecha(
      'apunta',
      'memoria/entrada',
      fila(borrada ? 0 : 2, -6.4),
      ojoDe(aguja.entrada),
      {
        radio: 0.1,
        arco: 0.5,
        tendida: seLee,
      },
      { luz: luzAlLeer },
    ),
    // Una lectura.
    ...flecha(
      'lectura',
      'aguja',
      [x + 0.3, 0.8, z + 0.2],
      enElCuadro(TABLERO, -TABLERO.ancho / 2 - 0.3, alturaDe('datos'), 0.3),
      {
        radio: 0.13,
        arco: 0.5,
        tendida: seLee,
      },
      { luz: luzAlLeer },
    ),
    ...flecha(
      'se-carga',
      'indice',
      enElCuadro(COPIA, 5.4, -1.6, 0.6),
      fila(3, 7.1),
      { radio: 0.13, arco: 2.4, tendida: ha('memoria') && !borrada },
      {
        luz: va === 'memoria' ? 0.8 : 0,
      },
    ),
    ...flecha(
      'se-apunta',
      'volumen/otras',
      ojoDe(LA_ULTIMA),
      fila(4, -6.4),
      { radio: 0.1, arco: 2, tendida: ha('final') && !borrada },
      {
        luz: va === 'final' ? 0.8 : 0,
      },
    ),
  ];
  return conCamara(solidos, { grados: -5, altura: 42 });
}
