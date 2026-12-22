/**
 * Las instrucciones que salen de los compiladores para cada llamada, tal como las escribe `objdump`.
 * `pruebas/lab06/llamar-sin-saber-a-quien` las busca en el código que generan GCC, `rustc` y la JVM.
 */
import type { TipoDeFigura } from '../../comun/figuras.ts';
import type { Orden } from '../tipos.ts';

export const enHexadecimal = (numero: number): string => `0x${numero.toString(16)}`;

/** `QWORD PTR [rax+0x10]`, y sin el sumando si es cero. */
export const enMemoria = (base: string, mas: number, ancho: 'QWORD' | 'DWORD' = 'QWORD'): string =>
  `${ancho} PTR [${base}${mas === 0 ? '' : `+${enHexadecimal(mas)}`}]`;

/** Lo que le queda por hacer a un `call [rax]` o a un `jmp [rbx]` después de leer la dirección. */
export const saltar: Orden = { tipo: 'saltar', instrucciones: [] };

/**
 * El cuerpo de `area` o lo que queda de él dentro del bucle: lee los campos y multiplica. Los programas
 * cargan el primer campo en un registro y, si hay otro, multiplican por él sin guardarlo.
 */
export function calcular(
  figura: TipoDeFigura,
  base: string,
  campos: readonly { readonly nombre: string; readonly mas: number }[],
  {
    prefijo = '',
    direccion = base,
    registros = ['xmm1', 'xmm0'],
    alReves = false,
  }: {
    readonly prefijo?: '' | 'v';
    readonly direccion?: string;
    /** El que recibe el campo si es el único, y el que lo recibe si hay que multiplicarlo por otro. */
    readonly registros?: readonly [string, string];
    /** El producto no depende del orden, y a veces el compilador lee antes el segundo campo. */
    readonly alReves?: boolean;
  } = {},
): Orden {
  const instrucciones = (alReves ? campos.toReversed() : campos).map(({ mas }, posicion) => {
    const registro = campos.length === 1 ? registros[0] : registros[1];
    const memoria = enMemoria(direccion, mas);
    if (posicion === 0) return `${prefijo}movsd ${registro},${memoria}`;
    return prefijo === 'v' ? `vmulsd ${registro},${registro},${memoria}` : `mulsd ${registro},${memoria}`;
  });
  return { tipo: 'calcular', figura, base, campos, instrucciones };
}
