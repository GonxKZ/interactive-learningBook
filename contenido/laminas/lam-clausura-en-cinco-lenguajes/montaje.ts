/**
 * Cinco bandejas, una por lenguaje, y una ficha dorada con un 3, que es la variable. Lo que está dentro de una bandeja va
 * en la función. Lo que está delante, en el papel, es de otro, y desde dentro solo se llega a ello por un hilo. Al fondo,
 * el código, que es uno para todas.
 *
 * En el recorrido cada lenguaje captura la variable cuando le toca.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, tarjeta } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const RECORRIDOS = {
  'copiar-o-compartir': [
    'en-java/copia',
    'en-rust/llevado',
    'en-cpython/celda',
    'en-lua/abierto',
    'en-c/contexto',
  ],
} as const;
type Tocada = (typeof RECORRIDOS)['copiar-o-compartir'][number];
const LENGUAJES = ['en-c', 'en-java', 'en-cpython', 'en-rust', 'en-lua'] as const;
type Lenguaje = (typeof LENGUAJES)[number];

export interface Estado {
  /** Los que ya han capturado la variable. */
  readonly listos: ReadonlySet<Lenguaje>;
  readonly toca: Tocada | null;
}
const lenguajeDe = (pieza: Tocada): Lenguaje => {
  const suyo = LENGUAJES.find((uno) => pieza.startsWith(`${uno}/`));
  if (suyo === undefined) throw new RangeError(`«${pieza}» no es de ningún lenguaje`);
  return suyo;
};
export const REPOSO: Estado = { listos: new Set(LENGUAJES), toca: null };
export const estadoDelPaso = ((nombre, paso) => {
  const suyo = RECORRIDOS[suRecorrido(RECORRIDOS, nombre)];
  const toca = suPaso(suyo, paso);
  return { listos: new Set(suyo.slice(0, paso + 1).map(lenguajeDe)), toca };
}) satisfies EstadoDelPaso<Estado>;

/* ---- La mesa ---- */

const NOMBRES: Readonly<
  Record<Lenguaje, { readonly nombre: string; readonly ancho: number; readonly cuerpo?: number }>
> = {
  'en-c': { nombre: 'C', ancho: 10.2 },
  'en-java': { nombre: 'Java', ancho: 6.6 },
  'en-cpython': { nombre: 'CPython', ancho: 9.6 },
  'en-rust': { nombre: 'Rust', ancho: 9.6 },
  'en-lua': { nombre: 'Lua, clox y L', ancho: 10.8, cuerpo: 1.12 },
};
const HUECO = 1.3;
const ANCHO = LENGUAJES.reduce((van, cual) => van + NOMBRES[cual].ancho, (LENGUAJES.length - 1) * HUECO);
/** El centro de cada lenguaje, de izquierda a derecha. */
const CENTRO = ((): Readonly<Record<Lenguaje, number>> => {
  let van = -ANCHO / 2;
  const sitios = LENGUAJES.map((cual): readonly [Lenguaje, number] => {
    const { ancho } = NOMBRES[cual];
    const centro = van + ancho / 2;
    van += ancho + HUECO;
    return [cual, centro];
  });
  const de = (cual: Lenguaje): number => sitios.find(([uno]) => uno === cual)?.[1] ?? 0;
  return {
    'en-c': de('en-c'),
    'en-java': de('en-java'),
    'en-cpython': de('en-cpython'),
    'en-rust': de('en-rust'),
    'en-lua': de('en-lua'),
  };
})();

const SUELO = 0.6;
/** Las bandejas van detrás y lo de fuera, delante. */
const FILA = { dentro: -2.2, medio: 1.1, fuera: 4.4 } as const;
const FONDO = { detras: -9.2, delante: 6.4 } as const;

const INCLINADA = 48;
const EN_ALTO = { y: 5.2, z: -7.1 } as const;
const HONDO_CODIGO = 5.9;
/** Un punto de la barra: a cuánto está de su centro hacia abajo, y cuánto levanta sobre ella. */
function enElCodigo(x: number, baja: number, sube: number): V3 {
  const g = (INCLINADA * Math.PI) / 180;
  return [
    x,
    EN_ALTO.y - baja * Math.sin(g) + sube * Math.cos(g),
    EN_ALTO.z + baja * Math.cos(g) + sube * Math.sin(g),
  ];
}
/** Donde llega un hilo: justo encima de su borde de abajo. */
const alCodigo = (x: number): V3 => enElCodigo(x, HONDO_CODIGO / 2 - 0.35, 0.45);

