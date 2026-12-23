/**
 * Los casos del contraste de `coma-flotante`, iguales en la máquina que los ejecuta y en la integración
 * continua, que solo vuelve a calcular el motor.
 */
import {
  operar,
  OPERACIONES,
  type Avisos,
  type Operacion,
} from '#dominio/laboratorios/lab01/comun/camino.ts';
import {
  compararFlotantes,
  conSigno,
  decodificar,
  FORMATOS,
  MODOS,
  type FormatoFlotante,
  type Modo,
  type NombreDeFormato,
  type Orden,
} from '#dominio/laboratorios/lab01/comun/flotante.ts';
import { crearSorteo } from '../comun/sorteo.ts';

/** Quién hace la cuenta de verdad: el procesador, o `APFloat` en los formatos que el procesador no tiene. */
export type Quien = 'procesador' | 'apfloat';

export interface Grupo {
  readonly quien: Quien;
  readonly formato: NombreDeFormato;
  readonly modo: Modo;
  readonly operacion: Operacion;
  readonly subnormales: boolean;
}

export type Pareja = readonly [bigint, bigint];

/** Quién compara, y si trata los subnormales como ceros. El modo de redondeo no cuenta. */
export type GrupoDeOrden = Pick<Grupo, 'quien' | 'formato' | 'subnormales'>;

export const gruposDeOrden: readonly GrupoDeOrden[] = [
  { quien: 'procesador', formato: 'binary16', subnormales: true },
  { quien: 'procesador', formato: 'binary32', subnormales: true },
  { quien: 'procesador', formato: 'binary64', subnormales: true },
  { quien: 'procesador', formato: 'binary32', subnormales: false },
  { quien: 'procesador', formato: 'binary64', subnormales: false },
  { quien: 'apfloat', formato: 'ocho-bits', subnormales: true },
  { quien: 'apfloat', formato: 'bfloat16', subnormales: true },
];

export function grupos(): readonly Grupo[] {
  const deUno = (quien: Quien, formato: NombreDeFormato, subnormales = true): readonly Grupo[] =>
    MODOS.flatMap((modo) =>
      OPERACIONES.map((operacion) => ({ quien, formato, modo, operacion, subnormales })),
    );
  return [
    ...deUno('procesador', 'binary16'),
    ...deUno('procesador', 'binary32'),
    ...deUno('procesador', 'binary64'),
    ...deUno('procesador', 'binary32', false),
    ...deUno('procesador', 'binary64', false),
    ...deUno('apfloat', 'ocho-bits'),
    ...deUno('apfloat', 'bfloat16'),
    ...deUno('apfloat', 'binary16'),
  ];
}

/** Los sitios donde algo cambia: ceros, subnormales, potencias de dos, el final y los que no son números. */
export function fronteras(f: FormatoFlotante): readonly bigint[] {
  const paso = 1n << BigInt(f.bitsFraccion);
  const uno = BigInt(f.sesgo) * paso;
  const positivos = [
    0n,
    1n,
    2n,
    paso - 1n,
    paso,
    paso + 1n,
    uno - paso,
    uno - 1n,
    uno,
    uno + 1n,
    uno + paso - 1n,
    uno + paso,
    uno + paso * BigInt(f.bitsFraccion),
    uno + paso * BigInt(f.bitsFraccion + 1),
    f.mayor - 1n,
    f.mayor,
    f.infinito,
    f.infinito | 1n,
    f.nan,
    f.nan | 1n,
  ];
  return positivos.flatMap((patron) => [patron, conSigno(f, 1, patron)]);
}

/**
 * Parejas al azar. La mitad, cualesquiera. Las demás, con los exponentes cerca, donde se cancela y se
 * empata; separados por la precisión, donde deciden los bits de más; o pegados a los extremos.
 */
export function* parejasAlAzar(f: FormatoFlotante, semilla: bigint, cuantas: number): Generator<Pareja> {
  const sorteo = crearSorteo(semilla);
  const todos = (f.bitSigno << 1n) - 1n;
  const fraccion = BigInt(f.bitsFraccion);
  const campo = f.infinito >> fraccion;
  const conExponente = (patron: bigint, exponente: bigint): bigint => {
    const dentro = exponente < 0n ? 0n : exponente > campo ? campo : exponente;
    return (patron & ~f.infinito) | (dentro << fraccion);
  };
  for (let k = 0; k < cuantas; k += 1) {
    const [a, b, dado] = [sorteo() & todos, sorteo() & todos, sorteo()];
    const [forma, x, y] = [Number(dado & 7n), (dado >> 3n) & 7n, (dado >> 6n) & 7n];
    const suyo = (a & f.infinito) >> fraccion;
    if (forma < 4) yield [a, b];
    else if (forma === 4) yield [a, conExponente(b, suyo + x - 3n)];
    else if (forma === 5) yield [a, conExponente(b, suyo - fraccion - x + 3n)];
    else if (forma === 6) yield [conExponente(a, x), conExponente(b, y)];
    else yield [conExponente(a, campo - x), conExponente(b, campo - y)];
  }
}

