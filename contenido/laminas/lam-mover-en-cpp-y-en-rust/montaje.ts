/**
 * Lo mismo dos veces, después de mover `a` a `b` y antes de la llave. Cada variable es una fila de tres palabras. Delante,
 * en el montón, los números, y en la última fila lo que el compilador escribe en la llave, en su orden.
 *
 * El relieve dice si hay un objeto. Los tres punteros nulos de C++ son tres bloques, porque ese vector sigue vivo. Los
 * bytes que Rust deja en `a` son tinta en el suelo, y ahí acaba también `b` cuando se destruye.
 *
 * Los tres punteros de `std::vector` son los de la biblioteca de GCC, y el orden de los campos de `Vec`, el de rustc 1.98.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Lado = 'cpp' | 'rust';
type Variable = 'a' | 'b';

/** Lo que ha pasado ya en la llave de un lado. */
interface EnLaLlave {
  readonly destruye?: Variable;
  readonly bDestruida: boolean;
  /** Se mira lo que queda en `a`. */
  readonly miraA: boolean;
}

export type Estado = Readonly<Record<Lado, EnLaLlave>>;

const ANTES: EnLaLlave = { bDestruida: false, miraA: false };
export const REPOSO: Estado = { cpp: ANTES, rust: ANTES };

const TOCA_B: EnLaLlave = { ...ANTES, destruye: 'b' };
const SIN_B: EnLaLlave = { ...TOCA_B, bDestruida: true };
const EN_CPP: readonly EnLaLlave[] = [
  TOCA_B,
  SIN_B,
  { ...SIN_B, destruye: 'a' },
  { ...SIN_B, destruye: 'a', miraA: true },
];
const EN_RUST: readonly EnLaLlave[] = [TOCA_B, SIN_B, { bDestruida: true, miraA: true }];
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'llave-en-cpp': EN_CPP.map((cpp) => ({ ...REPOSO, cpp })),
  'llave-en-rust': EN_RUST.map((rust) => ({ ...REPOSO, rust })),
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
/** Lo que mide de alto un objeto, y lo que se levanta del suelo lo que solo son bytes. */
const ALTO = 0.8;
const TINTA_EN_EL_SUELO = 0.06;

const PALABRA = { ancho: 4.1, paso: 4.2, fondo: 2.4 } as const;
/** Lo que mide de ancho cada lado, y sus columnas desde el centro: el nombre, la palabra de en medio y el primer número. */
const LADO = 14.6;
const X = { nombre: -6.3, palabras: 1.05, numeros: -3.45 } as const;
/** Las filas, del fondo hacia delante. */
const Z = { lengua: -8.5, orden: -6.35, a: -3.5, b: -0.75, monton: 3.7, llave: 7.4 } as const;

const LADOS = {
  cpp: {
    x: -8.05,
    lengua: 'C++',
    orden: 'auto b = std::move(a);',
    campos: ['desde', 'hasta', 'tope'],
    enA: ['0', '0', '0'],
    deA: 'cpp-a-punteros',
  },
  rust: {
    x: 8.05,
    lengua: 'Rust',
    orden: 'let b = a;',
    campos: ['cap 3', 'ptr', 'len 3'],
    enA: ['cap 3', 'ptr', 'len 3'],
    deA: 'rust-a-bytes',
  },
} as const;

const xDePalabra = (lado: Lado, i: number): number => LADOS[lado].x + X.palabras + (i - 1) * PALABRA.paso;

interface Fila {
  readonly cual: Variable;
  readonly pieza: string;
  readonly deLasPalabras: string;
  /** Hay un objeto. Si no, son los bytes que ocupó. */
  readonly viva: boolean;
  readonly luz: number;
  readonly luzDelNombre: number;
}

function variable(
  lado: Lado,
  { cual, pieza, deLasPalabras, viva, luz, luzDelNombre }: Fila,
): readonly Solido[] {
  const { x, campos, enA } = LADOS[lado];
  const z = Z[cual];
  return [
    caja(
      `${lado}-${cual}-nombre`,
      pieza,
      [x + X.nombre, SUELO, z],
      [2, viva ? 0.35 : TINTA_EN_EL_SUELO, PALABRA.fondo],
      viva ? 'cobre' : 'carton',
      { impresos: [letra(cual, 1.6)], luz: luzDelNombre },
    ),
    ...(cual === 'a' ? enA : campos).map((texto, i) =>
      caja(
        `${lado}-${cual}-${String(i)}`,
        deLasPalabras,
        [xDePalabra(lado, i), SUELO, z],
        [PALABRA.ancho, viva ? ALTO : TINTA_EN_EL_SUELO, PALABRA.fondo],
        viva ? 'papel' : 'carton',
        {
          impresos: [letra(texto, texto === '0' ? 1.7 : 1.15)],
          luz,
          // Poco y hacia delante, para que `a` no tape la orden que tiene detrás.
          aparte: [0, 0.55, 0.7],
          turno: 0.3,
        },
      ),
    ),
  ];
}

