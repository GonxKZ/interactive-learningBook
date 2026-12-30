/**
 * Tres objetos con la cabecera a la misma altura: un entero, una partícula y su clase. Cada listón es una palabra de ocho
 * bytes, y las direcciones crecen hacia quien mira. La partícula tiene cuatro palabras por detrás de la suya, y el entero,
 * ninguna.
 *
 * A la izquierda de la partícula, y cada cosa a la altura de la palabra que lleva a ella, está todo aquello a lo que se
 * llega desde sus punteros, y los nombres que la tienen. Bajo el entero está su cuenta: lo que vale y su etiqueta partida.
 *
 * De la clase, que es mucho más larga, se ven las 22 palabras que siguen a su cabecera, a una escala menor. Las tres que
 * tienen nombre están en su sitio, a 48, a 128 y a 184 bytes del principio. Delante está el bloque con los nombres de los
 * campos, que la clase guarda aparte.
 *
 * Lo que en un paso no existe espera metido en el tablero, y sale cuando alguien lo crea.
 */
import { caja, conCamara, flecha, flechaConCodos, letra, type Mas } from '#dominio/montaje/formas.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { ENTEROS, REPOSO, type Estado, type LaParticula, type Lectura } from './situaciones.ts';

export { estadoDelPaso, REPOSO } from './situaciones.ts';
export type { Estado } from './situaciones.ts';

const FILA = 1.28;
/** La palabra que está a tantos bytes de la dirección del objeto. */
const zDe = (byte: number): number => -2 + (byte / 8) * FILA;
/** A qué altura está cada trozo: unas gradas que bajan hacia quien mira. */
const NIVEL = { delante: 1.5, cabecera: 1.1, dentro: 0.7, relleno: 0.45 } as const;
/** Lo que levantan del suelo los tableros en los que se apoya lo demás. */
const TABLERO = 0.25;

/** Lo que mide a lo ancho una palabra. */
const PALABRA = 8.8;
const LISTON = { alto: 0.4, fondo: FILA - 0.12 } as const;
/** Por dónde empiezan las palabras de cada objeto. */
const X = { entero: -21, particula: -4, clase: 7.9 } as const;
/** El ancho de la columna con el número de cada byte. */
const NUMEROS = 2.2;
/** La columna de lo que hay al otro lado de los punteros: su tablero, lo que está atado y lo que se ha soltado. */
const COLUMNA = { x: -8.25, ancho: 6.7 } as const;
const FICHA = { x: -7.1, ancho: 2.8, alto: 0.6 } as const;
const SUELTA = { x: -10.2, ancho: 2.3 } as const;
/** Por dónde bajan los cordeles que rodean la columna, y los que pasan entre ella y la partícula. */
const RODEO = { fuera: -11.25, dentro: -4.95 } as const;

/** Todo lo que tiene letra o cordel se levanta a la vez. */
const SUBE: Mas = { aparte: [0, 0.45, 0], turno: 0.4 };
const GRIS = -0.7;

/** Lo mismo, metido en el grueso del tablero y sin letra. */
const guardado = (solido: Solido): Solido =>
  solido.forma === 'caja' || solido.forma === 'cilindro' || solido.forma === 'esfera'
    ? {
        ...solido,
        en: [solido.en[0], 0.05, solido.en[2]],
        mide: [solido.mide[0], 0.08, solido.mide[2]],
        impresos: [],
        luz: 0,
        aparte: [0, 0, 0],
      }
    : solido;
const siEsta = (esta: boolean, solidos: readonly Solido[]): readonly Solido[] =>
  esta ? solidos : solidos.map(guardado);

/** El cuerpo de letra de siempre o, si así no cabe en una palabra, el que quepa. */
const cuerpoPara = (texto: string, siempre = 1.02): number =>
  Math.min(siempre, (PALABRA - 0.3) / anchoDeLetra(texto, 1));

interface Trozo {
  readonly id: string;
  /** Su pieza, si no se llama como el listón. */
  readonly pieza?: string;
  readonly x0: number;
  readonly nivel: number;
  readonly byte: number;
  /** En qué byte de la palabra empieza y cuántos ocupa. */
  readonly desde?: number;
  readonly bytes?: number;
  readonly dice: string;
  readonly cuerpo?: number;
  readonly material?: Material;
  readonly luz: number;
  /** Ya no es de nadie: queda una marca en el suelo. */
  readonly borrado?: boolean;
}

function liston({
  id,
  pieza = id,
  x0,
  nivel,
  byte,
  desde = 0,
  bytes = 8,
  dice,
  cuerpo = 1.02,
  material = 'papel',
  luz,
  borrado = false,
}: Trozo): Solido {
  const ancho = (bytes / 8) * PALABRA;
  return caja(
    id,
    pieza,
    [x0 + (desde / 8) * PALABRA + ancho / 2, nivel, zDe(byte)],
    [ancho - 0.1, borrado ? 0.04 : LISTON.alto, LISTON.fondo],
    borrado ? 'carton' : material,
    {
      tono: borrado ? -0.35 : 0,
      impresos: dice === '' || borrado ? [] : [letra(dice, cuerpo)],
      luz: borrado ? 0 : luz,
      ...(!borrado && SUBE),
    },
  );
}

/** El escalón en el que se apoyan las palabras que van del byte `de` al `a`. */
function escalon(
  id: string,
  pieza: string,
  [x0, x1]: readonly [number, number],
  [de, a]: readonly [number, number],
  nivel: number,
  mas: Mas & { readonly material?: Material } = {},
): Solido {
  const { material = 'carton', ...otras } = mas;
  const [z0, z1] = [zDe(de) - FILA / 2, zDe(a) - FILA / 2];
  return caja(id, pieza, [(x0 + x1) / 2, 0, (z0 + z1) / 2], [x1 - x0, nivel, z1 - z0], material, otras);
}

