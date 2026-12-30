/**
 * La misma casa, dos veces. Al fondo son objetos, cada uno en su plancha verde porque se pidió aparte, y unidos por hilos.
 * Delante es un array, con las siete piezas en columnas seguidas y otra tira donde se escribe dónde cae cada una. A su
 * derecha está la casa, que es lo que sale en la pantalla con las dos maneras.
 *
 * La memoria va a la misma escala en los dos lados. Los objetos se leen en renglones de ocho bytes, y en el array cada
 * columna son dieciséis, de cuatro en cuatro. Debajo asoman las líneas de caché, de cuatro columnas cada una.
 *
 * Una unidad es un centímetro de papel.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { caja, conCamara, flecha, flechaConCodos, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { CORRE, hijosDe, REPOSO, SE_DIBUJAN, seVe, TROZOS } from './casos.ts';
import type { Estado, Pieza, Punto, Quien } from './casos.ts';

export { estadoDelPaso, REPOSO } from './casos.ts';
export type { Estado } from './casos.ts';

// — Las medidas ———————————————————————————————————————————————————————————————————————————————————————————————————

const BYTE = 0.5;
/** Un renglón de un objeto son ocho bytes, y una casilla del array, cuatro. */
const RENGLON = 8 * BYTE;
const CASILLA = 4 * BYTE;
const HONDO = 1.15;
const GRUESO = 0.4;
const SUELO = 0.15;
/** Lo alto que queda lo de arriba de un renglón. */
const encima = SUELO + GRUESO;
/**
 * Lo que mide la letra según lo lejos que esté. Con la misma en todas las filas, las del fondo se verían más pequeñas y
 * en algunas pantallas se leerían unas sí y otras no. Con esta, en un teléfono no se lee ninguna hasta que uno se acerca.
 */
const cuerpoEn = (z: number): number => 1.07 - (z < -14 ? 0.0125 : z < -1.3 ? 0.01 : 0.0145) * (z + 1.3);

const luzDe = ({ luces }: Estado, ...nombres: readonly string[]): number =>
  nombres.some((uno) => luces.includes(uno)) ? 1 : 0;

/** Una casilla de memoria, con lo que hay en ella. Sin nada que decir es más fina y de cartón. */
const casilla = (
  id: string,
  pieza: IdPieza,
  [x, y, z]: V3,
  ancho: number,
  dice: string,
  { material = dice === '' ? 'carton' : 'papel', ...mas }: Mas & { material?: Material } = {},
): Solido =>
  caja(
    id,
    pieza,
    [x, y, z],
    [ancho - 0.07, dice === '' && material === 'carton' ? 0.15 : GRUESO, HONDO - 0.08],
    material,
    { impresos: dice === '' ? [] : [letra(dice, cuerpoEn(z))], ...mas },
  );

// — Con objetos ———————————————————————————————————————————————————————————————————————————————————————————————————

/** Las columnas, de izquierda a derecha: la casa con su array, las ventanas, los suyos, los dibujos y la tabla. */
const COLUMNA = [-11, -5.5, 0, 5.5, 11] as const;
const [X_CASA, X_VENTANA, X_SUYOS, X_DIBUJO, X_TABLA] = COLUMNA;
const ALZA = { aparte: [0, 0.9, 0], turno: 0.3 } as const;

