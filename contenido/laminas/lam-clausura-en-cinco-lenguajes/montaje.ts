/**
 * Cinco lenguajes y la misma variable, una `n` que vale 3, en tres escalones. En el de arriba está la función, con lo que
 * lleva dentro. En el de en medio, lo que está en el montón. En el de abajo, la pila, con la hoja de `contador`, que es
 * quien la ha creado y todavía no ha vuelto. Detrás, el código, que es uno para todas.
 *
 * Una ficha dorada es un valor. Una de cobre es una dirección, y de ella sale un hilo hasta lo que señala.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, dePie, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/* ---- Cómo puede estar cada lenguaje ---- */

/** De quién es la hoja de la pila. Cuando `contador` vuelve no hay ninguna, hasta que llega otra llamada. */
type Hoja = 'contador' | 'otra llamada' | null;

interface EnC {
  readonly hoja: Hoja;
  /** Lo que se lee en la estructura, o `null` si ya no está. */
  readonly dice: string | null;
  readonly contexto: 'bloque' | 'pila' | 'nulo';
  /** Lo que hay en el bloque de `malloc`. Sin nada dentro, está libre. */
  readonly bloque: readonly string[] | null;
  /** Los que ya no tienen quien los libere. */
  readonly perdidos: number;
  /** Lo que hay en la pila, en el sitio de `n`. */
  readonly enLaPila: string | null;
  /** Si en la hoja hay otra copia de la estructura. */
  readonly copia: boolean;
}
interface EnJava {
  readonly hoja: Hoja;
  readonly dice: string;
  /** Las variables de quien la crea. */
  readonly fuera: readonly string[];
  /** Los campos del objeto, o `null` si no se ha creado. */
  readonly campos: readonly string[] | null;
  /** Lo que hay en el array, si lo que se captura es uno. */
  readonly array: string | null;
  /** Si lleva puesto el `final` que exige el compilador. */
  readonly sello: boolean;
}
type Cual = 'una' | 'otra';
interface Funcion {
  readonly dice: string;
  readonly usa: readonly Cual[];
  /** `lee` no ejecuta el código del atril, así que de ella no sale ningún hilo hacia él. */
  readonly suCodigoEsOtro?: true;
}
interface EnCPython {
  readonly hoja: Hoja;
  readonly fuera: string | null;
  readonly funciones: readonly [Funcion | null, Funcion | null];
  /** Lo que hay en cada celda: un valor, nada todavía (`''`) o el hueco que deja al liberarse (`libre`). */
  readonly celdas: Readonly<Partial<Record<Cual, string>>>;
}
/** Abierto, mira a una ranura de la pila. Cerrado, el valor está dentro. */
type Enlace = { readonly mira: 0 | 1 } | { readonly dentro: string };
interface EnLua {
  readonly hoja: Hoja;
  readonly ranuras: readonly string[];
  readonly funciones: readonly [Funcion | null, Funcion | null];
  readonly enlaces: Readonly<Partial<Record<Cual, Enlace>>>;
}
interface EnRust {
  readonly hoja: Hoja;
  readonly fuera: readonly string[];
  readonly prestada: string | null;
  readonly llevada: string | null;
  readonly campos: readonly string[];
  /** Si lo que se lleva es un vector, dónde están sus tres números. */
  readonly vector: 'fuera' | 'dentro' | null;
}
export interface Estado {
  readonly c: EnC;
  readonly java: EnJava;
  readonly cpython: EnCPython;
  readonly lua: EnLua;
  readonly rust: EnRust;
  /** Lo que acaba de cambiar o se está mirando, por su nombre. */
  readonly luce: readonly string[];
}

const SUMA: Funcion = { dice: 'suma', usa: ['una'] };
const LEE: Funcion = { dice: 'lee', usa: ['una'], suCodigoEsOtro: true };
export const REPOSO: Estado = {
  c: {
    hoja: 'contador',
    dice: 'struct llamada',
    contexto: 'bloque',
    bloque: ['3'],
    perdidos: 0,
    enLaPila: null,
    copia: false,
  },
  java: { hoja: 'contador', dice: '() -> n + 1', fuera: ['3'], campos: ['3'], array: null, sello: false },
  cpython: { hoja: 'contador', fuera: null, funciones: [SUMA, LEE], celdas: { una: '3' } },
  lua: { hoja: 'contador', ranuras: ['3'], funciones: [SUMA, LEE], enlaces: { una: { mira: 0 } } },
  rust: {
    hoja: 'contador',
    fuera: ['3'],
    prestada: '|| n + 1',
    llevada: 'move || n + 1',
    campos: ['3'],
    vector: null,
  },
  luce: [],
};

interface Cambio {
  readonly c?: Partial<EnC>;
  readonly java?: Partial<EnJava>;
  readonly cpython?: Partial<EnCPython>;
  readonly lua?: Partial<EnLua>;
  readonly rust?: Partial<EnRust>;
  readonly luce?: readonly string[];
}
/** Lo que hay después de cada paso, si en cada uno solo cambia lo que se dice. La luz no se hereda. */
function seguir(...cambios: readonly Cambio[]): readonly Estado[] {
  let va = REPOSO;
  return cambios.map(({ c, java, cpython, lua, rust, luce = [] }) => {
    va = {
      c: { ...va.c, ...c },
      java: { ...va.java, ...java },
      cpython: { ...va.cpython, ...cpython },
      lua: { ...va.lua, ...lua },
      rust: { ...va.rust, ...rust },
      luce,
    };
    return va;
  });
}