interface Cabecera {
  readonly x0: number;
  readonly dice: readonly [contador: string, desborde: string, marcas: string, tipo: string];
  /** El nombre de cada uno de sus cuatro listones, y el de su pieza si es otro. */
  readonly ids: readonly [string, string, string, string];
  readonly pieza?: string;
  readonly luzDe: (id: string) => number;
  readonly borrado?: boolean;
}

/** Los 16 bytes con los que empieza cualquier objeto. */
function cabecera({ x0, dice, ids, pieza, luzDe, borrado = false }: Cabecera): readonly Solido[] {
  const sitios = [
    { byte: 0, desde: 0, bytes: 4 },
    { byte: 0, desde: 4, bytes: 2 },
    { byte: 0, desde: 6, bytes: 2 },
    { byte: 8, desde: 0, bytes: 8 },
  ];
  return sitios.flatMap((sitio, i) => {
    const [id, texto] = [ids[i], dice[i]];
    if (id === undefined || texto === undefined) return [];
    return [
      liston({
        ...sitio,
        id,
        ...(pieza !== undefined && { pieza }),
        x0,
        nivel: NIVEL.cabecera,
        material: 'cobre',
        dice: texto,
        luz: luzDe(pieza ?? id),
        borrado,
      }),
    ];
  });
}

/** Algo a lo que se llega desde una palabra de la partícula, a su misma altura. */
const ficha = (
  id: string,
  pieza: string,
  z: number,
  dice: string,
  { luz = 0, x = FICHA.x, ancho = FICHA.ancho }: { luz?: number; x?: number; ancho?: number } = {},
): Solido =>
  caja(id, pieza, [x, TABLERO, z], [ancho, FICHA.alto, FILA - 0.16], 'oxido', {
    tono: GRIS,
    impresos: [letra(dice, 1.08)],
    luz,
    ...SUBE,
  });

/** El cordel que va de una palabra a lo que hay a su altura. */
const alLado = (
  id: string,
  pieza: string,
  nivel: number,
  z: number,
  { tendida, luz }: { readonly tendida: boolean; readonly luz: number },
): readonly Solido[] =>
  flecha(
    id,
    pieza,
    [X.particula + 0.3, nivel + LISTON.alto, z],
    [FICHA.x + FICHA.ancho / 2 - 0.25, TABLERO + FICHA.alto, z],
    { tendida, arco: 0.5, radio: 0.13 },
    { luz: tendida ? Math.max(luz, 0.15) : 0, ...(tendida && SUBE) },
  );

interface Nombre {
  readonly id: string;
  readonly pieza: string;
  readonly dice: string;
  readonly en: V3;
  readonly ancho: number;
  /** A qué distancia del centro de la etiqueta está su nudo. */
  readonly nudo: number;
  /** Adónde lleva el cordel. */
  readonly a: V3;
  readonly atado: boolean;
  readonly luz: number;
}

/** Un nombre: una etiqueta con su nudo y su cordel. */
function nombre({ id, pieza, dice, en: [x, y, z], ancho, nudo, a, atado, luz }: Nombre): readonly Solido[] {
  const comun = { luz: atado ? Math.max(luz, 0.15) : 0, ...(atado && SUBE) };
  return [
    ...siEsta(atado, [
      caja(`${id}-etiqueta`, pieza, [x, y, z], [ancho, 0.4, 1.1], 'papel', {
        impresos: [letra(dice, 1.08, [nudo > 0 ? -0.45 : 0.45, 0])],
        luz,
        ...SUBE,
      }),
      {
        id: `${id}-nudo`,
        pieza,
        forma: 'cilindro',
        en: [x + nudo, y + 0.4, z],
        mide: [0.7, 0.25, 0.7],
        material: 'cobre',
        ...comun,
      },
    ]),
    ...flecha(
      `${id}-cordel`,
      pieza,
      [x + nudo, y + 0.6, z],
      a,
      { tendida: atado, arco: 0.8, radio: 0.13 },
      comun,
    ),
  ];
}

/** Los cuatro trozos de la partícula, en el orden en que se suman. `getsizeof` se queda en el segundo. */
const TROZOS = [
  { pieza: 'cabecera', de: 0, a: 16, nivel: NIVEL.cabecera },
  { pieza: 'delante', de: -32, a: 0, nivel: NIVEL.delante },
  { pieza: 'valores', de: 16, a: 56, nivel: NIVEL.dentro },
  { pieza: 'relleno', de: 56, a: 64, nivel: NIVEL.relleno },
] as const;
/** Con `__slots__`, los campos van detrás de la cabecera y no hay nada más. */
const APRETADA = { v: 16, x: 24 } as const;
const CON_SITIO = { v: 24, x: 32 } as const;

/** En qué se nota cada situación en las palabras de la partícula. */
function loQueDice({ particula }: Estado) {
  const { dicc, queda, apretada, trozos, x, v, tercero, orden } = particula;
  const fuera = dicc === 'se los queda' || queda === 'sin campos';
  const cuantos = [x, v, tercero].filter((uno) => uno !== null).length;
  return {
    /** De qué campos hay un puntero en su hueco. */
    enSuHueco: {
      x: !fuera && x !== null,
      v: !fuera && v !== null,
      tercero: !fuera && !apretada && tercero !== null,
    },
    cuantos: fuera ? 'ya no valen' : `hay ${String(cuantos)} de 3`,
    orden: fuera ? 'orden' : `orden ${orden}`,
    /** Si están las palabras que solo tiene una partícula corriente, y las que tiene también una apretada. */
    hay: {
      corriente: {
        delante: trozos > 1 && !apretada,
        valores: trozos > 2 && !apretada,
        relleno: trozos > 3 && !apretada,
      },
      delante: trozos > 1,
      valores: trozos > 2,
    },
  };
}