const NUMEROS = [7, 8, 9] as const;
const NUMERO = { ancho: 3.4, paso: 3.45, fondo: 2.6 } as const;
const xDelNumero = (lado: Lado, i: number): number => LADOS[lado].x + X.numeros + i * NUMERO.paso;
/** Donde acaba el último, que es adonde llevan los dos punteros del final. */
const xDelFinal = (lado: Lado): number => xDelNumero(lado, 2) + NUMERO.ancho / 2 + 0.3;

/** Liberados, ya no son de nadie, y de lo que haya ahí no se sabe nada. */
function numeros(lado: Lado, { bDestruida, destruye }: EnLaLlave): readonly Solido[] {
  return NUMEROS.map((n, i) =>
    caja(
      `${lado}-numero-${String(i)}`,
      `${lado}-numeros`,
      [xDelNumero(lado, i), SUELO, Z.monton],
      [NUMERO.ancho, bDestruida ? TINTA_EN_EL_SUELO : ALTO, NUMERO.fondo],
      bDestruida ? 'carton' : 'papel',
      {
        impresos: bDestruida ? [] : [letra(String(n), 1.9)],
        luz: bDestruida && destruye === 'b' ? 0.9 : 0,
        aparte: [0, 1, 0],
        turno: 0.1,
      },
    ),
  );
}

/** En C++ son tres punteros, y dos llevan detrás del último número. En Rust, uno, y lo demás son cuentas. */
function punterosDeB(lado: Lado, { bDestruida, destruye }: EnLaLlave): readonly Solido[] {
  const sale = (i: number, corre = 0): V3 => [xDePalabra(lado, i) + corre, SUELO + ALTO, Z.b + 1];
  const principio: V3 = [xDelNumero(lado, 0) - 1.1, SUELO + ALTO, Z.monton - 1];
  const final = (corre: number): V3 => [xDelFinal(lado) + corre, SUELO, Z.monton - 0.6];
  const salen: readonly (readonly [string, V3, V3])[] =
    lado === 'cpp'
      ? [
          ['desde', sale(0, -1.2), principio],
          ['hasta', sale(1, 1.2), final(0)],
          ['tope', sale(2, 1.2), final(0.5)],
        ]
      : [['ptr', sale(1, -1.2), principio]];
  return salen.flatMap(([cual, de, a]) =>
    flecha(
      `${lado}-hilo-${cual}`,
      `${lado}-b`,
      de,
      a,
      { tendida: !bDestruida, arco: 0.7, radio: 0.09 },
      { luz: destruye === 'b' ? 1 : 0.3 },
    ),
  );
}

interface Limpieza {
  readonly pieza: string;
  readonly dice: string;
  readonly toca: boolean;
  readonly acabada: boolean;
  /** Lo que alcanza cuando le toca. */
  readonly alcanza: V3;
}

const LIMPIEZA = { ancho: 6.15, paso: 6.3, primera: -2.07 } as const;
const xDeLimpieza = (lado: Lado, i: number): number => LADOS[lado].x + LIMPIEZA.primera + i * LIMPIEZA.paso;

/** Una de las órdenes que el compilador escribe en la llave. Cuando le toca, se levanta. */
function limpieza(
  lado: Lado,
  i: 0 | 1,
  { pieza, dice, toca, acabada, alcanza }: Limpieza,
): readonly Solido[] {
  const x = xDeLimpieza(lado, i);
  const y = SUELO + (toca ? 0.5 : 0);
  return [
    caja(
      `${lado}-limpieza-${String(i)}`,
      pieza,
      [x, y, Z.llave],
      [LIMPIEZA.ancho, ALTO, PALABRA.fondo],
      'resina',
      {
        impresos: [letra(dice, 0.86, [0, 0], { tinta: 'claro' })],
        luz: toca ? 1 : acabada ? 0.2 : 0,
        aparte: [0, 0.8, 1],
        turno: 0.6,
      },
    ),
    ...flecha(
      `${lado}-limpieza-${String(i)}-va`,
      pieza,
      [x + (i === 0 ? -1 : 1) * 2.7, y + ALTO, Z.llave - 0.9],
      alcanza,
      { tendida: toca, arco: 1, radio: 0.12 },
    ),
  ];
}