const DOS: readonly Cual[] = ['una', 'otra'];
const VUELTA = { hoja: null } as const;

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  vuelve: seguir(
    { c: VUELTA, luce: ['en-c/n', 'en-c/al-contexto'] },
    { java: { ...VUELTA, fuera: [] }, luce: ['en-java/campo-0'] },
    { cpython: VUELTA, luce: ['en-cpython/valor-una'] },
    { lua: { ...VUELTA, ranuras: [], enlaces: { una: { dentro: '3' } } }, luce: ['en-lua/valor-una'] },
    { rust: { ...VUELTA, fuera: [], prestada: null }, luce: ['en-rust/campo-0'] },
  ),
  'sin-capturar': seguir(
    { c: { contexto: 'nulo', bloque: null }, luce: ['en-c/contexto'] },
    { java: { campos: [], dice: '() -> 7' } },
    { cpython: { fuera: '3', funciones: [{ dice: 'suma', usa: [] }, null], celdas: {} } },
    { lua: { funciones: [{ dice: 'suma', usa: [] }, null], enlaces: {} } },
    { rust: { prestada: null, llevada: '|| 7', campos: [] } },
  ),
  'dos-variables': seguir(
    { c: { bloque: ['3', '4'] }, luce: ['en-c/m'] },
    { java: { fuera: ['3', '4'], campos: ['3', '4'], dice: '() -> n + m' }, luce: ['en-java/campo-1'] },
    {
      cpython: { funciones: [{ dice: 'suma', usa: DOS }, null], celdas: { una: '3', otra: '4' } },
      luce: ['en-cpython/tupla-0/otra', 'en-cpython/valor-otra'],
    },
    {
      lua: {
        ranuras: ['3', '4'],
        funciones: [{ dice: 'suma', usa: DOS }, null],
        enlaces: { una: { mira: 0 }, otra: { mira: 1 } },
      },
      luce: ['en-lua/ranura-otra', 'en-lua/valor-otra'],
    },
    { rust: { fuera: ['3', '4'], campos: ['3', '4'], llevada: 'move || n + m' }, luce: ['en-rust/campo-1'] },
  ),
  'c-en-la-pila': seguir(
    { c: { contexto: 'pila', bloque: null, enLaPila: '3' }, luce: ['en-c/n', 'en-c/al-contexto'] },
    { c: { ...VUELTA, enLaPila: '4', dice: 'suma da 4' }, luce: ['en-c/n'] },
    { c: { hoja: 'otra llamada', enLaPila: '70', dice: 'struct llamada' }, luce: ['en-c/n'] },
    { c: { enLaPila: '71', dice: 'suma da 71' }, luce: ['en-c/n', 'en-c/al-contexto'] },
  ),
  'c-sin-liberar': seguir({ c: { ...VUELTA, dice: null }, luce: ['en-c/n'] }, { c: { perdidos: 2 } }),
  'c-dos-copias': seguir(
    { c: { hoja: 'otra llamada', copia: true }, luce: ['en-c/copia', 'en-c/de-la-copia'] },
    { c: { bloque: [], dice: null }, luce: ['en-c/de-la-copia'] },
    { c: { bloque: ['900'] }, luce: ['en-c/n', 'en-c/de-la-copia'] },
  ),
  'c-otro-contexto': seguir(
    { c: { ...VUELTA, bloque: ['hola'] }, luce: ['en-c/n'] },
    { c: { bloque: ['iola'], dice: 'suma escribe' }, luce: ['en-c/n'] },
  ),
  'java-la-copia': seguir(
    { java: { campos: null } },
    { java: { campos: ['3'] }, luce: ['en-java/campo-0'] },
    { java: { fuera: ['4'] }, luce: ['en-java/fuera-0'] },
    { java: { fuera: ['3'], sello: true } },
  ),
  'java-un-array': seguir(
    { java: { array: '3', dice: '() -> ++n[0]' }, luce: ['en-java/campo-0', 'en-java/al-array'] },
    { java: { array: '4' }, luce: ['en-java/dentro-del-array'] },
    { java: VUELTA, luce: ['en-java/dentro-del-array'] },
  ),
  'python-comparten': seguir(
    { cpython: { celdas: { una: '4' } }, luce: ['en-cpython/valor-una'] },
    { cpython: { funciones: [SUMA, { ...LEE, dice: 'lee da 4' }] }, luce: ['en-cpython/tupla-1/una'] },
  ),
  'python-otra-llamada': seguir(
    {
      cpython: {
        ...VUELTA,
        funciones: [SUMA, { dice: 'otra suma', usa: ['otra'] }],
        celdas: { una: '3', otra: '3' },
      },
      luce: ['en-cpython/valor-otra'],
    },
    { cpython: { celdas: { una: '5', otra: '3' } }, luce: ['en-cpython/valor-una'] },
  ),
  'python-se-sueltan': seguir(
    { cpython: { ...VUELTA, funciones: [null, LEE] }, luce: ['en-cpython/tupla-1/una'] },
    { cpython: { funciones: [null, null], celdas: { una: 'libre' } } },
  ),
  'python-vacia': seguir(
    { cpython: { funciones: [null, LEE], celdas: { una: '' } } },
    { cpython: { funciones: [null, { ...LEE, dice: 'NameError' }] } },
    {
      cpython: { funciones: [null, { ...LEE, dice: 'lee da 3' }], celdas: { una: '3' } },
      luce: ['en-cpython/valor-una'],
    },
  ),
  'lua-se-muda': seguir(
    { lua: { ranuras: ['4'] }, luce: ['en-lua/valor-una', 'en-lua/mira-una'] },
    { lua: { ...VUELTA, ranuras: [], enlaces: { una: { dentro: '4' } } }, luce: ['en-lua/valor-una'] },
    { lua: { hoja: 'otra llamada', ranuras: ['70'] }, luce: ['en-lua/de-otra'] },
    { lua: { enlaces: { una: { dentro: '5' } } }, luce: ['en-lua/valor-una'] },
  ),
  'lua-dos-enlaces': seguir(
    {
      lua: {
        funciones: [SUMA, { ...LEE, usa: ['otra'] }],
        enlaces: { una: { mira: 0 }, otra: { mira: 0 } },
      },
      luce: ['en-lua/mira-una', 'en-lua/mira-otra'],
    },
    {
      lua: { ...VUELTA, ranuras: [], enlaces: { una: { dentro: '3' }, otra: { dentro: '3' } } },
      luce: ['en-lua/valor-una', 'en-lua/valor-otra'],
    },
    { lua: { enlaces: { una: { dentro: '4' }, otra: { dentro: '3' } } }, luce: ['en-lua/valor-una'] },
  ),
  'rust-no-sale': seguir(
    { rust: { ...VUELTA, fuera: [] }, luce: ['en-rust/a-la-variable'] },
    { rust: { hoja: 'contador', fuera: ['3'], prestada: 'no compila' } },
  ),
  'rust-prestada': seguir(
    { rust: { fuera: ['10'], prestada: 'no compila' }, luce: ['en-rust/fuera-0'] },
    { rust: { prestada: null }, luce: ['en-rust/fuera-0'] },
  ),
  'rust-un-entero': seguir(
    { rust: { campos: ['5'], llevada: 'move || n += 1' }, luce: ['en-rust/campo-0'] },
    { rust: { fuera: ['103'] }, luce: ['en-rust/fuera-0'] },
  ),
  'rust-un-vector': seguir(
    { rust: { prestada: null, llevada: null, campos: [], fuera: [], vector: 'fuera' } },
    {
      rust: { vector: 'dentro', llevada: 'move || v.len()' },
      luce: ['en-rust/v', 'en-rust/a-los-elementos'],
    },
  ),
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/* ---- La escalera ---- */