function laParticula(estado: Estado): readonly Solido[] {
  const { particula, regla, mira } = estado;
  const { contador, debil, dicc, copia, tipo, tercero, queda, apretada, trozos } = particula;
  const x0 = X.particula;
  const [izquierda, derecha] = [x0, x0 + PALABRA + NUMEROS];
  const dice = loQueDice(estado);
  const [borrado, enLaLista] = [queda === 'nada', queda === 'todo'];
  const luzDe = (id: string): number => (mira === id ? 1 : 0);
  const luzDeTrozo = (pieza: string): number => (mira === pieza ? 0.8 : 0);
  const luzDeTodo = mira === 'particula' ? 0.35 : 0;
  const byteDe = apretada ? APRETADA : CON_SITIO;

  const numero = (byte: number, pieza: string, nivel: number, esta: boolean): readonly Solido[] =>
    siEsta(esta && !regla, [
      caja(
        `numero-${String(byte)}`,
        pieza,
        [x0 + PALABRA + NUMEROS / 2, nivel, zDe(byte)],
        [NUMEROS - 0.15, 0.1, LISTON.fondo],
        'papel',
        // Suben con las palabras y con el cordel del tipo, que si no los taparía.
        { tono: -0.12, impresos: [letra(String(byte).replace('-', '−'), 1.08)], ...SUBE },
      ),
    ]);
  const palabra = (
    id: string,
    byte: number,
    nivel: number,
    texto: string,
    { esta, trozo }: { esta: boolean; trozo: string },
  ): readonly Solido[] => {
    const luz = Math.max(luzDe(id), luzDeTrozo(trozo), luzDeTodo);
    return siEsta(esta, [
      liston({
        id,
        x0,
        nivel,
        byte,
        dice: texto,
        // La de más arriba está más lejos que las otras, y con la misma letra no se leería.
        cuerpo: cuerpoPara(texto, byte === -32 ? 1.08 : 1.02),
        luz,
        borrado,
      }),
    ]);
  };

  /** Lo que mide cada trozo, en bytes, y dónde empieza y acaba. */
  const medidas = TROZOS.map((trozo, i) => {
    if (i >= trozos) return { ...trozo, bytes: 0 };
    if (!apretada) return { ...trozo, bytes: trozo.a - trozo.de };
    if (trozo.pieza === 'delante') return { ...trozo, de: -16, bytes: 16 };
    return trozo.pieza === 'relleno' ? { ...trozo, bytes: 0 } : { ...trozo, a: trozo.de + 16, bytes: 16 };
  });

  const { corriente } = dice.hay;
  const deLaLista = enLaLista ? '_gc_prev' : '_gc_prev 0';
  const loQueDiceAnterior = copia === null ? deLaLista : `copia ${copia}`;
  return [
    caja(
      'pagina',
      'particula',
      [(izquierda + derecha) / 2, 0, zDe(12)],
      [derecha - izquierda + 0.6, 0.3, 12 * FILA + 0.5],
      'carton',
      { tono: -0.25, luz: luzDeTrozo('particula') },
    ),
    ...siEsta(trozos > 1, [
      escalon('delante-escalon', 'delante', [izquierda, derecha], [-32, 0], NIVEL.delante),
    ]),
    ...siEsta(trozos > 2, [
      escalon('valores-escalon', 'valores', [izquierda, derecha], [16, 56], NIVEL.dentro),
    ]),
    ...siEsta(trozos > 3, [
      escalon('relleno-escalon', 'relleno', [izquierda, derecha], [56, 64], NIVEL.relleno),
    ]),

    ...palabra('debiles', -32, NIVEL.delante, debil === 'ref' ? 'débiles' : 'débiles 0', {
      esta: corriente.delante,
      trozo: 'delante',
    }),
    ...palabra('diccionario', -24, NIVEL.delante, dicc === null ? '__dict__ 0' : '__dict__', {
      esta: corriente.delante,
      trozo: 'delante',
    }),
    ...palabra('siguiente', -16, NIVEL.delante, enLaLista ? '_gc_next' : '_gc_next 0', {
      esta: dice.hay.delante,
      trozo: 'delante',
    }),
    ...palabra('anterior', -8, NIVEL.delante, loQueDiceAnterior, {
      esta: dice.hay.delante,
      trozo: 'delante',
    }),

    ...cabecera({
      x0,
      dice: [contador, '0', '0', tipo === 'object' ? 'tipo object' : 'tipo'],
      ids: ['contador', 'desborde', 'marcas', 'puntero-al-tipo'],
      luzDe: (id) => Math.max(luzDe(id), luzDeTrozo('cabecera'), luzDeTodo),
      borrado,
    }),

    ...palabra('cuantos', 16, NIVEL.dentro, dice.cuantos, { esta: corriente.valores, trozo: 'valores' }),
    ...palabra('valor-v', byteDe.v, NIVEL.dentro, dice.enSuHueco.v ? 'v' : '0', {
      esta: dice.hay.valores,
      trozo: 'valores',
    }),
    ...palabra('valor-x', byteDe.x, NIVEL.dentro, dice.enSuHueco.x ? 'x' : '0', {
      esta: dice.hay.valores,
      trozo: 'valores',
    }),
    ...palabra('valor-libre', 40, NIVEL.dentro, dice.enSuHueco.tercero ? (tercero ?? '0') : '0', {
      esta: corriente.valores,
      trozo: 'valores',
    }),
    ...palabra('orden', 48, NIVEL.dentro, dice.orden, { esta: corriente.valores, trozo: 'valores' }),
    // Ocho bytes que no usa nadie: el hueco se ve, y no lleva listón.
    ...siEsta(corriente.relleno, [
      caja(
        'relleno',
        'relleno',
        [x0 + PALABRA / 2, NIVEL.relleno, zDe(56)],
        [PALABRA - 0.1, 0.06, LISTON.fondo],
        'carton',
        { tono: -0.6, luz: luzDe('relleno') },
      ),
    ]),

    ...[-32, -24, -16, -8].flatMap((byte) =>
      numero(byte, 'delante', NIVEL.delante, byte < -16 ? corriente.delante : dice.hay.delante),
    ),
    ...[0, 8].flatMap((byte) => numero(byte, 'cabecera', NIVEL.cabecera, true)),
    ...[16, 24, 32, 40, 48].flatMap((byte) =>
      numero(byte, 'valores', NIVEL.dentro, byte < 32 ? dice.hay.valores : corriente.valores),
    ),
    ...numero(56, 'relleno', NIVEL.relleno, corriente.relleno),
    // La regla sube sobre los números de los bytes y sobre el cordel del tipo. En cobre, lo que cuenta `getsizeof`, que
    // con `__slots__` es todo.
    ...medidas.flatMap(({ pieza, de, a, nivel, bytes }) =>
      siEsta(regla && bytes > 0, [
        caja(
          `regla-${pieza}`,
          pieza,
          [x0 + PALABRA + NUMEROS / 2, nivel, (zDe(de) + zDe(a) - FILA) / 2],
          [NUMEROS - 0.15, 0.8, ((a - de) / 8) * FILA - 0.12],
          apretada || pieza === 'cabecera' || pieza === 'delante' ? 'cobre' : 'papel',
          { impresos: [letra(String(bytes), 1.1)], luz: luzDe(pieza), ...SUBE },
        ),
      ]),
    ),
  ];
}