const mesa: readonly Solido[] = [
  caja(
    'mesa',
    null,
    [0, 0, (FONDO.detras + FONDO.delante) / 2],
    [ANCHO + 2, SUELO, FONDO.delante - FONDO.detras],
    'carton',
    { canto: 0.2 },
  ),
  caja('codigo/pie', 'codigo', [0, SUELO, EN_ALTO.z - 0.7], [ANCHO, EN_ALTO.y - 1.2, 0.9], 'plastico'),
  caja('codigo', 'codigo', [0, EN_ALTO.y, EN_ALTO.z], [ANCHO, 0.4, HONDO_CODIGO], 'resina', {
    giro: [INCLINADA, 0, 0],
    impresos: [
      letra('código: leer n, sumar 1, devolverlo', 1.85, [0, -1.8], { letra: 'interfaz', tinta: 'claro' }),
    ],
  }),
  // Los nombres van al pie del código, encima de donde llegan los hilos: así se leen también de cerca.
  ...LENGUAJES.map((cual) => {
    const { nombre, ancho, cuerpo = 1.4 } = NOMBRES[cual];
    const [x, y, z] = enElCodigo(CENTRO[cual], 0.75, 0.4);
    return tarjeta(
      `${cual}/nombre`,
      cual,
      [x, y, z],
      { renglones: [nombre], cuerpo, ancho: ancho - 0.4, fondo: 2.6, letra: 'interfaz', grosor: 0.15 },
      { giro: [INCLINADA, 0, 0] },
    );
  }),
];

/* ---- Las formas ---- */

interface Suelto {
  readonly luz?: number;
  readonly material?: Material;
}
/** La bandeja de una función: un fondo y cuatro bordes. Lo que va dentro es suyo. */
function bandejaDe(
  id: string,
  pieza: string,
  [x, y, z]: V3,
  [ancho, fondo]: readonly [number, number],
  { luz = 0, material = 'silicio' }: Suelto = {},
): readonly Solido[] {
  const [borde, alto] = [0.28, 1];
  return [
    caja(`${id}/fondo`, pieza, [x, y, z], [ancho, 0.25, fondo], material, { luz }),
    ...[-1, 1].flatMap((lado) => [
      caja(
        `${id}/costado-${String(lado)}`,
        pieza,
        [x + lado * (ancho / 2 - borde / 2), y, z],
        [borde, alto, fondo],
        material,
        { luz },
      ),
      caja(
        `${id}/frente-${String(lado)}`,
        pieza,
        [x, y, z + lado * (fondo / 2 - borde / 2)],
        [ancho, alto, borde],
        material,
        { luz },
      ),
    ]),
  ];
}

const FICHA: V3 = [2.1, 0.9, 2.1];
/** La variable, esté donde esté. */
const variable = (
  id: string,
  pieza: string,
  en: V3,
  { luz = 0, vale = '3' }: Suelto & { vale?: string } = {},
): Solido => caja(id, pieza, en, FICHA, 'oro', { luz, canto: 0.18, impresos: [letra(vale, 1.6)] });

/** Un hueco de la pila o del montón, en el que cabe la variable. */
const hueco = (id: string, pieza: string, en: V3, { luz = 0, material = 'papel' }: Suelto = {}): Solido =>
  caja(id, pieza, en, [2.7, 0.3, 2.7], material, { luz });

/** Una dirección guardada: una ficha de cobre de la que sale un hilo. */
const direccion = (id: string, pieza: string, en: V3, ancho: number, texto: string, luz = 0): Solido =>
  caja(id, pieza, en, [ancho, 0.6, 1.9], 'cobre', {
    luz,
    impresos: texto === '' ? [] : [letra(texto, 0.95)],
  });

interface DeUno {
  readonly x: number;
  readonly listo: boolean;
  /** Si es de quien se habla, y de cuál de sus piezas. */
  readonly luz: (pieza: Tocada) => number;
}
const FINO = { radio: 0.12, material: 'estaño' } as const;

/* ---- C ---- */