/** Los casos fijos de un grupo: con 8 bits, las 65 536 parejas; con más, las fronteras y `muestras` al azar. */
export function* parejasFijas(
  { formato }: Pick<Grupo, 'formato'>,
  semilla: bigint,
  muestras: number,
): Generator<Pareja> {
  const f = FORMATOS[formato];
  if (f.anchura === 8) {
    for (let a = 0n; a < 256n; a += 1n) for (let b = 0n; b < 256n; b += 1n) yield [a, b];
    return;
  }
  const bordes = fronteras(f);
  for (const a of bordes) for (const b of bordes) yield [a, b];
  yield* parejasAlAzar(f, semilla, muestras);
}

const PESOS = { invalida: 1, entreCero: 2, desborda: 4, seQuedaCorto: 8, inexacta: 16 } as const;

export const avisosEnBits = (avisos: Avisos): number =>
  (avisos.invalida ? PESOS.invalida : 0) |
  (avisos.entreCero ? PESOS.entreCero : 0) |
  (avisos.desborda ? PESOS.desborda : 0) |
  (avisos.seQuedaCorto ? PESOS.seQuedaCorto : 0) |
  (avisos.inexacta ? PESOS.inexacta : 0);

/**
 * Una línea por caso, la misma venga del motor o de fuera. Del procesador se compara todo, bit a bit.
 * `APFloat` escribe otros `NaN`, y la norma no fija cuál tiene que salir, así que con él todos valen lo
 * mismo. Tampoco se miran sus avisos: decide de otra manera cuándo un número se queda corto.
 */
export function registro({ quien, formato }: Grupo, patron: bigint, avisos: number): string {
  if (quien === 'procesador') return `${patron.toString(16)} ${avisos}`;
  return decodificar(FORMATOS[formato], patron).clase === 'nan' ? 'nan' : patron.toString(16);
}

export function registroDelMotor(grupo: Grupo, [a, b]: Pareja): string {
  const { formato, operacion, modo, subnormales } = grupo;
  const { patron, avisos } = operar({ formato: FORMATOS[formato], operacion, modo, subnormales, a, b });
  return registro(grupo, patron, avisosEnBits(avisos));
}

/** En este orden contestan `procesador.c` y `pequenos.cpp`. */
export const ORDENES: readonly Orden[] = ['igual', 'menor', 'mayor', 'desordenado'];

export function ordenDelMotor({ formato, subnormales }: GrupoDeOrden, [a, b]: Pareja): Orden {
  const f = FORMATOS[formato];
  const comoLoVe = (patron: bigint): bigint =>
    !subnormales && decodificar(f, patron).clase === 'subnormal' ? patron & f.bitSigno : patron;
  return compararFlotantes(f, comoLoVe(a), comoLoVe(b));
}

export const nombreDelGrupo = ({ quien, formato, modo, operacion, subnormales }: Grupo): string =>
  `${quien} ${formato} ${operacion} ${modo}${subnormales ? '' : ' sin subnormales'}`;

/* Decimales --------------------------------------------------------------------------------------- */

/** Decimales al azar con mucha variedad de tamaños, y algunos clavados entre dos números vecinos. */
export function textosAlAzar(f: FormatoFlotante, semilla: bigint, cuantos: number): readonly string[] {
  const sorteo = crearSorteo(semilla);
  const alcance = BigInt(Math.ceil((f.eMax + f.bitsFraccion) * 0.31)) + 4n;
  return Array.from({ length: cuantos }, () => {
    const dado = sorteo();
    const cifras = (sorteo() % 10n ** (1n + (dado & 15n))).toString();
    const exponente = (sorteo() % (2n * alcance)) - alcance - BigInt(cifras.length);
    const signo = ((dado >> 8n) & 1n) === 1n ? '-' : '';
    return `${signo}${cifras}e${exponente}`;
  });
}