/** El destructor de `b` va a su variable y, desde ella, a los números. */
const deB = (lado: Lado, { bDestruida }: EnLaLlave): V3 =>
  bDestruida
    ? [xDelNumero(lado, 0), SUELO + TINTA_EN_EL_SUELO, Z.monton + 0.3]
    : [LADOS[lado].x + X.nombre + 0.68, SUELO + 0.35, Z.b + 0.95];

function enCpp(estado: EnLaLlave): readonly Solido[] {
  const { destruye, bDestruida, miraA } = estado;
  return [
    ...variable('cpp', {
      cual: 'a',
      pieza: 'cpp-a',
      deLasPalabras: LADOS.cpp.deA,
      viva: true,
      luz: miraA ? 1 : 0,
      luzDelNombre: destruye === 'a' ? 0.6 : 0,
    }),
    ...limpieza('cpp', 0, {
      pieza: 'cpp-destruir-b',
      dice: 'b.~vector()',
      toca: destruye === 'b',
      acabada: bDestruida,
      alcanza: deB('cpp', estado),
    }),
    ...limpieza('cpp', 1, {
      pieza: 'cpp-destruir-a',
      dice: 'a.~vector()',
      toca: destruye === 'a',
      acabada: false,
      alcanza: [xDePalabra('cpp', 2) + 1.75, SUELO + ALTO, Z.a + 0.7],
    }),
  ];
}

function enRust(estado: EnLaLlave): readonly Solido[] {
  const { destruye, bDestruida, miraA } = estado;
  return [
    ...variable('rust', {
      cual: 'a',
      pieza: 'rust-a',
      deLasPalabras: LADOS.rust.deA,
      viva: false,
      luz: 0,
      luzDelNombre: miraA ? 0.8 : 0,
    }),
    // Donde en C++ hay otro destructor.
    tarjeta(
      'rust-sin-destructor',
      'rust-a',
      [xDeLimpieza('rust', 1), SUELO, Z.llave],
      {
        renglones: ['nada'],
        cuerpo: 1.05,
        ancho: LIMPIEZA.ancho,
        fondo: PALABRA.fondo,
        grosor: TINTA_EN_EL_SUELO,
        material: 'carton',
        letra: 'interfaz',
      },
      { luz: miraA ? 1 : 0 },
    ),
    ...limpieza('rust', 0, {
      pieza: 'rust-destruir-b',
      dice: 'drop(b)',
      toca: destruye === 'b',
      acabada: bDestruida,
      alcanza: deB('rust', estado),
    }),
  ];
}

function unLado(lado: Lado, estado: EnLaLlave, suyos: readonly Solido[]): readonly Solido[] {
  const { x, lengua, orden } = LADOS[lado];
  const { destruye, bDestruida } = estado;
  return [
    tarjeta(`${lado}-lengua`, lado, [x, SUELO, Z.lengua], {
      renglones: [lengua],
      cuerpo: 1.25,
      ancho: LADO,
      fondo: 2,
      grosor: 0.2,
      material: 'plastico',
      letra: 'interfaz',
      tinta: 'claro',
    }),
    tarjeta(`${lado}-orden`, lado, [x, SUELO, Z.orden], {
      renglones: [orden],
      cuerpo: 0.96,
      ancho: LADO,
      fondo: 2,
      grosor: 0.2,
    }),
    ...variable(lado, {
      cual: 'b',
      pieza: `${lado}-b`,
      deLasPalabras: `${lado}-b`,
      viva: !bDestruida,
      luz: destruye === 'b' && !bDestruida ? 0.5 : 0,
      luzDelNombre: 0,
    }),
    ...numeros(lado, estado),
    ...punterosDeB(lado, estado),
    ...suyos,
    caja(`${lado}-llave`, lado, [x + X.nombre, SUELO, Z.llave], [2, 0.1, PALABRA.fondo], 'carton', {
      impresos: [letra('}', 2.2)],
    }),
  ];
}

const deCadaLado = ({ cpp, rust }: Estado): readonly (readonly [Lado, readonly Solido[]])[] => [
  ['cpp', unLado('cpp', cpp, enCpp(cpp))],
  ['rust', unLado('rust', rust, enRust(rust))],
];

/** Los suelos se miden una vez, en reposo. */
const SUELOS = deCadaLado(REPOSO).map(([lado, suyos]) =>
  bandeja(`${lado}-suelo`, lado, suyos, { margen: 0.45, grosor: SUELO }),
);
const todo = (estado: Estado): readonly Solido[] => [
  ...SUELOS,
  ...deCadaLado(estado).flatMap(([, suyos]) => suyos),
];

const { pose: POSE } = conCamara(todo(REPOSO), { grados: -6, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todo(estado) });