function enC({ x, listo, luz }: DeUno): readonly Solido[] {
  const y = SUELO + 0.25;
  const viva = luz('en-c/contexto');
  const fuera: V3 = [x + 2.3, SUELO, FILA.fuera];
  return [
    ...bandejaDe('en-c/funcion', 'en-c', [x, SUELO, FILA.dentro], [10, 3]),
    direccion('en-c/puntero', 'en-c/puntero', [x - 2.6, y, FILA.dentro], 4, 'codigo'),
    direccion('en-c/contexto', 'en-c/contexto', [x + 2.05, y, FILA.dentro], 5.1, 'contexto', viva),
    ...flecha(
      'en-c/al-codigo',
      'en-c/puntero',
      [x - 2.6, y + 0.6, FILA.dentro - 0.75],
      alCodigo(x - 2.6),
      { arco: 0.9, radio: 0.15 },
      { luz: 0 },
    ),
    hueco('en-c/monton', 'en-c/contexto', fuera, { material: 'aluminio' }),
    variable('en-c/variable', 'en-c/contexto', [fuera[0], SUELO + 0.3, fuera[2]], { luz: viva }),
    ...flecha(
      'en-c/al-contexto',
      'en-c/contexto',
      [x + 2.05, y + 0.6, FILA.dentro + 0.75],
      [fuera[0], SUELO + 1.2, fuera[2] - 1],
      { arco: 1.4, radio: 0.15, tendida: listo },
      { luz: viva },
    ),
    ...flecha(
      'en-c/contexto-al-codigo',
      'en-c/contexto',
      [x + 3.6, y + 0.6, FILA.dentro - 0.75],
      alCodigo(x + 3.6),
      { arco: 0.9, ...FINO },
      { luz: viva * 0.5 },
    ),
  ];
}

/* ---- Java ---- */

function enJava({ x, listo, luz }: DeUno): readonly Solido[] {
  const viva = luz('en-java/copia');
  const original: V3 = [x, SUELO + 0.3, FILA.fuera];
  const dentro: V3 = [x, SUELO + 0.25, FILA.dentro];
  return [
    ...bandejaDe('en-java/funcion', 'en-java', [x, SUELO, FILA.dentro], [4, 3.2]),
    hueco('en-java/marco', 'en-java', [x, SUELO, FILA.fuera]),
    variable('en-java/original', 'en-java', original, { luz: viva * 0.35 }),
    // La copia sale del original, y a partir de ahí hay dos. El hilo solo está mientras se copia: después no las une nada.
    variable('en-java/copia', 'en-java/copia', listo ? dentro : original, { luz: viva }),
    ...flecha(
      'en-java/de-una-a-otra',
      'en-java/copia',
      [x + 0.6, SUELO + 1.2, FILA.fuera - 0.95],
      [x + 0.6, SUELO + 1.15, FILA.dentro + 0.95],
      { arco: 1.3, ...FINO, tendida: viva > 0 },
      { luz: viva },
    ),
    ...flecha(
      'en-java/al-codigo',
      'en-java/copia',
      [x, SUELO + 1.15, FILA.dentro - 0.95],
      alCodigo(x),
      { arco: 0.9, ...FINO, tendida: listo },
      { luz: viva * 0.5 },
    ),
  ];
}

/* ---- CPython ---- */

