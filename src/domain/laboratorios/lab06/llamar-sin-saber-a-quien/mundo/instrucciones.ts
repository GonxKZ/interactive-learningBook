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
  }:
    | { readonly prefijo?: 'v'; readonly direccion?: string }
    | { readonly prefijo?: ''; readonly direccion?: string } = {},
): Orden {
  const instrucciones = campos.map(({ mas }, posicion) => {
    const registro = campos.length === 1 ? 'xmm1' : 'xmm0';
    const memoria = enMemoria(direccion, mas);
    if (posicion === 0) return `${prefijo}movsd ${registro},${memoria}`;
    return prefijo === 'v' ? `vmulsd xmm0,xmm0,${memoria}` : `mulsd xmm0,${memoria}`;
  });
  return { tipo: 'calcular', figura, base, campos, instrucciones };
}