/** Un trozo de memoria pedido de una vez: su plancha y sus renglones, de atrás adelante. */
function bloque(
  estado: Estado,
  id: string,
  pieza: IdPieza,
  [x, z]: readonly [number, number],
  renglones: readonly (readonly string[])[],
  luz: number,
  { material = 'laca', tono = 0.3 }: { material?: Material; tono?: number } = {},
): readonly Solido[] {
  const hondo = renglones.length * HONDO;
  // Al contar los trozos, cada uno lleva su número en el primer renglón.
  const cual = estado.cuentan === 'trozos' ? TROZOS.indexOf(id) : -1;
  return [
    caja(id, pieza, [x, 0, z], [RENGLON + 0.3, SUELO, hondo + 0.3], material, { tono, turno: 0.1 }),
    ...(cual < 0 ? [] : [ficha(`${id}-cual`, pieza, [x, z - hondo / 2 + HONDO / 2], String(cual + 1))]),
    ...renglones.flatMap((campos, i) =>
      campos.map((dice, j) =>
        casilla(
          `${id}-${String(i)}-${String(j)}`,
          pieza,
          [x + ((j + 0.5) / campos.length - 0.5) * RENGLON, SUELO, z - hondo / 2 + (i + 0.5) * HONDO],
          RENGLON / campos.length,
          dice,
          { luz, ...ALZA },
        ),
      ),
    ),
  ];
}

/** Una ficha del color de los datos. Si no se dice, tapa un renglón entero. */
const ficha = (
  id: string,
  pieza: IdPieza,
  [x, z]: readonly [number, number],
  dice: string,
  ancho = RENGLON,
): Solido =>
  caja(id, pieza, [x, encima, z], [ancho - 0.07, 0.3, HONDO - 0.08], 'dato', {
    impresos: [letra(dice, cuerpoEn(z))],
    luz: 0.5,
    turno: 0.3,
  });

const renglonEn = (z: number, cuantos: number, i: number): number => z + (i + 0.5 - cuantos / 2) * HONDO;
const [IZQUIERDA, DERECHA] = [-RENGLON / 2 + 0.25, RENGLON / 2 - 0.25];

/** Un grupo: la dirección de su tabla, su sitio y un vector de tres punteros. Solo el primero dice algo aquí. */
const RENGLONES_DEL_GRUPO = 5;
const grupo = ({ x, y }: Punto): readonly (readonly string[])[] => [
  ['tabla'],
  [String(x), String(y)],
  ['hijos'],
  [''],
  [''],
];
const EL_VECTOR = 2;

/**
 * Dónde ha caído cada objeto en la mesa. Los que se crean después van al fondo, donde había sitio. Entre los dos primeros
 * dibujos queda hueco para la tarjeta de la llamada, que se pone detrás de quien la recibe.
 */
const EN_LA_MESA: Readonly<Record<Quien, readonly [x: number, z: number]>> = {
  0: [X_CASA, -9.7],
  1: [X_VENTANA, -10.6],
  2: [X_DIBUJO, -13.2],
  3: [X_DIBUJO, -9.05],
  4: [X_VENTANA, -4],
  5: [X_DIBUJO, -5.55],
  6: [X_DIBUJO, -2.45],
  7: [X_DIBUJO, -16.3],
  8: [X_VENTANA, -4],
};
const SUS_HIJOS = -4;
const LA_TABLA = -7.3;

/** El vector dobla su sitio cuando no le cabe otro, así que con tres hijos tiene cuatro casillas. */
const caben = (hijos: number): number => (hijos > 2 ? 4 : 2);
/** El array de punteros de un grupo: uno por hijo, y en blanco lo que se pidió de más. */
const punteros = (
  estado: Estado,
  id: string,
  pieza: IdPieza,
  donde: readonly [number, number],
  hijos: number,
  luz: number,
): readonly Solido[] =>
  bloque(
    estado,
    id,
    pieza,
    donde,
    Array.from({ length: caben(hijos) }, (_, i) => [i < hijos ? '•' : '']),
    luz,
  );

const hilo = (
  id: string,
  pieza: IdPieza,
  [x0, z0]: readonly [number, number],
  [x1, z1]: readonly [number, number],
  luz: number,
  arco = 0.5,
): readonly Solido[] =>
  flecha(id, pieza, [x0, encima, z0], [x1, encima, z1], { arco, radio: 0.09 }, { luz, turno: 0.4 });

