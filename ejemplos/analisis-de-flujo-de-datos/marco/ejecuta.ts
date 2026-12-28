// Ejecuta una función y deja mirar lo que hay antes de cada línea.
import { esVariable, type Funcion } from './ir.ts';
import { lineasDe, type Linea } from './marco.ts';

const CUENTAS: Record<string, (a: bigint, b: bigint) => bigint> = {
  copia: (a) => a,
  suma_e: (a, b) => a + b,
  resta_e: (a, b) => a - b,
  mul_e: (a, b) => a * b,
  div_e: (a, b) => a / b,
  mod_e: (a, b) => a % b,
  menor_e: (a, b) => (a < b ? 1n : 0n),
  mayor_e: (a, b) => (a > b ? 1n : 0n),
  igual_e: (a, b) => (a === b ? 1n : 0n),
};

/** Lo que da una cuenta de L, que se para si no cabe en 64 bits. */
export function calcula(
  operacion: string,
  a: bigint,
  b: bigint,
): bigint | string {
  const cuenta = CUENTAS[operacion];
  if (cuenta === undefined) return `no sé hacer ${operacion}`;
  if (b === 0n && ['div_e', 'mod_e'].includes(operacion))
    return 'división por cero';
  const da = cuenta(a, b);
  return BigInt.asIntN(64, da) === da ? da : 'desbordamiento';
}

export type Memoria = Map<string, bigint>;

/** Devuelve el resultado, o por qué se ha parado. */
export function ejecuta(
  funcion: Funcion,
  argumentos: readonly bigint[],
  mira: (linea: Linea, memoria: Memoria) => void = () => undefined,
  presupuesto = 100_000,
): string {
  const memoria: Memoria = new Map(
    funcion.parametros.map((p, i) => [p, argumentos[i] ?? 0n]),
  );
  const lee = (operando: string): bigint =>
    esVariable(operando)
      ? (memoria.get(operando) ?? 0n)
      : BigInt(operando);
  const lineas = lineasDe(funcion);
  let suyas = lineas.get(funcion.bloques[0]?.nombre ?? '') ?? [];
  let lugar = 0;
  for (let quedan = presupuesto; quedan > 0; quedan -= 1) {
    const linea = suyas[lugar];
    if (linea === undefined) return 'un salto a ninguna parte';
    mira(linea, memoria);
    lugar += 1;
    const [a = '0', b = '0'] = linea.operandos;
    if (linea.operacion === 'gasta') continue;
    if (linea.operacion === 'devuelve') return String(lee(a));
    if (linea.operacion === 'salta' || linea.operacion === 'si') {
      const [uno = '', otro = ''] = linea.texto
        .replace(/^salta |^si [^,]+, /, '')
        .split(', ');
      const va = linea.operacion === 'salta' || lee(a) === 1n;
      suyas = lineas.get(va ? uno : otro) ?? [];
      lugar = 0;
      continue;
    }
    const da = calcula(linea.operacion, lee(a), lee(b));
    if (typeof da === 'string') return da;
    memoria.set(linea.destino ?? '', da);
  }
  return 'no ha acabado';
}