/** Lo que hay al otro lado de los punteros de la partícula, y los nombres que la tienen. */
function laColumna(estado: Estado): readonly Solido[] {
  const { particula, mira } = estado;
  const { contador, p, otro, debil, dicc, copia, x, v, tercero, cuarto, queda, apretada, trozos, pagina } =
    particula;
  const { enSuHueco } = loQueDice(estado);
  const luzDe = (id: string): number => (mira === id ? 1 : 0);
  const luzDeValores = (id: string): number => Math.max(luzDe(id), luzDe('valores') * 0.7);
  const [enLaLista, conCampos] = [queda === 'todo' && trozos > 1, queda !== 'nada' && trozos > 2];
  /** Mientras el recolector trabaja, en `_gc_prev` hay una cuenta y no una dirección. */
  const laAnterior = enLaLista && copia === null;
  const enX = zDe(apretada ? APRETADA.x : CON_SITIO.x);
  const enV = zDe(apretada ? APRETADA.v : CON_SITIO.v);
  const [enTercero, enCuarto] = [zDe(40), zDe(48)];
  const aLaCabecera = (dz: number): V3 => [X.particula + 0.2, NIVEL.cabecera + LISTON.alto, zDe(0) + dz];
  const deLaParticula = { ancho: 3.9, nudo: 1.35 } as const;
  /** El borde izquierdo de lo que está atado, por el que entra lo que rodea la columna. */
  const borde = FICHA.x - FICHA.ancho / 2 + 0.2;
  const encima = TABLERO + FICHA.alto;
  /** Si el diccionario tiene él los campos, sus ramas llegan a cada uno. */
  const suyos = dicc === 'se los queda';
  const ramas = [
    { campo: 'v', z: enV, esta: v !== null },
    { campo: 'x', z: enX, esta: x !== null },
    { campo: 'tercero', z: enTercero, esta: tercero !== null },
    { campo: 'cuarto', z: enCuarto, esta: cuarto },
  ];
  const laUltima = Math.max(...ramas.filter(({ esta }) => esta).map(({ z }) => z));
  const luzDelDicc = Math.max(luzDe('diccionario'), 0.15);
  return [
    caja(
      'columna-tablero',
      'particula',
      [COLUMNA.x, 0, zDe(12)],
      [COLUMNA.ancho, TABLERO, 12 * FILA],
      'carton',
    ),

    ...siEsta(debil !== null, [
      ficha('debil', 'debiles', zDe(-32), debil ?? 'ref', { luz: luzDe('debiles') }),
    ]),
    ...alLado('debiles-cordel', 'debiles', NIVEL.delante, zDe(-32) - 0.2, {
      tendida: debil === 'ref',
      luz: luzDe('debiles'),
    }),
    // De vuelta, el que no cuenta.
    ...flechaConCodos(
      'debil-cordel',
      'debiles',
      [
        [FICHA.x + FICHA.ancho / 2 - 0.2, encima, zDe(-32) + 0.3],
        [RODEO.dentro, encima + 0.9, zDe(-32) + 0.3],
        [RODEO.dentro, encima + 0.9, zDe(0) - 0.4],
        aLaCabecera(-0.4),
      ],
      { tendida: debil === 'ref', radio: 0.07, material: 'aluminio' },
    ),
    ...nombre({
      id: 'w',
      pieza: 'debiles',
      dice: 'w',
      en: [SUELTA.x, TABLERO, zDe(-32)],
      ancho: SUELTA.ancho,
      nudo: 0.65,
      a: [borde, encima, zDe(-32)],
      atado: debil !== null,
      luz: 0,
    }),

    ...siEsta(dicc !== null, [ficha('dicc', 'diccionario', zDe(-24), 'dict', { luz: luzDe('diccionario') })]),
    ...alLado('diccionario-cordel', 'diccionario', NIVEL.delante, zDe(-24), {
      tendida: dicc !== null,
      luz: luzDe('diccionario'),
    }),
    // El que comparte los valores lleva al principio de los de la partícula. El que se los queda, a cada objeto.
    ...flechaConCodos(
      'dicc-tronco',
      'diccionario',
      [
        [borde, encima, zDe(-24)],
        [RODEO.fuera, encima + 0.2, zDe(-24)],
        [RODEO.fuera, encima + 0.2, suyos ? laUltima : zDe(16)],
        suyos
          ? [RODEO.fuera + 0.01, encima + 0.2, laUltima]
          : [X.particula + 0.2, NIVEL.dentro + LISTON.alto, zDe(16)],
      ],
      { tendida: dicc !== null, radio: 0.12 },
      { luz: dicc === null ? 0 : luzDelDicc },
    ),
    ...ramas.flatMap(({ campo, z, esta }) =>
      flecha(
        `dicc-${campo}`,
        'diccionario',
        [RODEO.fuera, encima + 0.2, z],
        [borde, encima, z],
        { tendida: suyos && esta, arco: 0.2, radio: 0.12 },
        { luz: suyos && esta ? luzDelDicc : 0 },
      ),
    ),

    ...siEsta(trozos > 1, [
      ficha('vecino-b', 'siguiente', zDe(-16), 'b', { luz: luzDe('siguiente') }),
      ficha('vecino-a', 'anterior', zDe(-8), 'a', { luz: laAnterior ? luzDe('anterior') : 0 }),
    ]),
    ...alLado('siguiente-cordel', 'siguiente', NIVEL.delante, zDe(-16), {
      tendida: enLaLista,
      luz: luzDe('siguiente'),
    }),
    ...alLado('anterior-cordel', 'anterior', NIVEL.delante, zDe(-8), {
      tendida: laAnterior,
      luz: luzDe('anterior'),
    }),
    // Al salir la partícula de en medio, sus vecinos se unen entre ellos.
    ...flechaConCodos(
      'vecinos-cordel',
      'siguiente',
      [
        [borde, encima, zDe(-8)],
        [borde - 1.1, encima + 0.3, zDe(-8)],
        [borde - 1.1, encima + 0.3, zDe(-16)],
        [borde, encima, zDe(-16)],
      ],
      { tendida: trozos > 1 && !enLaLista, radio: 0.13 },
      { luz: enLaLista ? 0 : Math.max(luzDe('siguiente'), 0.15) },
    ),

    ...nombre({
      ...deLaParticula,
      id: 'p',
      pieza: 'contador',
      dice: 'p',
      en: [FICHA.x - 0.55, TABLERO, zDe(0)],
      a: aLaCabecera(-0.05),
      atado: p,
      luz: luzDe('contador'),
    }),
    ...nombre({
      ...deLaParticula,
      id: 'q',
      pieza: 'contador',
      dice: otro ?? 'q',
      en: [FICHA.x - 0.55, TABLERO, zDe(8)],
      a: aLaCabecera(0.35),
      atado: otro !== null,
      luz: luzDe('contador'),
    }),

    // El 3 se aparta si en `v` se guarda el que se ha leído, que es un texto y espera al lado.
    ...siEsta(conCampos || queda === 'nada', [
      ficha('tres', 'valor-v', enV, '3', v === "'3'" ? SUELTA : { luz: luzDeValores('valor-v') }),
    ]),
    ...siEsta(particula.leido, [
      ficha('leido', 'valor-v', enV, "'3'", { luz: luzDe('valor-v'), ...(v === '3' && SUELTA) }),
    ]),
    ...alLado('valor-v-cordel', 'valor-v', NIVEL.dentro, enV, {
      tendida: conCampos && enSuHueco.v,
      luz: luzDeValores('valor-v'),
    }),
    // El 0.5 se aparta cuando `x` pasa a otro número.
    ...siEsta(trozos > 2, [
      ficha('medio', 'valor-x', enX, '0.5', x === '0.5' ? { luz: luzDeValores('valor-x') } : SUELTA),
    ]),
    ...siEsta(x !== '0.5' && x !== null, [
      ficha('otro-numero', 'valor-x', enX, x === null || x === '0.5' ? '1.5' : x, { luz: luzDe('valor-x') }),
    ]),
    ...alLado('valor-x-cordel', 'valor-x', NIVEL.dentro, enX, {
      tendida: conCampos && enSuHueco.x,
      luz: luzDeValores('valor-x'),
    }),
    ...siEsta(tercero === 'masa' || tercero === '__call__', [
      ficha('tercero', 'valor-libre', enTercero, tercero === '__call__' ? 'f' : '1', {
        luz: luzDe('valor-libre'),
      }),
    ]),
    ...alLado('tercero-cordel', 'valor-libre', NIVEL.dentro, enTercero, {
      tendida: conCampos && enSuHueco.tercero && tercero !== 'yo',
      luz: luzDe('valor-libre'),
    }),
    // `p.yo = p`: el campo lleva a la misma partícula.
    ...flechaConCodos(
      'yo-cordel',
      'valor-libre',
      [
        [X.particula + 0.3, NIVEL.dentro + LISTON.alto, enTercero],
        [RODEO.dentro, 1.75, enTercero],
        [RODEO.dentro, 1.75, zDe(0) + 0.35],
        aLaCabecera(0.35),
      ],
      { tendida: conCampos && tercero === 'yo', radio: 0.13 },
      { luz: conCampos && tercero === 'yo' ? Math.max(luzDe('valor-libre'), 0.15) : 0 },
    ),
    ...siEsta(cuarto, [ficha('cuarto', 'diccionario', enCuarto, '2')]),

    ...laPaginaDelPadre(pagina, contador, luzDe('contador')),
  ];
}