/** Un dibujo: la dirección de su tabla y su sitio. Todos señalan a la misma tabla. */
function objetoDibujo(estado: Estado, { quien, x, y }: Pieza): readonly Solido[] {
  const pieza = 'objetos/dibujo';
  const id = `dibujo-${String(quien)}`;
  const [alli, z] = EN_LA_MESA[quien];
  const luz = luzDe(estado, id);
  const suya = quien === 2 ? Math.max(luz, luzDe(estado, 'tabla')) : 0;
  const [sale, llega] = [alli + DERECHA, X_TABLA + IZQUIERDA];
  const alPrincipio = renglonEn(LA_TABLA, 3, 0);
  return [
    ...bloque(estado, id, pieza, [alli, z], [['tabla'], [String(x), String(y)]], luz),
    // Desde la columna de las ventanas hay que rodear a los dibujos que quedan en medio.
    ...(alli === X_DIBUJO
      ? hilo(`${id}-tabla`, pieza, [sale, renglonEn(z, 2, 0)], [llega, alPrincipio], suya, 0.7)
      : flechaConCodos(
          `${id}-tabla`,
          pieza,
          [
            [sale, encima, renglonEn(z, 2, 0)],
            [llega - 1.1, encima, renglonEn(z, 2, 0)],
            [llega - 1.1, encima, alPrincipio],
            [llega, encima, alPrincipio],
          ],
          { radio: 0.09 },
          { luz: 0, turno: 0.4 },
        )),
  ];
}

/** El puntero que cierra el círculo: de la ventana a la casa que la contiene, por detrás de las dos. */
const vuelveALaCasa = ([x, z]: readonly [number, number], luz: number): readonly Solido[] => {
  const [porElPasillo, porDetras, porFuera] = [-2.75, -15.4, -13.9];
  const [xCasa, laCasa] = EN_LA_MESA[0];
  const llega = renglonEn(laCasa, RENGLONES_DEL_GRUPO, 0);
  return flechaConCodos(
    'suyos-0',
    'objetos/ventana',
    [
      [x, encima, z],
      [porElPasillo, 0.2, z],
      [porElPasillo, 0.2, porDetras],
      [porFuera, 0.2, porDetras],
      [porFuera, 0.2, llega],
      [xCasa + IZQUIERDA, encima, llega],
    ],
    { radio: 0.11 },
    { luz, turno: 0.4 },
  );
};

/** Una ventana con su array y sus dibujos. */
function objetoVentana(estado: Estado, ventana: Pieza): readonly Solido[] {
  const pieza = 'objetos/ventana';
  const { quien } = ventana;
  const id = String(quien);
  const [x, z] = EN_LA_MESA[quien];
  const luz = luzDe(estado, `ventana-${id}`);
  const hijos = hijosDe(estado.arbol, quien);
  const enlazados = hijos.filter((uno) => !estado.sueltos.includes(uno.quien));
  // Con la casa metida dentro hay un puntero más, que es el último que se ha añadido.
  const suyos = enlazados.length + (quien === 1 && estado.dentroDeSi !== undefined ? 1 : 0);
  const casillas = caben(suyos);
  return [
    ...bloque(estado, `ventana-${id}`, pieza, [x, z], grupo(ventana), luz),
    ...hilo(
      `ventana-${id}-suyos`,
      pieza,
      [x + DERECHA, renglonEn(z, RENGLONES_DEL_GRUPO, EL_VECTOR)],
      [X_SUYOS + IZQUIERDA, renglonEn(z, casillas, 0)],
      luz,
    ),
    ...punteros(
      estado,
      `suyos-${id}`,
      pieza,
      [X_SUYOS, z],
      suyos,
      luzDe(estado, `ventana-${id}`, `suyos-${id}`),
    ),
    ...(suyos > enlazados.length
      ? vuelveALaCasa([X_SUYOS + IZQUIERDA, renglonEn(z, casillas, suyos - 1)], luzDe(estado, 'vuelve'))
      : []),
    ...enlazados.flatMap((uno, j) => {
      const [alli, suZ] = EN_LA_MESA[uno.quien];
      return hilo(
        `suyos-${String(uno.quien)}`,
        pieza,
        [X_SUYOS + DERECHA, renglonEn(z, casillas, j)],
        [alli + IZQUIERDA, renglonEn(suZ, 2, 0)],
        luzDe(estado, `dibujo-${String(uno.quien)}`),
      );
    }),
    ...hijos.flatMap((uno) => objetoDibujo(estado, uno)),
  ];
}