function enCPython({ x, listo, luz }: DeUno): readonly Solido[] {
  const viva = luz('en-cpython/celda');
  const celda: V3 = [x, SUELO, FILA.fuera];
  return [
    // Las dos funciones del principio del capítulo, cada una con su tupla. La celda es la misma.
    ...[-1, 1].flatMap((lado, i) => {
      const cx = x + lado * 2.75;
      return [
        ...bandejaDe(`en-cpython/funcion-${String(i)}`, 'en-cpython', [cx, SUELO, FILA.dentro], [3.9, 2.8]),
        direccion(`en-cpython/lleva-${String(i)}`, 'en-cpython', [cx, SUELO + 0.25, FILA.dentro], 2.6, ''),
        caja(
          `en-cpython/tupla-${String(i)}`,
          'en-cpython/tupla',
          [cx, SUELO, FILA.medio],
          [2.6, 0.8, 1.5],
          'cobre',
          {
            tono: -0.2,
          },
        ),
        ...flecha(
          `en-cpython/a-la-tupla-${String(i)}`,
          'en-cpython',
          [cx, SUELO + 0.85, FILA.dentro + 0.3],
          [cx, SUELO + 0.8, FILA.medio - 0.2],
          { arco: 0.8, radio: 0.13 },
          { luz: 0 },
        ),
        ...flecha(
          `en-cpython/a-la-celda-${String(i)}`,
          'en-cpython/tupla',
          [cx, SUELO + 0.8, FILA.medio + 0.3],
          [x + lado * 1.6, SUELO + 0.95, FILA.fuera - 0.3],
          { arco: 0.8, radio: 0.13, tendida: listo },
          { luz: viva },
        ),
      ];
    }),
    ...bandejaDe('en-cpython/celda', 'en-cpython/celda', celda, [3.5, 3], {
      material: 'electrodo',
      luz: viva * 0.5,
    }),
    // Al tocarle, una de las dos cambia la variable, y la otra lo ve.
    variable('en-cpython/variable', 'en-cpython/celda', [x, SUELO + 0.25, FILA.fuera], {
      luz: viva,
      vale: viva > 0 ? '4' : '3',
    }),
    ...flecha(
      'en-cpython/al-codigo',
      'en-cpython/celda',
      [x, SUELO + 1.15, FILA.fuera - 0.95],
      alCodigo(x),
      { arco: 1.5, ...FINO, tendida: listo },
      { luz: viva * 0.5 },
    ),
  ];
}

/* ---- Rust ---- */

function enRust({ x, listo, luz }: DeUno): readonly Solido[] {
  const viva = luz('en-rust/llevado');
  const [presta, lleva] = [x - 2.5, x + 2.5];
  const dentro: V3 = [lleva, SUELO + 0.25, FILA.dentro];
  return [
    ...bandejaDe('en-rust/que-presta', 'en-rust', [presta, SUELO, FILA.dentro], [4.2, 3.2]),
    direccion('en-rust/prestado', 'en-rust/prestado', [presta, SUELO + 0.25, FILA.dentro], 2.9, '&n'),
    hueco('en-rust/marco', 'en-rust/prestado', [presta, SUELO, FILA.fuera]),
    variable('en-rust/variable', 'en-rust/prestado', [presta, SUELO + 0.3, FILA.fuera]),
    ...flecha(
      'en-rust/a-la-variable',
      'en-rust/prestado',
      [presta, SUELO + 0.85, FILA.dentro + 0.75],
      [presta, SUELO + 1.2, FILA.fuera - 1],
      { arco: 1.4, radio: 0.15, tendida: listo },
      { luz: 0 },
    ),
    ...flecha(
      'en-rust/prestado-al-codigo',
      'en-rust/prestado',
      [presta, SUELO + 0.85, FILA.dentro - 0.75],
      alCodigo(presta),
      { arco: 0.9, ...FINO },
      { luz: 0 },
    ),
    // Con `move` no queda copia fuera: el hueco se vacía.
    ...bandejaDe('en-rust/que-se-lleva', 'en-rust', [lleva, SUELO, FILA.dentro], [4.2, 3.2]),
    hueco('en-rust/marco-vacio', 'en-rust/llevado', [lleva, SUELO, FILA.fuera], { luz: viva * 0.4 }),
    variable('en-rust/llevado', 'en-rust/llevado', listo ? dentro : [lleva, SUELO + 0.3, FILA.fuera], {
      luz: viva,
    }),
    ...flecha(
      'en-rust/llevado-al-codigo',
      'en-rust/llevado',
      [lleva, SUELO + 1.15, FILA.dentro - 0.95],
      alCodigo(lleva),
      { arco: 0.9, ...FINO, tendida: listo },
      { luz: viva * 0.5 },
    ),
  ];
}

/* ---- Lua ---- */

/** Las ranuras de la pila que se dibujan. La variable está en la primera. */
const RANURAS = 3;