const LENGUAJES = {
  c: { pieza: 'en-c', nombre: 'C', ancho: 8.6 },
  java: { pieza: 'en-java', nombre: 'Java', ancho: 5.8 },
  cpython: { pieza: 'en-cpython', nombre: 'CPython', ancho: 8.8 },
  lua: { pieza: 'en-lua', nombre: 'Lua, clox y L', ancho: 8.8 },
  rust: { pieza: 'en-rust', nombre: 'Rust', ancho: 8.8 },
} as const;
type Lenguaje = keyof typeof LENGUAJES;
const esLenguaje = (id: string): id is Lenguaje => id in LENGUAJES;
const TODOS: readonly Lenguaje[] = Object.keys(LENGUAJES).filter(esLenguaje);
const HUECO = 1;
const ANCHO = TODOS.reduce((van, cual) => van + LENGUAJES[cual].ancho, (TODOS.length - 1) * HUECO);
/** El centro de la columna de un lenguaje. */
const centroDe = (cual: Lenguaje): number =>
  TODOS.slice(0, TODOS.indexOf(cual)).reduce((van, otro) => van + LENGUAJES[otro].ancho + HUECO, -ANCHO / 2) +
  LENGUAJES[cual].ancho / 2;

const ESCALON = 1.1;
/** La cara de arriba de cada escalón, y por dónde pasa el medio de lo que lleva. */
const FUNCION = { y: 3 * ESCALON, z: -5.25, fondo: [-7, -3.6] } as const;
const MONTON = { y: 2 * ESCALON, z: 0.1, fondo: [-3.6, 1.8] } as const;
const PILA = { y: ESCALON, z: 3.7, fondo: [1.8, 5.6] } as const;

const escalon = (
  id: string,
  pieza: string | null,
  { y, fondo: [detras, delante] }: typeof FUNCION | typeof MONTON | typeof PILA,
  dice: string,
  tono: number,
): readonly Solido[] => [
  caja(id, pieza, [0, 0, (detras + delante) / 2], [ANCHO + 2, y, delante - detras], 'carton', {
    tono,
    canto: 0.08,
  }),
  dePie(`${id}/nombre`, pieza, [-ANCHO / 2 + 1.7, y - 0.98, delante], [4.4, 0.86, 0.06], 'papel', {
    renglones: [dice],
    cuerpo: 0.82,
    letra: 'interfaz',
  }),
];

const INCLINADA = 50;
const ATRIL = { y: 5.7, z: -8.55, fondo: 4.4 } as const;
/** Un punto del atril: lo que baja desde su centro y lo que levanta sobre él. */
function enElCodigo(x: number, baja: number, sube: number): V3 {
  const g = (INCLINADA * Math.PI) / 180;
  return [
    x,
    ATRIL.y - baja * Math.sin(g) + sube * Math.cos(g),
    ATRIL.z + baja * Math.cos(g) + sube * Math.sin(g),
  ];
}
const alCodigo = (x: number): V3 => enElCodigo(x, ATRIL.fondo / 2 - 0.16, 0.42);