/** La llamada que se sigue: una tarjeta con la posición que lleva, detrás de aquel a quien le ha llegado. */
function llamadaDe({ arbol, llamada, luces }: Estado): readonly Solido[] {
  if (llamada === undefined) return [];
  const { a, porLaTabla = false, lleva } = llamada;
  const dibujo = arbol.some((una) => una.quien === a && una.dibujo);
  const [x, z] = porLaTabla ? [X_TABLA + 0.4, LA_TABLA] : EN_LA_MESA[a];
  const renglones = porLaTabla ? 3 : dibujo ? 2 : RENGLONES_DEL_GRUPO;
  // Es de la pieza de la que se habla, para que el libro la meta en el encuadre.
  const pieza = porLaTabla
    ? 'objetos/tabla'
    : luces.includes('hijos')
      ? 'objetos/hijos'
      : dibujo
        ? 'objetos/dibujo'
        : a === 0
          ? 'objetos/casa'
          : 'objetos/ventana';
  const detras = z - (renglones / 2) * HONDO - 0.95;
  return [
    caja('llamada', pieza, [x, 0, detras], [4.7, encima, 1.05], 'dato', {
      impresos: [letra(enDos(lleva), cuerpoEn(detras))],
      luz: 0.5,
      turno: 0.3,
    }),
  ];
}

/** Una posición, como la escribe el texto. */
const enDos = ({ x, y }: Punto): string => `${String(x)}, ${String(y)}`;

/**
 * Las llamadas que esperan cuando la casa está dentro de su ventana, una debajo de otra: a quién se llamó y con qué. La
 * bandeja es toda la pila que hay, y abajo pone lo que mide.
 */
function esperan(estado: Estado): readonly Solido[] {
  const { dentroDeSi: reciben = [] } = estado;
  if (reciben.length === 0) return [];
  const pieza = 'objetos/casa';
  const llena = reciben.length >= SE_DIBUJAN;
  const luz = luzDe(estado, 'pila');
  const [quien, lleva] = [4.4, 5];
  const [izquierda, fondo] = [-14.7 - quien - lleva, -13.9];
  const en = (i: number): number => fondo + (i + 0.5) * HONDO;
  const centro = izquierda + (quien + lleva) / 2;
  const rotulo = fondo - 0.75;
  return [
    caja(
      'pila',
      pieza,
      [centro, 0, (en(0) + en(SE_DIBUJAN + 1)) / 2],
      [quien + lleva + 0.3, SUELO, (SE_DIBUJAN + 2) * HONDO + 0.3],
      'plastico',
      { tono: 0.4, turno: 0 },
    ),
    // Tan alto como las filas, para que la primera no lo tape.
    caja('pila-nombre', pieza, [centro, 0, rotulo], [quien + lleva, encima, HONDO - 0.12], 'papel', {
      impresos: [letra('están esperando', cuerpoEn(rotulo))],
      turno: 0,
    }),
    ...reciben.flatMap((punto, i) => [
      casilla(
        `pila-${String(i)}-quien`,
        pieza,
        [izquierda + quien / 2, SUELO, en(i)],
        quien,
        i % 2 === 0 ? 'casa' : 'ventana',
        { luz, turno: 0.3 },
      ),
      casilla(
        `pila-${String(i)}-lleva`,
        pieza,
        [izquierda + quien + lleva / 2, SUELO, en(i)],
        lleva,
        enDos(punto),
        { material: 'dato', luz, turno: 0.3 },
      ),
    ]),
    ...(llena
      ? [
          casilla('pila-sigue', pieza, [centro, SUELO, en(SE_DIBUJAN)], quien + lleva, '…', {
            luz,
            turno: 0.4,
          }),
        ]
      : []),
    casilla('pila-fin', pieza, [centro, SUELO, en(SE_DIBUJAN + 1)], quien + lleva, '8 MiB', {
      material: 'oxido',
      tono: -0.5,
      luz,
    }),
  ];
}

