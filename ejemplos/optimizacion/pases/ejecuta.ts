// Ejecuta una función en forma SSA y cuenta lo que hace.
import { esVariable, type Funcion } from './ir.ts';

const CUENTAS: Record<string, (a: bigint, b: bigint) => bigint> = {
  copia: (a) => a,
  no: (a) => 1n - a,
  suma_e: (a, b) => a + b,
  resta_e: (a, b) => a - b,
  mul_e: (a, b) => a * b,
  div_e: (a, b) => a / b,
  mod_e: (a, b) => a % b,
  menor_e: (a, b) => (a < b ? 1n : 0n),
  mayor_e: (a, b) => (a > b ? 1n : 0n),
  igual_e: (a, b) => (a === b ? 1n : 0n),
};

/** Lo que da una cuenta de L, o por qué se para. */
export function calcula(
  operacion: string,
  a: bigint,
  b: bigint,
): { da: bigint } | { fallo: string } {
  const cuenta = CUENTAS[operacion];
  if (cuenta === undefined) return { fallo: `no sé qué es ${operacion}` };
  if (b === 0n && ['div_e', 'mod_e'].includes(operacion))
    return { fallo: 'división por cero' };
  const da = cuenta(a, b);
  if (BigInt.asIntN(64, da) !== da) return { fallo: 'desbordamiento' };
  return { da };
}

export type Ejecucion = {
  /** Lo que devuelve, o el error con su línea. */
  resultado: string;
  /** Sin contar las phi, que no son instrucciones de la máquina. */
  instrucciones: number;
  gastado: number;
};

export function ejecuta(
  { parametros, bloques }: Funcion,
  argumentos: readonly bigint[],
  presupuesto = 1_000_000,
): Ejecucion {
  const memoria = new Map(
    parametros.map((p, i) => [p, argumentos[i] ?? 0n]),
  );
  const lee = (operando: string): bigint =>
    esVariable(operando)
      ? (memoria.get(operando) ?? 0n)
      : BigInt(operando);
  const porNombre = new Map(bloques.map((b) => [b.nombre, b]));
  let bloque = bloques[0];
  let anterior = '';
  let instrucciones = 0;
  let gastado = 0;
  const acaba = (resultado: string): Ejecucion => ({
    resultado,
    instrucciones,
    gastado,
  });
  while (bloque !== undefined) {
    const phis = bloque.instrucciones.filter((i) => i.operacion === 'phi');
    // Todas a la vez: ninguna puede ver lo que acaba de escribir otra.
    const elegidos = phis.map(({ operandos, vienen }) => {
      const elegido = operandos[vienen.indexOf(anterior)] ?? 'indefinido';
      return elegido === 'indefinido' ? 0n : lee(elegido);
    });
    for (const [lugar, { destino }] of phis.entries())
      memoria.set(destino ?? '', elegidos[lugar] ?? 0n);
    for (const i of bloque.instrucciones) {
      if (i.operacion === 'phi') continue;
      instrucciones += 1;
      if (i.operacion === 'gasta') {
        gastado += 1;
        if (gastado > presupuesto)
          return acaba(`sin presupuesto en la línea ${i.falla}`);
        continue;
      }
      const [a = '0', b = '1'] = i.operandos;
      const cuenta = calcula(i.operacion, lee(a), lee(b));
      if ('fallo' in cuenta)
        return acaba(`${cuenta.fallo} en la línea ${i.falla}`);
      memoria.set(i.destino ?? '', cuenta.da);
    }
    instrucciones += 1;
    const { final } = bloque;
    if (final.clase === 'devuelve') return acaba(String(lee(final.valor)));
    anterior = bloque.nombre;
    const seCumple =
      final.clase === 'salta' || lee(final.condicion) === 1n;
    if (final.clase === 'salta') bloque = porNombre.get(final.a);
    else bloque = porNombre.get(seCumple ? final.cierto : final.falso);
  }
  return acaba('un salto a un bloque que no está');
}