/** La página que ve el otro proceso. Mientras es la misma no lleva contador: es el de la partícula. */
function laPaginaDelPadre(pagina: LaParticula['pagina'], contador: string, luz: number): readonly Solido[] {
  const [z, copiada] = [zDe(52), pagina === 'copiada'];
  const [izquierda, ancho] = [COLUMNA.x - COLUMNA.ancho / 2 + 0.15, COLUMNA.ancho - 0.3];
  // Sin página, su contador se guarda debajo del de la partícula. En su sitio, la cámara se alejaría para que cupiera.
  const suyo =
    pagina === null
      ? { x: X.particula + PALABRA / 4, z: zDe(0), ancho: PALABRA / 2 - 0.2 }
      : { x: izquierda + ancho / 2, z: z - (copiada ? 0.55 : 0.9), ancho: ancho - 0.3 };
  return [
    ...siEsta(pagina !== null, [
      caja('del-padre', 'particula', [COLUMNA.x, TABLERO, z], [ancho, 0.3, 2.3], 'carton', {
        tono: -0.25,
        ...SUBE,
      }),
      caja(
        'del-padre-rotulo',
        'particula',
        [COLUMNA.x, TABLERO + 0.3, z + (copiada ? 0.55 : 0)],
        [ancho - 0.3, 0.2, 1.05],
        'papel',
        { impresos: [letra(copiada ? 'el padre' : 'los dos', 1.02)], ...SUBE },
      ),
    ]),
    ...siEsta(copiada, [
      caja(
        'del-padre-contador',
        'contador',
        [suyo.x, TABLERO + 0.3, suyo.z],
        [suyo.ancho, 0.35, 1],
        'cobre',
        { impresos: [letra(contador === '2' ? '1' : contador, 1.02)], luz, ...SUBE },
      ),
    ]),
  ];
}