function objetos(estado: Estado): readonly Solido[] {
  const luz = (cual: string): number => luzDe(estado, cual);
  const [xCasa, laCasa] = EN_LA_MESA[0];
  const casa = estado.arbol.find(({ quien }) => quien === 0);
  if (casa === undefined) throw new Error('no hay casa');
  const hijos = hijosDe(estado.arbol, 0);
  return [
    ...bloque(estado, 'casa', 'objetos/casa', [xCasa, laCasa], grupo(casa), luz('casa')),
    // Baja por encima de lo que queda del vector, que está en blanco.
    ...hilo(
      'casa-hijos',
      'objetos/casa',
      [xCasa + DERECHA - 0.3, renglonEn(laCasa, RENGLONES_DEL_GRUPO, EL_VECTOR) + 0.3],
      [xCasa + DERECHA - 0.3, renglonEn(SUS_HIJOS, 2, 0) - 0.3],
      Math.max(luz('casa'), luz('hijos')),
    ),
    ...punteros(estado, 'hijos', 'objetos/hijos', [xCasa, SUS_HIJOS], hijos.length, luz('hijos')),
    ...hijos.flatMap((hijo, i) => {
      const { quien, dibujo } = hijo;
      const [x, z] = EN_LA_MESA[quien];
      const suya = luzDe(estado, `${dibujo ? 'dibujo' : 'ventana'}-${String(quien)}`);
      return [
        ...hilo(
          `hijos-${String(quien)}`,
          'objetos/hijos',
          [xCasa + DERECHA, renglonEn(SUS_HIJOS, 2, i)],
          [x + IZQUIERDA, renglonEn(z, dibujo ? 2 : RENGLONES_DEL_GRUPO, 0)],
          Math.max(suya, i === 0 ? luz('hijos') : 0),
        ),
        ...(dibujo ? objetoDibujo(estado, hijo) : objetoVentana(estado, hijo)),
      ];
    }),
    ...bloque(
      estado,
      'tabla',
      'objetos/tabla',
      [X_TABLA, LA_TABLA],
      [['~'], ['~'], ['coloca']],
      luz('tabla'),
      { material: 'oxido', tono: -0.5 },
    ),
    ...llamadaDe(estado),
    ...esperan(estado),
  ];
}

// — En un array ———————————————————————————————————————————————————————————————————————————————————————————————————

const X0 = -8;
const xDe = (sitio: number): number => X0 + sitio * CASILLA;
/** De atrás adelante: el número del sitio, los cuatro campos, lo que asoma de cada línea y dónde ha caído. */
const FILA = {
  sitio: 0.95,
  padre: 2.65,
  x: 3.8,
  y: 4.95,
  dibujo: 6.1,
  linea: 7.2,
  enX: 8.7,
  enY: 9.85,
} as const;
const PLANCHA = 0.3;

/** Como en los objetos, las dos ventanas son la misma pieza de la lámina, y sus dibujos, otra. */
const piezaDe = ({ quien, dibujo }: Pieza): IdPieza =>
  quien === 0 ? 'array/casa' : dibujo ? 'array/dibujo' : 'array/ventana';

/** Lo que sube cada fila al separar las piezas, y con ella su rótulo. Si no, quedaría al lado de la de detrás. */
const SUBE = { aparte: [0, 0.8, 0], turno: 0.4 } as const;