const ESCALERA: readonly Solido[] = [
  ...escalon('pila', 'marco', PILA, 'la pila', -0.3),
  ...escalon('monton', null, MONTON, 'el montón', -0.1),
  ...escalon('funciones', null, FUNCION, 'la función', 0.12),
  caja('codigo/pie', 'codigo', [0, 0, ATRIL.z + 0.4], [ANCHO, ATRIL.y - 1, 0.9], 'plastico'),
  caja('codigo', 'codigo', [0, ATRIL.y, ATRIL.z], [ANCHO + 2, 0.4, ATRIL.fondo], 'resina', {
    giro: [INCLINADA, 0, 0],
    impresos: [
      letra('código: leer n, sumar 1 y devolverlo', 1.6, [0, -1.15], { letra: 'interfaz', tinta: 'claro' }),
    ],
  }),
  ...TODOS.map((cual) => {
    const { pieza, nombre, ancho } = LENGUAJES[cual];
    return tarjeta(
      `${pieza}/nombre`,
      pieza,
      enElCodigo(centroDe(cual), 0.85, 0.4),
      { renglones: [nombre], cuerpo: 1.2, ancho: ancho - 0.6, fondo: 1.7, letra: 'interfaz', grosor: 0.12 },
      { giro: [INCLINADA, 0, 0] },
    );
  }),
];

/* ---- Las formas ---- */

const queQuepa = (texto: string, cuerpo: number, ancho: number): number =>
  Math.min(cuerpo, (ancho - 0.4) / (texto.length * 0.43));

/** Una caja sin tapa. Lo que va dentro es suyo. */
function abierta(
  id: string,
  pieza: string,
  [x, y, z]: V3,
  [ancho, alto, fondo]: V3,
  material: Material,
): readonly Solido[] {
  const borde = 0.24;
  return [
    caja(`${id}/fondo`, pieza, [x, y, z], [ancho, 0.2, fondo], material),
    ...[-1, 1].flatMap((lado) => {
      const cual = lado < 0 ? 'a' : 'b';
      return [
        caja(
          `${id}/costado-${cual}`,
          pieza,
          [x + lado * (ancho / 2 - borde / 2), y, z],
          [borde, alto, fondo],
          material,
        ),
        caja(
          `${id}/frente-${cual}`,
          pieza,
          [x, y, z + lado * (fondo / 2 - borde / 2)],
          [ancho, alto, borde],
          material,
        ),
      ];
    }),
  ];
}

/** Por qué lado del cartel baja el hilo de una función, para que no pase por encima de la letra. */
type Lado = -1 | 0 | 1;
const PASO_DEL_HILO = 0.95;
/** De dónde sale ese hilo, en una ficha que mide lo que se dice. */
const salePor = (x: number, lado: Lado, anchoDeLaFicha: number): number =>
  x + lado * (anchoDeLaFicha / 2 - 0.2);

/** Una función: su caja, con lo que se lee en el cartel de delante. */
function funcion(
  id: string,
  pieza: string,
  x: number,
  ancho: number,
  dice: string,
  hilo: Lado = 0,
): readonly Solido[] {
  const falla = dice === 'no compila' || dice === 'NameError';
  const cuerpo = queQuepa(dice, 0.85, hilo === 0 ? ancho : ancho - PASO_DEL_HILO);
  return [
    ...abierta(id, pieza, [x, FUNCION.y, FUNCION.z], [ancho, 1, 2.6], 'tungsteno'),
    {
      ...dePie(
        `${id}/cartel`,
        pieza,
        [x, FUNCION.y + 0.03, FUNCION.z + 1.3],
        [ancho, 0.95, 0.1],
        falla ? 'resina' : 'papel',
      ),
      impresos: [letra(dice, cuerpo, [(-hilo * PASO_DEL_HILO) / 2, 0], falla ? { tinta: 'claro' } : {})],
    },
  ];
}
/** A la altura a la que van las fichas dentro de una función. */
const DENTRO = FUNCION.y + 0.2;

const valor = (id: string, pieza: string, en: V3, dice: string, luz: number): Solido => {
  const cuerpo = dice.length > 3 ? 1 : 1.25;
  return caja(id, pieza, en, [Math.max(1.9, dice.length * 0.43 * cuerpo + 0.5), 0.8, 1.9], 'oro', {
    luz,
    canto: 0.16,
    impresos: [letra(dice, cuerpo)],
  });
};
/** Adonde llega un hilo a la ficha de un valor: a una esquina de atrás, para no tapar lo que lleva escrito. */
const aSuEsquina = ([x, y, z]: V3, lado: -1 | 1 = 1): V3 => [x + lado * 0.68, y + 0.8, z - 0.68];
const direccion = (id: string, pieza: string, en: V3, ancho: number, dice: string, luz: number): Solido =>
  caja(id, pieza, en, [ancho, 0.5, 1.7], 'cobre', {
    luz,
    impresos: [letra(dice, queQuepa(dice, 0.85, ancho))],
  });
/** Un trozo de memoria que ya no es de nadie. */
const libre = (id: string, pieza: string, [x, y, z]: V3, ancho: number): Solido =>
  caja(id, pieza, [x, y, z], [ancho, 0.08, 2.5], 'papel', {
    tono: -0.12,
    impresos: [letra('libre', 0.8, [0, 0], { letra: 'interfaz' })],
  });
const bloque = (id: string, pieza: string, [x, y, z]: V3, ancho: number): Solido =>
  caja(id, pieza, [x, y, z], [ancho, 0.4, 2.5], 'aluminio');

const EN_BLOQUE = MONTON.y + 0.4;
const EN_HOJA = PILA.y + 0.2;
const GRUESO = 0.12;
const FINO = 0.08;