function enLua({ x, listo, luz }: DeUno): readonly Solido[] {
  const viva = luz('en-lua/abierto');
  const [abierto, cerrado] = [x - 2.5, x + 2.5];
  const ranura = (i: number): V3 => [x - 3.3 + i * 2.9, SUELO, FILA.fuera];
  const copa = (id: string, pieza: string, cx: number, encendida: number): Solido => ({
    id,
    pieza,
    forma: 'vaso',
    en: [cx, SUELO, FILA.medio - 0.3],
    mide: [3.2, 0.9, 3.2],
    pared: 0.35,
    material: 'electrodo',
    luz: encendida,
  });
  return [
    // La misma función, con la variable todavía en la pila y cuando ya se ha mudado a su objeto.
    ...[abierto, cerrado].flatMap((cx, i) => [
      ...bandejaDe(`en-lua/funcion-${String(i)}`, 'en-lua', [cx, SUELO, FILA.dentro - 1], [3.9, 2.4]),
      direccion(`en-lua/lleva-${String(i)}`, 'en-lua', [cx, SUELO + 0.25, FILA.dentro - 1], 2.6, ''),
      ...flecha(
        `en-lua/al-upvalue-${String(i)}`,
        'en-lua',
        [cx, SUELO + 0.85, FILA.dentro - 0.8],
        [cx, SUELO + 0.9, FILA.medio - 1.7],
        { arco: 0.8, radio: 0.13 },
        { luz: 0 },
      ),
    ]),
    copa('en-lua/abierto', 'en-lua/abierto', abierto, viva),
    copa('en-lua/cerrado', 'en-lua/cerrado', cerrado, 0),
    direccion('en-lua/que-ranura', 'en-lua/abierto', [abierto, SUELO + 0.3, FILA.medio - 0.3], 1.8, '', viva),
    variable('en-lua/valor-cerrado', 'en-lua/cerrado', [cerrado, SUELO + 0.3, FILA.medio - 0.3]),
    ...Array.from({ length: RANURAS }, (_, i) =>
      hueco(`en-lua/ranura-${String(i)}`, 'en-lua/abierto', ranura(i), { luz: i === 0 ? viva * 0.4 : 0 }),
    ),
    variable('en-lua/variable', 'en-lua/abierto', [ranura(0)[0], SUELO + 0.3, FILA.fuera], { luz: viva }),
    ...flecha(
      'en-lua/a-la-ranura',
      'en-lua/abierto',
      [abierto, SUELO + 0.9, FILA.medio],
      [ranura(0)[0], SUELO + 1.2, FILA.fuera - 1],
      { arco: 1.1, radio: 0.15, tendida: listo },
      { luz: viva },
    ),
    // El código de cada una llega a la variable por el suyo, esté abierto o cerrado.
    ...flecha(
      'en-lua/abierto-al-codigo',
      'en-lua/abierto',
      [abierto + 1.2, SUELO + 0.9, FILA.medio - 0.9],
      alCodigo(abierto + 1.7),
      { arco: 1.6, ...FINO, tendida: listo },
      { luz: viva * 0.5 },
    ),
    ...flecha(
      'en-lua/cerrado-al-codigo',
      'en-lua/cerrado',
      [cerrado + 1.2, SUELO + 0.9, FILA.medio - 0.9],
      alCodigo(cerrado + 1.2),
      { arco: 1.6, ...FINO },
      { luz: 0 },
    ),
    // Al salir la variable de su ámbito, el valor pasa de la pila al propio objeto.
    ...flecha(
      'en-lua/se-cierra',
      'en-lua/cerrado',
      [abierto + 1.6, SUELO + 0.6, FILA.medio - 0.3],
      [cerrado - 1.6, SUELO + 0.6, FILA.medio - 0.3],
      { arco: 0.5, ...FINO },
      { luz: 0 },
    ),
  ];
}

const DIBUJO: Readonly<Record<Lenguaje, (uno: DeUno) => readonly Solido[]>> = {
  'en-c': enC,
  'en-java': enJava,
  'en-cpython': enCPython,
  'en-rust': enRust,
  'en-lua': enLua,
};

/**
 * Al despiezarla, lo que lleva cada función se levanta entero, y así los hilos siguen llegando a donde llegaban. Los que
 * van al código se quedan con él: si subieran, su punta taparía los nombres.
 */
const seAparta = ({ id, pieza }: Solido): V3 =>
  pieza?.includes('/') === true && !id.includes('al-codigo') ? [0, 1.6, 0] : [0, 0.4, 0];

const solidosDe = ({ listos, toca }: Estado): readonly Solido[] => [
  ...mesa,
  ...LENGUAJES.flatMap((cual) =>
    DIBUJO[cual]({
      x: CENTRO[cual],
      listo: listos.has(cual),
      luz: (pieza) => (toca === pieza ? 1 : 0),
    }),
  ).map((solido): Solido => ({ aparte: seAparta(solido), ...solido })),
];

const { pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 44 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
