/**
 * Circuitos cuya salida vuelve a su propia entrada, hechos solo de puertas NAND.
 *
 * Cada NAND tarda un paso: en cada paso todas miran a la vez lo que había y contestan. Es el mismo modelo
 * de retardo del capítulo de los sumadores, y basta para ver oscilar un anillo, para que dos NAND recuerden
 * un bit y para que un reloj demasiado rápido guarde una suma a medias.
 */
export type Bit = 0 | 1;

/** Lo que vale cada punto del circuito, por su nombre. */
export type Bits = Readonly<Record<string, Bit>>;

/** Una puerta NAND. Con las dos entradas unidas es un inversor. */
export interface Nand {
  readonly salida: string;
  readonly entradas: readonly [string, string];
}

/** Un punto que nadie ha nombrado está a 1, que en estos circuitos es un mando sin pulsar. */
const leer = (bits: Bits, punto: string): Bit => bits[punto] ?? 1;

const contesta = ({ entradas: [una, otra] }: Nand, bits: Bits): Bit =>
  leer(bits, una) === 1 && leer(bits, otra) === 1 ? 0 : 1;

export function pasoDeNand(red: readonly Nand[], bits: Bits): Bits {
  const siguientes: Record<string, Bit> = { ...bits };
  for (const puerta of red) siguientes[puerta.salida] = contesta(puerta, bits);
  return siguientes;
}

/** ¿Vale ya cada puerta lo que mandan sus entradas? Entonces nada volverá a moverse solo. */
export function estaQuieto(red: readonly Nand[], bits: Bits): boolean {
  return red.every((puerta) => bits[puerta.salida] === contesta(puerta, bits));
}

/** Deja pasar pasos hasta que nada cambie, o devuelve `null` si después de `maximo` sigue moviéndose. */
export function asentar(red: readonly Nand[], bits: Bits, maximo: number): Bits | null {
  let actuales = bits;
  for (let paso = 0; paso <= maximo; paso += 1) {
    if (estaQuieto(red, actuales)) return actuales;
    actuales = pasoDeNand(red, actuales);
  }
  return null;
}

const nand = (salida: string, una: string, otra: string): Nand => ({ salida, entradas: [una, otra] });
export const inversor = (salida: string, entrada: string): Nand => nand(salida, entrada, entrada);

const hasta = (n: number): readonly number[] => Array.from({ length: n }, (_, i) => i);

/** Inversores en corro: `c1` alimenta a `c2`, y el último a `c1`. */
export const anillo = (inversores: number): readonly Nand[] =>
  hasta(inversores).map((i) => inversor(`c${i + 1}`, `c${i === 0 ? inversores : i}`));

/** Dos NAND cruzadas. Sus mandos actúan cuando valen 0: `pone` lleva `q` a 1 y `quita` lo lleva a 0. */
export const sr = (prefijo: string, pone: string, quita: string): readonly Nand[] => [
  nand(`${prefijo}q`, pone, `${prefijo}q-barra`),
  nand(`${prefijo}q-barra`, quita, `${prefijo}q`),
];

/** Un SR con dos NAND delante: `permiso` a 1 deja que el dato mande y a 0 suelta los dos mandos. */
export const latch = (prefijo: string, dato: string, permiso: string): readonly Nand[] => [
  nand(`${prefijo}pone`, dato, permiso),
  nand(`${prefijo}quita`, `${prefijo}pone`, permiso),
  ...sr(prefijo, `${prefijo}pone`, `${prefijo}quita`),
];

const dosLatches = (prefijo: string, dato: string, reloj: string, sinReloj: string): readonly Nand[] => [
  ...latch(`${prefijo}primero/`, dato, sinReloj),
  ...latch(`${prefijo}segundo/`, `${prefijo}primero/q`, reloj),
];

/** Dos latches en fila con permisos contrarios. Su salida, `segundo/q`, solo cambia cuando sube el reloj. */
export const biestable = (prefijo: string, dato: string, reloj: string): readonly Nand[] => [
  inversor(`${prefijo}sin-reloj`, reloj),
  ...dosLatches(prefijo, dato, reloj, `${prefijo}sin-reloj`),
];

/** `n` biestables con el mismo reloj, que comparten el inversor. El que guarda la cifra i se llama `r<i>/`. */
export const registro = (n: number, dato: string, reloj: string): readonly Nand[] => [
  inversor('sin-reloj', reloj),
  ...hasta(n).flatMap((i) => dosLatches(`r${i}/`, `${dato}${i}`, reloj, 'sin-reloj')),
];

/** Sumadores completos de nueve NAND en cascada. Deja el resultado en `suma0`, `suma1`… */
export const sumador = (n: number, a: string, b: string, entra: string): readonly Nand[] =>
  hasta(n).flatMap((i) => {
    const p = `f${i}/`;
    const acarreo = i === 0 ? entra : `acarreo${i - 1}`;
    return [
      nand(`${p}1`, `${a}${i}`, `${b}${i}`),
      nand(`${p}2`, `${a}${i}`, `${p}1`),
      nand(`${p}3`, `${b}${i}`, `${p}1`),
      nand(`${p}4`, `${p}2`, `${p}3`),
      nand(`${p}5`, `${p}4`, acarreo),
      nand(`${p}6`, `${p}4`, `${p}5`),
      nand(`${p}7`, acarreo, `${p}5`),
      nand(`suma${i}`, `${p}6`, `${p}7`),
      nand(`acarreo${i}`, `${p}5`, `${p}1`),
    ];
  });

/** Las `n` primeras cifras de un entero, en `a0`, `a1`…, con la 0 como la que menos pesa. */
export const enBits = (nombre: string, n: number, valor: number): Bits =>
  Object.fromEntries(hasta(n).map((i) => [`${nombre}${i}`, Math.floor(valor / 2 ** i) % 2 === 1 ? 1 : 0]));

export const enNumero = (nombre: string, n: number, bits: Bits): number =>
  hasta(n).reduce((suma, i) => suma + leer(bits, `${nombre}${i}`) * 2 ** i, 0);