/** La hoja de una llamada, con su nombre a un lado. Si sus variables no le dejan sitio, va sin él. */
const hojaDe = (cual: Lenguaje, de: Hoja, nombreEn: number | null): readonly Solido[] =>
  de === null
    ? []
    : [
        caja(
          `marco/${cual}/${de === 'contador' ? 'suya' : 'otra'}`,
          'marco',
          [centroDe(cual), PILA.y, PILA.z],
          [LENGUAJES[cual].ancho - 0.6, 0.2, 2.9],
          'papel',
          {
            impresos:
              nombreEn === null
                ? []
                : de === 'contador'
                  ? [letra(de, 0.72, [nombreEn, 0])]
                  : [letra('otra', 0.72, [nombreEn, -0.45]), letra('llamada', 0.72, [nombreEn, 0.45])],
          },
        ),
      ];

type Luz = (id: string) => number;

/** Del sitio donde se guarda, hasta el código. En Rust no hay: lo dice el tipo. */
const hiloAlCodigo = (pieza: string, x: number, radio: number, desde: V3): readonly Solido[] =>
  flecha(`${pieza}/al-codigo/${x.toFixed(1)}`, pieza, desde, alCodigo(x), { radio, arco: 0.5 }, { luz: 0 });

/* ---- C ---- */

function enC(
  { hoja, dice, contexto, bloque: suyo, perdidos, enLaPila, copia }: EnC,
  luz: Luz,
): readonly Solido[] {
  const x = centroDe('c');
  const cx = x + 1.9;
  const deContexto = 'en-c/contexto';
  const conDos = suyo !== null && suyo.length > 1;
  const [medio, ancho] = conDos ? [cx - 0.55, 4.7] : [cx, 2.6];
  const llega = aSuEsquina(
    contexto === 'pila' ? [cx, EN_HOJA, PILA.z] : [conDos ? medio + 1.1 : cx, EN_BLOQUE, MONTON.z],
  );
  return [
    ...hojaDe('c', hoja, copia ? -2 : -1.9),
    ...(dice === null
      ? []
      : [
          ...funcion('en-c/struct', 'en-c', x, 8, dice, 1),
          direccion('en-c/puntero', 'en-c/puntero', [x - 2, DENTRO, FUNCION.z], 3.4, 'codigo', 0),
          ...hiloAlCodigo('en-c/puntero', x - 2, GRUESO, [x - 2, DENTRO + 0.5, FUNCION.z - 0.5]),
          direccion(
            deContexto,
            deContexto,
            [cx, DENTRO, FUNCION.z],
            3.6,
            contexto === 'nulo' ? 'nullptr' : 'contexto',
            luz(deContexto),
          ),
          ...(contexto === 'nulo'
            ? []
            : flecha(
                'en-c/al-contexto',
                deContexto,
                [salePor(cx, 1, 3.6), DENTRO + 0.5, FUNCION.z + 0.5],
                llega,
                { radio: GRUESO, arco: contexto === 'pila' ? 1.6 : 0.8 },
                { luz: luz('en-c/al-contexto') },
              )),
        ]),
    ...(suyo === null
      ? []
      : suyo.length === 0
        ? [libre('en-c/libre', deContexto, [cx, MONTON.y, MONTON.z], 2.6)]
        : [
            bloque('en-c/bloque', deContexto, [medio, MONTON.y, MONTON.z], ancho),
            ...suyo.map((uno, i) =>
              valor(
                i === 0 ? 'en-c/n' : 'en-c/m',
                deContexto,
                [suyo.length > 1 ? medio + (i === 0 ? 1.1 : -1.1) : cx, EN_BLOQUE, MONTON.z],
                uno,
                luz(i === 0 ? 'en-c/n' : 'en-c/m'),
              ),
            ),
          ]),
    ...Array.from({ length: perdidos }, (_, i) => {
      const px = cx - (i + 1) * 2.75;
      return [
        bloque(`en-c/perdido-${String(i)}`, deContexto, [px, MONTON.y, MONTON.z], 2.6),
        valor(`en-c/perdido-${String(i)}/n`, deContexto, [px, EN_BLOQUE, MONTON.z], '3', 0),
      ];
    }).flat(),
    ...(enLaPila === null
      ? []
      : [valor('en-c/n', deContexto, [cx, EN_HOJA, PILA.z], enLaPila, luz('en-c/n'))]),
    ...(copia
      ? [
          direccion('en-c/copia', deContexto, [cx, EN_HOJA, PILA.z], 3.6, 'contexto', luz('en-c/copia')),
          ...flecha(
            'en-c/de-la-copia',
            deContexto,
            [cx, EN_HOJA + 0.5, PILA.z - 0.5],
            [cx, MONTON.y + 0.3, MONTON.z + 1.25],
            { radio: GRUESO, arco: 0.5 },
            { luz: luz('en-c/de-la-copia') },
          ),
        ]
      : []),
  ];
}

/* ---- Java ---- */

/** Lo que se aparta la dirección del array, para que su hilo baje por el borde de la caja. */
const AL_LADO = 1.25;

