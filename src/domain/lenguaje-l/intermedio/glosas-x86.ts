/** Qué hace cada instrucción de x86-64 de las que usa el generador, en una frase. */
import { codigo } from '../errores.ts';

type Glosa = (a: string, b: string) => string;

const enMemoria = (operando: string): boolean => operando.includes('[');
const mover: Glosa = (a, b) => {
  if (enMemoria(a)) return `Guarda ${codigo(b)} en memoria.`;
  return enMemoria(b) ? `Trae el dato de memoria a ${codigo(a)}.` : `Copia ${codigo(b)} en ${codigo(a)}.`;
};
const operar =
  (hace: string): Glosa =>
  (a, b) =>
    `${hace} ${codigo(b)}. El resultado queda en ${codigo(a)}.`;
const saltar =
  (cuando: string): Glosa =>
  (a) =>
    `Salta a ${codigo(a)} si ${cuando}.`;
const poner =
  (cuando: string): Glosa =>
  (a) =>
    `Pone ${codigo(a)} a 1 si ${cuando}, y a 0 si no.`;
const copiarSi =
  (cuando: string): Glosa =>
  (a, b) =>
    `Copia ${codigo(b)} en ${codigo(a)} solo si ${cuando}. No hay ningún salto.`;

const COMPARAR = 'Compara los dos y deja el resultado en los indicadores.';

/** Qué ha dejado como están los indicadores. Una misma letra quiere decir cosas distintas según lo que haya sido. */
export type Indicadores = 'enteros' | 'reales' | 'cero' | 'cuenta';

/** Lo que miran los saltos, los `set` y los `cmov`, por las letras en las que acaban. */
const CONDICIONES: Readonly<Record<Indicadores, Readonly<Record<string, string>>>> = {
  /** Detrás de `cmp`. */
  enteros: {
    e: 'eran iguales',
    ne: 'no eran iguales',
    l: 'el primero era menor',
    le: 'el primero era menor o igual',
    g: 'el primero era mayor',
    ge: 'el primero era mayor o igual',
    b: 'el primero era menor, contándolos como números sin signo',
  },
  /** Detrás de `comisd` y de `ucomisd`, que con un `nan` encienden los indicadores de «menor» y de «iguales». */
  reales: {
    e: 'eran iguales o alguno es `nan`',
    ne: 'eran distintos y ninguno es `nan`',
    b: 'el primero era menor o alguno es `nan`',
    be: 'el primero era menor o igual, o alguno es `nan`',
    a: 'el primero era mayor',
    ae: 'el primero era mayor o igual',
    p: 'alguno de los dos es `nan`',
    np: 'ninguno de los dos es `nan`',
  },
  /** Detrás de `test`. */
  cero: { e: 'era cero', ne: 'no era cero' },
  /** Detrás de una cuenta. */
  cuenta: { o: 'la cuenta anterior no ha cabido en 64 bits', s: 'el resultado ha sido negativo' },
};

/** Las instrucciones que cambian los indicadores. Las demás los dejan como estaban. */
const CAMBIAN: Readonly<Record<string, Indicadores>> = {
  cmp: 'enteros',
  comisd: 'reales',
  ucomisd: 'reales',
  test: 'cero',
  add: 'cuenta',
  sub: 'cuenta',
  imul: 'cuenta',
  neg: 'cuenta',
  and: 'cuenta',
  or: 'cuenta',
  xor: 'cuenta',
};