/** El rótulo de una fila, a la izquierda y tumbado en la mesa. */
const nombre = (
  id: string,
  pieza: IdPieza,
  z: number,
  renglones: readonly string[],
  { cuerpo = cuerpoEn(z), hondo = HONDO, ...mas }: Mas & { cuerpo?: number; hondo?: number } = {},
): Solido =>
  caja(id, pieza, [X0 - CASILLA / 2 - 2.05, 0, z], [3.8, 0.12, hondo - 0.12], 'papel', {
    impresos: renglones.map((dice, i) => letra(dice, cuerpo, [0, (i - (renglones.length - 1) / 2) * HONDO])),
    ...SUBE,
    ...mas,
  });

function enArray(estado: Estado): readonly Solido[] {
  const luzLinea = luzDe(estado, 'linea');
  const hondo = FILA.linea - FILA.padre + HONDO;
  const lineaEn = (cual: 0 | 1): V3 => [xDe(1.5 + 4 * cual), 0, (FILA.padre + FILA.linea) / 2];
  return [
    nombre('nombre-padre', 'array/padre', FILA.padre, ['padre']),
    nombre('nombre-x', 'array', FILA.x, ['x']),
    nombre('nombre-y', 'array', FILA.y, ['y']),
    nombre('nombre-dibujo', 'array', FILA.dibujo, ['dibujo']),
    // Las líneas no se mueven de la mesa.
    nombre('nombre-linea', 'linea', FILA.linea, ['64 bytes'], { cuerpo: 0.9, aparte: [0, 0, 0], turno: 0 }),
    ...([0, 1] as const).map((cual) =>
      caja(
        `linea-${String(cual)}`,
        'linea',
        lineaEn(cual),
        [4 * CASILLA - 0.12, PLANCHA, hondo - 0.1],
        'oro',
        {
          tono: cual === 0 ? 0.1 : -0.15,
          luz: cual === 0 ? luzLinea : 0,
          turno: 0,
        },
      ),
    ),
    ...(estado.cuentan === 'lineas'
      ? ([0, 1] as const).map((cual) =>
          ficha(
            `linea-${String(cual)}-cual`,
            'linea',
            // Entre dos de las flechas que cruzan la fila.
            [xDe(1.5 + 4 * cual) + 0.55, FILA.linea],
            String(cual + 1),
            1.4,
          ),
        )
      : []),
    ...estado.filas.flatMap((una, sitio) => {
      const { quien, padre, x, y, dibujo } = una;
      const pieza = piezaDe(una);
      // Lo que se nombra es quién es, y así se la ve correrse cuando cambia de sitio.
      const id = `sitio-${String(quien)}`;
      const suya = Math.max(luzDe(estado, id), sitio < 4 ? 0.6 * luzLinea : 0);
      const deSuSitio = Math.max(suya, luzDe(estado, 'encima'));
      const alli = (z: number): V3 => [xDe(sitio), PLANCHA, z];
      const mas = { luz: suya, ...SUBE } as const;
      return [
        // El número es del sitio, así que se queda donde está.
        caja(`numero-${String(sitio)}`, pieza, [xDe(sitio), 0, FILA.sitio], [1.3, 0.2, 1], 'carton', {
          impresos: [letra(String(sitio), cuerpoEn(FILA.sitio))],
          ...mas,
        }),
        casilla(`${id}-padre`, 'array/padre', alli(FILA.padre), CASILLA, String(padre).replace('-', '−'), {
          ...mas,
          luz: Math.max(suya, luzDe(estado, `padre-${String(quien)}`)),
        }),
        casilla(`${id}-x`, pieza, alli(FILA.x), CASILLA, String(x), { ...mas, luz: deSuSitio }),
        casilla(`${id}-y`, pieza, alli(FILA.y), CASILLA, String(y), { ...mas, luz: deSuSitio }),
        // Un byte dice si es un dibujo, y los otros tres no se usan.
        caja(
          `${id}-dibujo`,
          pieza,
          [xDe(sitio) - 1.5 * BYTE, PLANCHA, FILA.dibujo],
          [BYTE - 0.07, dibujo ? 0.6 : 0.15, HONDO - 0.08],
          dibujo ? 'cobre' : 'carton',
          mas,
        ),
        {
          ...caja(
            `${id}-relleno`,
            pieza,
            [xDe(sitio) - 0.5 * BYTE, PLANCHA, FILA.dibujo],
            [BYTE - 0.07, 0.1, HONDO - 0.08],
            'carton',
            { tono: -0.55, ...mas },
          ),
          copias: { cuantas: [3, 1, 1] as const, paso: [BYTE, 0, 0] as const },
        },
        // Lo que sale se escribe en la otra tira.
        ...flecha(
          `${id}-cae`,
          pieza,
          [xDe(sitio) + 0.55, PLANCHA + 0.1, FILA.dibujo + 0.4],
          [xDe(sitio) + 0.55, PLANCHA + 0.1, FILA.enX - 0.62],
          { arco: 0.5, radio: 0.07, tendida: estado.pantalla[sitio] !== undefined },
          { luz: suya, turno: 0.4 },
        ),
        ...(padre < 0
          ? []
          : flecha(
              `${id}-su-padre`,
              'array/padre',
              [xDe(sitio) - 0.2, 0.1, FILA.sitio - 0.7],
              [xDe(padre) + 0.2, 0.1, FILA.sitio - 0.7],
              // Los que señalan hacia delante van por encima, para no pisar al que vuelve.
              { arco: 0.4 + 0.16 * Math.abs(sitio - padre) + (padre > sitio ? 0.35 : 0), radio: 0.08 },
              { luz: luzDe(estado, `sale-${String(quien)}`), turno: 0.2 },
            )),
      ];
    }),
  ];
}