function enJava({ hoja, dice, fuera, campos, array, sello }: EnJava, luz: Luz): readonly Solido[] {
  const x = centroDe('java');
  const px = x + 1.4;
  const suya = 'en-java/copia';
  const conArray = array !== null;
  return [
    ...(fuera.length > 1 ? hojaDe('java', hoja, null) : hojaDe('java', hoja, -1.25)),
    ...(campos === null
      ? // Antes de crear la lambda, la copia está dentro del original, tan pequeña que no se ve.
        [caja('en-java/campo-0', suya, [px, EN_HOJA, PILA.z], [0.002, 0.002, 0.002], 'oro')]
      : [
          ...funcion('en-java/objeto', 'en-java', x, 4.8, dice, conArray ? 1 : 0),
          ...hiloAlCodigo('en-java', x, FINO, [x, DENTRO + 0.75, FUNCION.z - 1.1]),
          ...campos.map((uno, i) => {
            const aparta = conArray ? AL_LADO : campos.length > 1 ? (i - 0.5) * 2.15 : 0;
            const en: V3 = [x + aparta, DENTRO, FUNCION.z];
            return conArray
              ? direccion(`en-java/campo-${String(i)}`, suya, en, 1.9, 'n', luz(`en-java/campo-${String(i)}`))
              : valor(`en-java/campo-${String(i)}`, suya, en, uno, luz(`en-java/campo-${String(i)}`));
          }),
        ]),
    ...(conArray
      ? [
          bloque('en-java/array', suya, [x, MONTON.y, MONTON.z], 2.6),
          valor(
            'en-java/dentro-del-array',
            suya,
            [x, EN_BLOQUE, MONTON.z],
            array,
            luz('en-java/dentro-del-array'),
          ),
          ...flecha(
            'en-java/al-array',
            suya,
            [salePor(x + AL_LADO, 1, 1.9), DENTRO + 0.5, FUNCION.z + 0.5],
            aSuEsquina([x, EN_BLOQUE, MONTON.z]),
            { radio: GRUESO, arco: 0.8 },
            { luz: luz('en-java/al-array') },
          ),
        ]
      : []),
    ...(hoja === 'contador' && conArray
      ? [
          direccion('en-java/fuera-0', suya, [px, EN_HOJA, PILA.z], 1.9, 'n', 0),
          ...flecha(
            'en-java/de-fuera-al-array',
            suya,
            [px, EN_HOJA + 0.5, PILA.z - 0.5],
            [x + 0.7, MONTON.y + 0.3, MONTON.z + 1.25],
            { radio: FINO, arco: 0.5 },
            { luz: 0 },
          ),
        ]
      : []),
    ...(conArray
      ? []
      : fuera.map((uno, i) =>
          valor(
            `en-java/fuera-${String(i)}`,
            suya,
            [fuera.length > 1 ? x + (i - 0.5) * 2.3 : px, EN_HOJA, PILA.z],
            uno,
            luz(`en-java/fuera-${String(i)}`),
          ),
        )),
    ...(sello
      ? [
          dePie('en-java/sello', suya, [px, EN_HOJA, PILA.z + 0.95], [2.3, 0.75, 0.1], 'resina', {
            renglones: ['final'],
            cuerpo: 0.7,
            tinta: 'claro',
          }),
        ]
      : []),
  ];
}

/* ---- Las dos funciones de CPython y de Lua ---- */

/** Dónde va cada caja, si hay dos o si solo hay una. */
const sitioDe = (x: number, cual: Cual, hayDos: boolean): number =>
  hayDos ? x + (cual === 'una' ? -2.2 : 2.2) : x;
const PAR = [
  { i: 0, aparta: -2.2, dentro: 1 },
  { i: 1, aparta: 2.2, dentro: -1 },
] as const;

/* ---- CPython ---- */

function enCPython({ hoja, fuera, funciones, celdas }: EnCPython, luz: Luz): readonly Solido[] {
  const x = centroDe('cpython');
  const dos = celdas.otra !== undefined;
  const deTupla = 'en-cpython/tupla';
  const deCelda = 'en-cpython/celda';
  return [
    ...hojaDe('cpython', hoja, -2.4),
    ...PAR.flatMap(({ i, aparta, dentro }) => {
      const una = funciones[i];
      if (una === null) return [];
      const cx = x + aparta;
      const id = `en-cpython/tupla-${String(i)}`;
      const deSuTupla = cx + dentro * 0.35;
      return [
        ...funcion(
          `en-cpython/funcion-${String(i)}`,
          'en-cpython',
          cx,
          4,
          una.dice,
          una.usa.length === 0 ? 0 : dentro,
        ),
        ...(una.suCodigoEsOtro === true
          ? []
          : hiloAlCodigo('en-cpython', cx, FINO, [cx, DENTRO + 0.75, FUNCION.z - 1.1])),
        direccion(
          `en-cpython/lleva-${String(i)}`,
          'en-cpython',
          [cx, DENTRO, FUNCION.z],
          2.9,
          una.usa.length === 0 ? 'None' : 'closure',
          0,
        ),
        ...(una.usa.length === 0
          ? []
          : flecha(
              `en-cpython/a-la-tupla-${String(i)}`,
              'en-cpython',
              [salePor(cx, dentro, 2.9), DENTRO + 0.5, FUNCION.z + 0.5],
              // Casi a plomo, para no pasar por encima del nombre. Llega al borde de dentro de la tupla.
              [cx + dentro * 0.85, MONTON.y + 0.6, -2.6],
              { radio: FINO, arco: 0.7 },
              { luz: 0 },
            )),
        ...una.usa.flatMap((cual, j) => {
          const tx = deSuTupla + (una.usa.length > 1 ? (j - 0.5) * 1.5 : 0);
          const llega = sitioDe(x, cual, dos);
          return [
            caja(`${id}/${cual}`, deTupla, [tx, MONTON.y, -2.45], [1.4, 0.5, 1.3], 'cobre', {
              tono: -0.25,
              luz: luz(`${id}/${cual}`),
            }),
            ...flecha(
              `${id}/${cual}/a-la-celda`,
              deTupla,
              [tx, MONTON.y + 0.5, -2.2],
              [llega + (dos ? 0 : aparta * 0.28), MONTON.y + 0.95, MONTON.z - 1.1],
              { radio: GRUESO, arco: 0.5 },
              { luz: luz(`${id}/${cual}`) },
            ),
          ];
        }),
      ];
    }),
    ...(['una', 'otra'] as const).flatMap((cual) => {
      const vale = celdas[cual];
      if (vale === undefined) return [];
      const en: V3 = [sitioDe(x, cual, dos), MONTON.y, MONTON.z];
      if (vale === 'libre') return [libre('en-cpython/libre', deCelda, en, 3)];
      return [
        ...abierta(`en-cpython/celda-${cual}`, deCelda, en, [3, 0.95, 2.6], 'electrodo'),
        ...(vale === ''
          ? []
          : [
              valor(
                `en-cpython/valor-${cual}`,
                deCelda,
                [en[0], en[1] + 0.2, en[2]],
                vale,
                luz(`en-cpython/valor-${cual}`),
              ),
            ]),
      ];
    }),
    // El marco de quien la crea tampoco tiene el valor: tiene la dirección de la celda.
    ...(hoja === 'contador' && fuera === null
      ? [
          direccion('en-cpython/de-fuera', deCelda, [x, EN_HOJA, PILA.z], 1.8, 'n', 0),
          ...flecha(
            'en-cpython/de-fuera-a-la-celda',
            deCelda,
            [x, EN_HOJA + 0.5, PILA.z - 0.5],
            [sitioDe(x, 'una', dos), MONTON.y + 0.5, MONTON.z + 1.35],
            { radio: FINO, arco: 0.4 },
            { luz: 0 },
          ),
        ]
      : []),
    ...(fuera === null ? [] : [valor('en-cpython/fuera', deCelda, [x, EN_HOJA, PILA.z], fuera, 0)]),
  ];
}