function elEntero({ entero, mira }: Estado): readonly Solido[] {
  const { vale, n, otro } = entero;
  const x0 = X.entero;
  const enMedio = x0 + PALABRA / 2;
  const { cabecera: suya, tipo, etiqueta, partida, digitos } = ENTEROS[vale];
  const [contador, desborde, marcas] = entero.cabecera ?? suya;
  const luzDe = (id: string): number => (mira === id ? 1 : mira === 'cinco' ? 0.35 : 0);
  const dentro = { x0, nivel: NIVEL.dentro } as const;
  const nombreDe = ['dígitos', 'pequeño', 'signo'];
  return [
    escalon('entero-escalon', 'cinco', [x0 - 0.15, x0 + PALABRA + 0.05], [16, 32], NIVEL.dentro),
    ...cabecera({
      x0,
      dice: [contador, desborde, marcas, `tipo ${tipo}`],
      ids: ['contador-del-cinco', 'desborde-del-cinco', 'marcas-del-cinco', 'tipo-del-cinco'],
      luzDe,
    }),
    liston({
      ...dentro,
      id: 'etiqueta',
      byte: 16,
      dice: `etiqueta ${String(etiqueta)}`,
      luz: luzDe('etiqueta'),
    }),
    liston({
      ...dentro,
      id: 'digito',
      byte: 24,
      bytes: 4,
      dice: digitos[0],
      cuerpo: digitos[0].length > 3 ? 1.02 : 1.2,
      luz: luzDe('digito'),
    }),
    ...siEsta(digitos.length > 1, [
      liston({
        ...dentro,
        id: 'segundo-digito',
        pieza: 'digito',
        byte: 24,
        desde: 4,
        bytes: 4,
        dice: digitos[1] ?? '',
        cuerpo: 1.2,
        luz: luzDe('digito'),
      }),
    ]),

    // Debajo, la cuenta: lo que vale, y la etiqueta partida en lo que dice cada trozo.
    caja('cuenta-tablero', 'cinco', [enMedio, 0, zDe(44)], [PALABRA + 0.2, TABLERO, 4 * FILA], 'carton'),
    caja('vale', 'cinco', [enMedio, TABLERO, zDe(32) + 0.05], [PALABRA - 0.1, 0.2, 1.06], 'resina', {
      impresos: [letra(`vale ${vale}`, 1.02, [0, 0], { tinta: 'claro' })],
      luz: luzDe('cinco'),
      ...SUBE,
    }),
    ...partida.flatMap((bits, i) => [
      caja(
        `etiqueta-${String(i)}`,
        'etiqueta',
        [x0 + 1.5, TABLERO, zDe(40 + 8 * i)],
        [2.8, 0.4, 1.12],
        'papel',
        {
          impresos: [letra(bits, 1.08)],
          luz: luzDe('etiqueta'),
          ...SUBE,
        },
      ),
      caja(
        `etiqueta-${String(i)}-nombre`,
        'etiqueta',
        [x0 + 5.85, TABLERO, zDe(40 + 8 * i)],
        [5.7, 0.12, 1.12],
        'papel',
        { tono: -0.12, impresos: [letra(nombreDe[i] ?? '', 1.02)] },
      ),
    ]),

    caja('nombres-del-entero', 'cinco', [enMedio, 0, zDe(-17)], [PALABRA + 0.2, TABLERO, 2.1], 'carton'),
    ...nombre({
      id: 'n',
      pieza: 'contador-del-cinco',
      dice: 'n',
      en: [x0 + 1.35, TABLERO, zDe(-17)],
      ancho: 2.5,
      nudo: -0.75,
      a: [x0 + 0.9, NIVEL.cabecera + LISTON.alto, zDe(0) - 0.48],
      atado: n,
      luz: luzDe('contador-del-cinco'),
    }),
    ...nombre({
      id: 'con-el-cinco',
      pieza: otro === 'extensión' ? 'desborde-del-cinco' : 'contador-del-cinco',
      dice: otro ?? 'm',
      en: [x0 + 5.75, TABLERO, zDe(-17)],
      ancho: 6,
      nudo: -2.4,
      a: [x0 + 3.5, NIVEL.cabecera + LISTON.alto, zDe(0) - 0.48],
      atado: otro !== null,
      luz: luzDe('contador-del-cinco'),
    }),
  ];
}