/** El otro array, el que se escribe en cada fotograma. Lo que todavía no se ha colocado está en blanco. */
function pantalla(estado: Estado): readonly Solido[] {
  const pieza = 'array/pantalla';
  const cuantas = estado.filas.length;
  return [
    nombre('nombre-en-pantalla', pieza, (FILA.enX + FILA.enY) / 2, ['en la', 'pantalla'], {
      cuerpo: 0.88,
      hondo: 2 * HONDO,
    }),
    caja(
      'pantalla',
      pieza,
      [xDe((cuantas - 1) / 2), 0, (FILA.enX + FILA.enY) / 2],
      [cuantas * CASILLA + 0.3, PLANCHA, 2 * HONDO + 0.3],
      'plastico',
      { tono: 0.4, turno: 0 },
    ),
    ...estado.filas.flatMap(({ quien }, sitio) => {
      const punto = estado.pantalla[sitio];
      const luz = punto === undefined ? 0 : luzDe(estado, `sitio-${String(quien)}`, 'pantalla');
      return (
        [
          ['x', FILA.enX],
          ['y', FILA.enY],
        ] as const
      ).map(([eje, z]) =>
        casilla(
          `pantalla-${String(quien)}-${eje}`,
          pieza,
          [xDe(sitio), PLANCHA, z],
          CASILLA,
          punto === undefined ? '' : String(punto[eje]),
          { luz, ...SUBE },
        ),
      );
    }),
  ];
}

// — La casa ———————————————————————————————————————————————————————————————————————————————————————————————————————

/** Dónde está dibujada, y cuánto mide en ella un punto de la pantalla. */
const DIBUJO = { x: 10.95, z: 5.6, punto: 0.16 } as const;
/** El sitio de la casa, 100, 50: la esquina de la fachada, por debajo del alero. */
const ESQUINA = { x: DIBUJO.x - 2.7, z: DIBUJO.z - 1.6, de: { x: 100, y: 50 } } as const;

