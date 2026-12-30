// Ejecuta una función escrita en la representación intermedia.
import { esVariable, type Funcion } from './ir.ts';

const CUENTAS: Record<string, (a: bigint, b: bigint) => bigint> = {
  suma_e: (a, b) => a + b,
  resta_e: (a, b) => a - b,
  mul_e: (a, b) => a * b,
  div_e: (a, b) => a / b,
  mod_e: (a, b) => a % b,
  menor_e: (a, b) => (a < b ? 1n : 0n),
  igual_e: (a, b) => (a === b ? 1n : 0n),
};

export function ejecuta(funcion: Funcion, argumentos: number[]): bigint {
  const valores = new Map<string, bigint>();
  const lee = (operando: string): bigint => {
    if (!esVariable(operando)) return BigInt(operando);
    const valor = valores.get(operando);
    if (valor === undefined)
      throw new Error(`${operando} no tiene valor`);
    return valor;
  };
  for (const [lugar, parametro] of funcion.parametros.entries())
    valores.set(parametro, BigInt(argumentos[lugar] ?? 0));
  let bloque = funcion.bloques[0];
  let anterior = '';
  while (bloque !== undefined) {
    // region: phi
    const phis = bloque.instrucciones.filter(
      (i) => i.operacion === 'phi',
    );
    const elegidos = phis.map((phi) => {
      const elegido = phi.operandos[phi.vienen.indexOf(anterior)] ?? '';
      return elegido === 'indefinido' ? null : lee(elegido);
    });
    for (const [lugar, { destino }] of phis.entries()) {
      const elegido = elegidos[lugar] ?? null;
      if (elegido !== null) valores.set(destino ?? '', elegido);
    }
    // endregion
    for (const {
      destino,
      operacion,
      operandos,
    } of bloque.instrucciones) {
      if (operacion === 'phi' || operacion === 'gasta') continue;
      const [a = '', b = ''] = operandos;
      const cuenta = CUENTAS[operacion];
      const valor =
        cuenta === undefined ? lee(a) : cuenta(lee(a), lee(b));
      valores.set(destino ?? '', valor);
    }
    const { final, nombre } = bloque;
    if (final.clase === 'devuelve') return lee(final.valor);
    const sigue =
      final.clase === 'salta'
        ? final.a
        : lee(final.condicion) === 1n
          ? final.cierto
          : final.falso;
    anterior = nombre;
    bloque = funcion.bloques.find((b) => b.nombre === sigue);
  }
  throw new Error('un salto a un bloque que no está');
}