/** Las palabras que siguen a la cabecera de la clase, apretadas. */
const APRETADAS = { cuantas: 22, paso: 5.45 / 22 } as const;
/** A qué altura queda, entre ellas, la que está a tantos bytes del principio. */
const zApretada = (byte: number): number => zDe(16) - FILA / 2 + ((byte - 16) / 8 + 0.5) * APRETADAS.paso;
const FUNCIONES = { destruir: 48, llamar: 128, recorrer: 184 } as const;
/** Las casillas de los nombres de los campos: dos pequeñas y otra en la que cabe `__call__`. */
const CASILLAS = [
  { x: 0.95, ancho: 1.8 },
  { x: 2.8, ancho: 1.8 },
  { x: 6.25, ancho: 5 },
] as const;
const Z_DE_LOS_NOMBRES = zDe(56) - 0.1;

function laClase(estado: Estado): readonly Solido[] {
  const { clase, particula, mira } = estado;
  const x0 = X.clase;
  const enMedio = x0 + PALABRA / 2;
  const luzDe = (id: string): number => (mira === id ? 1 : 0);
  const luzDeClase = mira === 'clase' ? 0.5 : 0;
  const funcion = (id: keyof typeof FUNCIONES, dice: string): Solido =>
    caja(
      id,
      id,
      [enMedio, NIVEL.dentro + 0.3, zApretada(FUNCIONES[id])],
      [PALABRA - 0.6, 0.4, 1.22],
      'papel',
      {
        impresos: [letra(dice, 1.02)],
        luz: luzDe(id),
        ...SUBE,
      },
    );
  const nombres = ['v', 'x', clase.tercero ?? ''];
  return [
    escalon(
      'clase-escalon',
      'clase',
      [x0 - 0.15, x0 + PALABRA + 0.05],
      [16, 16 + (5.45 / FILA) * 8],
      NIVEL.dentro,
      {
        luz: luzDeClase,
      },
    ),
    {
      ...caja(
        'clase-palabras',
        'clase',
        [enMedio, NIVEL.dentro, zApretada(16)],
        [PALABRA - 0.1, 0.2, APRETADAS.paso - 0.07],
        'papel',
        { tono: -0.12 },
      ),
      copias: { cuantas: [1, 1, APRETADAS.cuantas], paso: [0, 0, APRETADAS.paso] },
    },
    ...cabecera({
      x0,
      dice: [clase.contador, '0', '0', 'tipo type'],
      ids: ['contador-de-la-clase', 'desborde-de-la-clase', 'marcas-de-la-clase', 'tipo-de-la-clase'],
      pieza: 'cabecera-de-la-clase',
      luzDe: (id) => Math.max(luzDe(id), luzDeClase),
    }),
    funcion('destruir', 'tp_dealloc'),
    funcion('llamar', clase.seLlama ? 'tp_call' : 'tp_call 0'),
    funcion('recorrer', 'tp_traverse'),

    // Los nombres de los campos, en el mismo orden que los huecos. La que tiene `__slots__` no los necesita.
    ...siEsta(!particula.apretada, [
      caja(
        'nombres-tablero',
        'nombres',
        [enMedio, 0, Z_DE_LOS_NOMBRES],
        [PALABRA + 0.2, NIVEL.relleno, 1.3],
        'carton',
      ),
      ...CASILLAS.map(({ x, ancho }, i) =>
        caja(
          `nombre-${String(i)}`,
          'nombres',
          [x0 + x, NIVEL.relleno, Z_DE_LOS_NOMBRES],
          [ancho, 0.3, 1.1],
          'papel',
          {
            tono: nombres[i] === '' ? -0.4 : 0,
            impresos: nombres[i] === '' ? [] : [letra(nombres[i] ?? '', 0.98)],
            luz: luzDe('nombres'),
            ...SUBE,
          },
        ),
      ),
    ]),

    // Encima, los nombres que tienen clases. El sitio de `Otra` está vacío hasta que hace falta.
    caja('clase-tablero', 'clase', [enMedio, 0, zDe(-20)], [PALABRA + 0.2, TABLERO, 3.95], 'carton'),
    ...nombre({
      id: 'clase-nombre',
      pieza: 'cabecera-de-la-clase',
      dice: 'Particula',
      en: [enMedio, TABLERO, zDe(-12.5)],
      ancho: 7.6,
      nudo: -3.2,
      a: [x0 + 1.3, NIVEL.cabecera + LISTON.alto, zDe(0) - 0.35],
      atado: clase.nombre,
      luz: luzDe('cabecera-de-la-clase'),
    }),
    ...laOtraClase(clase.otra, luzDe('puntero-al-tipo')),

    ...elCordelDelTipo(particula, luzDe('puntero-al-tipo')),
  ];
}