/* ---- Lua ---- */

function enLua({ hoja, ranuras, funciones, enlaces }: EnLua, luz: Luz): readonly Solido[] {
  const x = centroDe('lua');
  const dos = enlaces.otra !== undefined;
  const deEnlace = 'en-lua/enlace';
  const ranura = (i: number): number => x + (ranuras.length > 1 ? (i - 0.5) * 3.2 + 0.9 : 0);
  /** Quién lee cada ranura con su enlace abierto. Si nadie, el valor es de otra llamada. */
  const nombre = (i: number): string => {
    if (hoja === 'otra llamada') return 'en-lua/de-otra';
    return i === 0 ? 'en-lua/valor-una' : 'en-lua/valor-otra';
  };
  return [
    ...hojaDe('lua', hoja, ranuras.length > 1 ? -2.7 : -2.5),
    ...PAR.flatMap(({ i, aparta, dentro }) => {
      const una = funciones[i];
      if (una === null) return [];
      const cx = x + aparta;
      const varios = una.usa.length > 1;
      return [
        ...funcion(
          `en-lua/funcion-${String(i)}`,
          'en-lua',
          cx,
          4,
          una.dice,
          una.usa.length === 1 ? dentro : 0,
        ),
        ...(una.suCodigoEsOtro === true
          ? []
          : hiloAlCodigo('en-lua', cx, FINO, [cx, DENTRO + 0.75, FUNCION.z - 1.1])),
        ...una.usa.flatMap((cual, j) => {
          const lx = cx + (varios ? (j - 0.5) * 1.7 : 0);
          const llega = sitioDe(x, cual, dos);
          const ancho = varios ? 1.5 : 2.9;
          // Con dos, cada hilo baja por su lado y el nombre queda en medio.
          const lado = varios ? (j === 0 ? -1 : 1) : dentro;
          return [
            direccion(
              `en-lua/lleva-${String(i)}-${cual}`,
              'en-lua',
              [lx, DENTRO, FUNCION.z],
              ancho,
              varios ? (cual === 'una' ? 'n' : 'm') : 'enlace',
              0,
            ),
            ...flecha(
              `en-lua/lleva-${String(i)}-${cual}/al-enlace`,
              'en-lua',
              [salePor(lx, lado, ancho), DENTRO + 0.5, FUNCION.z + 0.5],
              [llega + (dos ? lado * 0.7 : aparta * 0.32), MONTON.y + 0.95, MONTON.z - 1.1],
              { radio: FINO, arco: 0.8 },
              { luz: 0 },
            ),
          ];
        }),
      ];
    }),
    ...(['una', 'otra'] as const).flatMap((cual) => {
      const suyo = enlaces[cual];
      if (suyo === undefined) return [];
      const en: V3 = [sitioDe(x, cual, dos), MONTON.y, MONTON.z];
      const caja_ = abierta(`en-lua/enlace-${cual}`, deEnlace, en, [3.2, 0.95, 2.6], 'electrodo');
      if ('dentro' in suyo)
        return [
          ...caja_,
          valor(
            `en-lua/valor-${cual}`,
            deEnlace,
            [en[0], en[1] + 0.2, en[2]],
            suyo.dentro,
            luz(`en-lua/valor-${cual}`),
          ),
        ];
      return [
        ...caja_,
        direccion(
          `en-lua/ranura-${cual}`,
          deEnlace,
          [en[0], en[1] + 0.2, en[2]],
          2.5,
          'ranura',
          luz(`en-lua/ranura-${cual}`),
        ),
        ...flecha(
          `en-lua/mira-${cual}`,
          deEnlace,
          [en[0] + 0.95, en[1] + 0.7, en[2] + 0.5],
          aSuEsquina([ranura(suyo.mira), EN_HOJA, PILA.z], en[0] < ranura(suyo.mira) ? -1 : 1),
          { radio: GRUESO, arco: 0.9 },
          { luz: luz(`en-lua/mira-${cual}`) },
        ),
      ];
    }),
    ...ranuras.map((uno, i) => valor(nombre(i), deEnlace, [ranura(i), EN_HOJA, PILA.z], uno, luz(nombre(i)))),
  ];
}