/** Cómo se dibuja cada pieza de la casa: lo que mide, de qué es y qué capa le toca. */
interface Aspecto {
  readonly mide: readonly [number, number];
  readonly material: Material;
  readonly tono: number;
  readonly capa: 0 | 1 | 2;
  readonly redonda?: true;
}
const VENTANA: Aspecto = { mide: [2.2, 2.2], material: 'papel', tono: 0, capa: 0 };
const CRISTAL: Aspecto = { mide: [1.9, 1.9], material: 'laca', tono: 0.8, capa: 1 };
const CORTINA: Aspecto = { mide: [0.7, 1.5], material: 'electrodo', tono: 0.4, capa: 2 };
const ASPECTO: Readonly<Partial<Record<Quien, Aspecto>>> = {
  1: VENTANA,
  2: CRISTAL,
  3: CORTINA,
  4: VENTANA,
  5: CRISTAL,
  6: CORTINA,
  7: { mide: [1.1, 0.8], material: 'cobre', tono: 0.1, capa: 1 },
  8: { mide: [2, 2], material: 'laca', tono: 0.8, capa: 1, redonda: true },
};

/** La fachada recortada en papel, y en ella lo que se ha colocado, cada cosa donde dice la pantalla. */
function casaDibujada(estado: Estado): readonly Solido[] {
  const pieza = 'array/pantalla';
  const alto = 0.25;
  const pared = alto + 0.18;
  const donde = seVe(estado);
  const corrida = ((donde.get(0)?.x ?? ESQUINA.de.x) - ESQUINA.de.x) * DIBUJO.punto;
  // Si la casa ha caído muy lejos, la hoja se queda vacía.
  const seFue = !donde.has(0);
  return [
    // La hoja es más ancha que la casa, para que se la pueda correr.
    caja(
      'casa-mesa',
      pieza,
      [DIBUJO.x + (CORRE * DIBUJO.punto) / 2, 0, DIBUJO.z],
      [7.3 + CORRE * DIBUJO.punto, alto, 9.7],
      'plastico',
      { tono: 0.4, turno: 0 },
    ),
    {
      id: 'casa-fachada',
      pieza,
      forma: 'hoja',
      en: [DIBUJO.x + corrida, seFue ? 0.02 : alto + 0.02, DIBUJO.z],
      grosor: 0.16,
      material: 'ceramica',
      tono: 0.35,
      hoja: {
        contorno: [
          [0, -4.4],
          [3.5, -1.6],
          [2.9, -1.6],
          [2.9, 4.3],
          [-2.9, 4.3],
          [-2.9, -1.6],
          [-3.5, -1.6],
        ],
      },
    },
    caja(
      'casa-puerta',
      pieza,
      [DIBUJO.x + corrida, seFue ? 0.02 : pared, DIBUJO.z + 3.4],
      [1.1, 0.12, 1.7],
      'cobre',
      { tono: -0.4 },
    ),
    ...estado.arbol.flatMap(({ quien }): readonly Solido[] => {
      const suyo = ASPECTO[quien];
      if (suyo === undefined) return [];
      const { mide, material, tono, capa, redonda = false } = suyo;
      const punto = donde.get(quien);
      // Lo que aún no se ha visto se queda debajo de la mesa.
      const { x, y } = punto ?? ESQUINA.de;
      const margen = capa === 0 ? 0 : 0.15;
      return [
        {
          id: `vista-${String(quien)}`,
          pieza,
          forma: redonda ? 'cilindro' : 'caja',
          en: [
            ESQUINA.x + (x - ESQUINA.de.x) * DIBUJO.punto + margen + mide[0] / 2,
            punto === undefined ? 0.02 : pared + (capa === 0 ? 0 : 0.04 + 0.08 * capa),
            ESQUINA.z + (y - ESQUINA.de.y) * DIBUJO.punto + margen + mide[1] / 2,
          ],
          mide: [mide[0], capa === 0 ? 0.12 : 0.08, mide[1]],
          material,
          tono,
          luz: luzDe(estado, `vista-${String(quien)}`) * 0.7,
          turno: capa === 0 ? 0.2 : 0.3,
        },
      ];
    }),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...objetos(estado),
  ...enArray(estado),
  ...pantalla(estado),
  ...casaDibujada(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: 0, altura: 58 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 0.01,
  pose: POSE,
  solidos: solidosDe(estado),
});