const Z_DE_LA_OTRA = zDe(-27.5);

/** De la clase `Otra` basta con ver su contador, que sube con la partícula que se le pasa. */
const laOtraClase = (contador: string | null, luz: number): readonly Solido[] =>
  siEsta(contador !== null, [
    caja(
      'otra',
      'clase',
      [X.clase + PALABRA / 2, 0, Z_DE_LA_OTRA],
      [PALABRA + 0.2, NIVEL.dentro, 1.7],
      'resina',
      SUBE,
    ),
    caja('otra-contador', 'clase', [X.clase + 2.2, NIVEL.dentro, Z_DE_LA_OTRA], [4.1, 0.4, 1.2], 'cobre', {
      impresos: [letra(contador ?? '', 1.02)],
      luz,
      ...SUBE,
    }),
    caja('otra-nombre', 'clase', [X.clase + 6.5, NIVEL.dentro, Z_DE_LA_OTRA], [4.3, 0.3, 1.2], 'papel', {
      impresos: [letra('Otra', 1.02)],
      ...SUBE,
    }),
  ]);

/**
 * El cordel del tipo pasa entre el número de sus dos palabras, pegado a ellos para no taparlos, y por el hueco que hay
 * delante de la clase.
 */
function elCordelDelTipo({ tipo, queda }: LaParticula, luz: number): readonly Solido[] {
  const tendida = tipo !== 'object' && queda !== 'nada';
  const [y, z, hueco] = [NIVEL.cabecera + LISTON.alto + 0.05, zDe(4) + 0.06, X.clase - 0.6];
  const [borde, bajo] = [X.particula + PALABRA, NIVEL.cabecera + 0.24];
  const hasta: V3 =
    tipo === 'Otra'
      ? [X.clase + 0.5, NIVEL.dentro + LISTON.alto, Z_DE_LA_OTRA]
      : [X.clase + 0.35, NIVEL.cabecera + LISTON.alto, zDe(0) + 0.2];
  return flechaConCodos(
    'tipo-cordel',
    'puntero-al-tipo',
    [
      [borde - 0.5, y, zDe(8) - 0.1],
      [borde + 0.05, y, z],
      [borde + 0.2, bajo, z],
      [hueco, bajo, z],
      [hueco, y, hasta[2]],
      hasta,
    ],
    { tendida, radio: 0.13 },
    { luz: tendida ? Math.max(luz, 0.15) : 0, ...(tendida && SUBE) },
  );
}

/** Las tres cabeceras van sobre negro y a la misma altura: son los 16 bytes con los que empieza cualquier objeto. */
const lasFranjas = (): readonly Solido[] =>
  (
    [
      ['cinco', X.entero - 0.15, X.entero + PALABRA + 0.05],
      ['cabecera', X.particula, X.particula + PALABRA + NUMEROS],
      ['cabecera-de-la-clase', X.clase - 0.15, X.clase + PALABRA + 0.05],
    ] as const
  ).map(([pieza, de, a]) =>
    escalon(`franja-${pieza}`, pieza, [de, a], [0, 16], NIVEL.cabecera, { material: 'resina' }),
  );

const SOBRE = LISTON.alto + 0.05;
/** Dónde se para el intérprete a leer: a un lado de lo que lee, para no taparlo. */
const DONDE: Readonly<Record<Lectura, V3>> = {
  contador: [X.particula + 3.8, NIVEL.cabecera + SOBRE, zDe(0)],
  clase: [X.clase + 3.7, NIVEL.cabecera + SOBRE, zDe(0)],
  destruir: [X.clase + 0.9, NIVEL.dentro + 0.3 + SOBRE, zApretada(FUNCIONES.destruir)],
  llamar: [X.clase + 0.9, NIVEL.dentro + 0.3 + SOBRE, zApretada(FUNCIONES.llamar)],
  recorrer: [X.clase + 0.9, NIVEL.dentro + 0.3 + SOBRE, zApretada(FUNCIONES.recorrer)],
  nombres: [X.clase + CASILLAS[1].x, NIVEL.relleno + 0.35, Z_DE_LOS_NOMBRES - 0.75],
  'valor-x': [X.particula + 7.9, NIVEL.dentro + SOBRE, zDe(CON_SITIO.x)],
};

/** Una bola de oro va por donde va el intérprete. Cuando no hace falta, espera en el suelo. */
const elInterprete = ({ lee }: Estado): Solido => ({
  id: 'interprete',
  forma: 'esfera',
  en: lee === undefined ? [X.particula + PALABRA / 2, 0.05, zDe(8)] : DONDE[lee],
  mide: lee === undefined ? [0.02, 0.02, 0.02] : [0.6, 0.6, 0.6],
  material: 'oro',
});

const todo = (estado: Estado): readonly Solido[] => [
  ...lasFranjas(),
  ...elEntero(estado),
  ...laColumna(estado),
  ...laParticula(estado),
  ...laClase(estado),
  elInterprete(estado),
];

const { pose: POSE } = conCamara(todo(REPOSO), { grados: -6, altura: 52 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todo(estado) });