/* ---- Rust ---- */

const ELEMENTOS = ['3', '1', '4'] as const;

function enRust({ hoja, fuera, prestada, llevada, campos, vector }: EnRust, luz: Luz): readonly Solido[] {
  const x = centroDe('rust');
  const [presta, lleva] = [x - 2.2, x + 2.2];
  const dePrestado = 'en-rust/prestado';
  const deLlevado = 'en-rust/llevado';
  const enSitio: V3 = vector === 'dentro' ? [lleva, DENTRO, FUNCION.z] : [presta, EN_HOJA, PILA.z];
  return [
    ...hojaDe('rust', hoja, 2.2),
    ...(prestada === null
      ? []
      : [
          ...funcion('en-rust/que-presta', 'en-rust', presta, 4, prestada, 1),
          direccion(dePrestado, dePrestado, [presta, DENTRO, FUNCION.z], 2.9, '&n', luz(dePrestado)),
          ...flecha(
            'en-rust/a-la-variable',
            dePrestado,
            [salePor(presta, 1, 2.9), DENTRO + 0.5, FUNCION.z + 0.5],
            fuera.length === 0
              ? [presta + 0.62, PILA.y + 0.2, PILA.z - 0.5]
              : aSuEsquina([presta, EN_HOJA, PILA.z]),
            { radio: GRUESO, arco: 1.6 },
            { luz: luz('en-rust/a-la-variable') },
          ),
        ]),
    ...fuera.map((uno, i) =>
      valor(
        `en-rust/fuera-${String(i)}`,
        dePrestado,
        [presta + i * 2.1, EN_HOJA, PILA.z],
        uno,
        luz(`en-rust/fuera-${String(i)}`),
      ),
    ),
    ...(llevada === null ? [] : funcion('en-rust/que-se-lleva', 'en-rust', lleva, 4, llevada)),
    ...campos.map((uno, i) =>
      valor(
        `en-rust/campo-${String(i)}`,
        deLlevado,
        [lleva + (campos.length > 1 ? (i - 0.5) * 1.95 : 0), DENTRO, FUNCION.z],
        uno,
        luz(`en-rust/campo-${String(i)}`),
      ),
    ),
    // Un vector son tres números, que son lo que se muda. Sus elementos no se mueven del montón.
    ...(vector === null
      ? []
      : [
          bloque('en-rust/elementos', deLlevado, [x, MONTON.y, MONTON.z], 6.6),
          ...ELEMENTOS.map((uno, i) =>
            valor(
              `en-rust/elemento-${String(i)}`,
              deLlevado,
              [x + (i - 1) * 2.1, EN_BLOQUE, MONTON.z],
              uno,
              0,
            ),
          ),
          direccion('en-rust/v', deLlevado, enSitio, 2.6, 'v', luz('en-rust/v')),
          ...flecha(
            'en-rust/a-los-elementos',
            deLlevado,
            vector === 'dentro'
              ? // Sale por el costado, porque el cartel lo llena la letra.
                [salePor(lleva, -1, 2.6), DENTRO + 0.5, FUNCION.z]
              : [presta, EN_HOJA + 0.5, PILA.z - 0.5],
            vector === 'dentro'
              ? [x - 2.75, EN_BLOQUE + 0.8, MONTON.z - 0.4]
              : [x - 2.1, MONTON.y + 0.3, MONTON.z + 1.25],
            { radio: GRUESO, arco: 0.7 },
            { luz: luz('en-rust/a-los-elementos') },
          ),
          ...(vector === 'dentro'
            ? [
                caja('en-rust/movido', deLlevado, [presta, EN_HOJA, PILA.z], [2.6, 0.08, 1.7], 'oxido', {
                  tono: -0.5,
                  impresos: [letra('movido', 0.75, [0, 0], { letra: 'interfaz', tinta: 'claro' })],
                }),
              ]
            : []),
        ]),
  ];
}

/* ---- Todo ---- */

/** Al despiezarla sube lo que lleva cada función, y con ello sus hilos. Lo de la pila no se mueve. */
const seAparta = ({ en: [, y] }: Solido): V3 => [0, y >= FUNCION.y ? 0.9 : y >= MONTON.y ? 0.45 : 0, 0];

const solidosDe = ({ c, java, cpython, lua, rust, luce }: Estado): readonly Solido[] => {
  const luz: Luz = (id) => (luce.includes(id) ? 1 : 0);
  return [
    ...ESCALERA,
    ...[
      ...enC(c, luz),
      ...enJava(java, luz),
      ...enCPython(cpython, luz),
      ...enLua(lua, luz),
      ...enRust(rust, luz),
    ].map((solido): Solido => ({ aparte: seAparta(solido), ...solido })),
  ];
};

const { pose: POSE } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 40 });
export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