const GLOSAS: Readonly<Record<string, Glosa>> = {
  push: (a) => `Baja la pila 8 bytes y guarda ahí ${codigo(a)}.`,
  mov: mover,
  movabs: (a, b) => `Pone ${codigo(b)} en ${codigo(a)}. No cabía en 32 bits.`,
  movsd: mover,
  movapd: mover,
  movzx: (a, b) => `Copia el byte ${codigo(b)} en ${codigo(a)} y rellena con ceros.`,
  lea: (a, b) => `Pone en ${codigo(a)} la dirección ${codigo(b)}. No lee la memoria.`,
  add: operar('Suma'),
  sub: operar('Resta'),
  imul: operar('Multiplica por'),
  addsd: operar('Suma, redondeando,'),
  subsd: operar('Resta, redondeando,'),
  mulsd: operar('Multiplica, redondeando, por'),
  divsd: operar('Divide, redondeando, entre'),
  xor: (a, b) => (a === b ? `Pone ${codigo(a)} a cero.` : `Cambia ${codigo(a)} de 0 a 1 o de 1 a 0.`),
  xorps: (a) => `Pone ${codigo(a)} a cero.`,
  xorpd: (a) => `Cambia el bit del signo de ${codigo(a)}.`,
  andpd: (a) => `Quita el bit del signo de ${codigo(a)}.`,
  and: (a, b) => `Deja ${codigo(a)} a 1 solo si ${codigo(b)} también lo está.`,
  or: (a, b) => `Pone ${codigo(a)} a 1 si ${codigo(b)} lo está.`,
  cmp: () => COMPARAR,
  comisd: () => COMPARAR,
  ucomisd: () => COMPARAR,
  test: () => 'Mira si es cero y lo deja en los indicadores.',
  neg: (a) => `Le cambia el signo a ${codigo(a)}.`,
  cqo: () => 'Repite el signo de `rax` por todo `rdx`, porque la división toma los dos juntos.',
  idiv: (a) => `Divide entre ${codigo(a)}. El cociente queda en \`rax\` y el resto, en \`rdx\`.`,
  sqrtsd: (a, b) => `Deja en ${codigo(a)} la raíz cuadrada de ${codigo(b)}.`,
  roundsd: (a) => `Quita los decimales redondeando hacia abajo. Queda en ${codigo(a)}.`,
  cvtsi2sd: (a, b) => `Pasa el entero de ${codigo(b)} a coma flotante, en ${codigo(a)}.`,
  cvttsd2si: (a, b) => `Pasa ${codigo(b)} a entero quitándole los decimales, en ${codigo(a)}.`,
  jmp: (a) => `Salta siempre a ${codigo(a)}.`,
  call: (a) => `Llama a ${codigo(a)} y deja en la pila por dónde seguir al volver.`,
  leave: () => 'Suelta el marco de la función: la pila vuelve a estar como al entrar.',
  ret: () => 'Vuelve a quien llamó, por la dirección que hay en la pila.',
};

function glosar(texto: string, indicadores: Indicadores | null): string {
  const [mnemonico = '', ...trozos] = texto.split(' ');
  const [a = '', b = ''] = trozos.join(' ').split(', ');
  const fija = GLOSAS[mnemonico];
  if (fija !== undefined) return fija(a, b);
  for (const [prefijo, glosa] of [
    ['set', poner],
    ['cmov', copiarSi],
    ['j', saltar],
  ] as const) {
    if (indicadores === null || !mnemonico.startsWith(prefijo)) continue;
    const cuando = CONDICIONES[indicadores][mnemonico.slice(prefijo.length)];
    if (cuando !== undefined) return glosa(cuando)(a, b);
  }
  throw new TypeError(`No hay glosa para \`${texto}\` con los indicadores de ${indicadores ?? 'nada'}.`);
}

/** Lo que se le dice a `l_error`, en el orden en que lo pone el generador, y la llamada. */
const AVISO = [
  'El número de la clase de fallo.',
  'La línea del programa donde ha pasado.',
  'La columna donde ha pasado.',
  'Avisa del fallo. De aquí no se vuelve.',
] as const;

/**
 * La glosa de cada instrucción de un trozo, desde el principio: lo que hace un salto depende de la comparación
 * que tenga delante, y un número suelto, de a quién se le da. Se escriben como las del generador: `add rax, [rbx + 8]`.
 */
export function glosarX86(textos: readonly string[]): readonly string[] {
  let indicadores: Indicadores | null = null;
  return textos.map((texto, lugar) => {
    const falta = textos.slice(lugar, lugar + AVISO.length).indexOf('call l_error');
    const glosa = falta === -1 ? glosar(texto, indicadores) : (AVISO.at(-1 - falta) ?? '');
    indicadores = CAMBIAN[texto.split(' ')[0] ?? ''] ?? indicadores;
    return glosa;
  });
}
