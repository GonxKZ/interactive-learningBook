/**
 * El programa de `ejemplos/sin-sistema-operativo/pantalla-en-la-pila`: 256 partículas de 8 bytes, un contador y
 * una pantalla de 64 por 96 puntos que `dibujar` tiene en la pila. Las cuentas salen de su código compilado:
 * `push {r7, lr}` y `sub.w sp, sp, #0x1800`.
 */
import type { DefectoDeSitio, Sitios } from './estado.ts';

export const SRAM = 0x20000000;
export const BYTES_DE_SRAM = 8192;
export const FIN_DE_SRAM = SRAM + BYTES_DE_SRAM;

export const FILAS = 64;
export const COLUMNAS = 96;
export const BYTES_DE_PUNTOS = FILAS * COLUMNAS;
export const PARTICULAS = 256;
export const BYTES_DE_PARTICULA = 8;
export const BYTES_DE_CAJA = PARTICULAS * BYTES_DE_PARTICULA;
export const BYTES_DE_QUIETAS = 4;
/** R7 y LR, que `dibujar` guarda al entrar. */
export const BYTES_DE_REGISTROS = 8;

/** La flash del STM32F100, donde está el programa. */
export const PROGRAMA = { base: 0x08000000, tamano: 128 * 1024 } as const;

export const casillaInicial = (particula: number): number => particula % COLUMNAS;
export const sentidoInicial = (particula: number): number => (particula % 2 === 0 ? 1 : -1);

export const principioDeLosRegistros = (pila: number): number => pila - BYTES_DE_REGISTROS;
export const principioDeLosPuntos = (pila: number): number => principioDeLosRegistros(pila) - BYTES_DE_PUNTOS;

export interface Tramo {
  readonly desde: number;
  readonly cuantos: number;
}

export const contiene = ({ desde, cuantos }: Tramo, direccion: number): boolean =>
  direccion >= desde && direccion < desde + cuantos;

export const sePisan = (uno: Tramo, otro: Tramo): boolean =>
  uno.desde < otro.desde + otro.cuantos && otro.desde < uno.desde + uno.cuantos;

export const tramosDe = ({ caja, quietas, pila }: Sitios) => ({
  caja: { desde: caja, cuantos: BYTES_DE_CAJA },
  quietas: { desde: quietas, cuantos: BYTES_DE_QUIETAS },
  registros: { desde: principioDeLosRegistros(pila), cuantos: BYTES_DE_REGISTROS },
  puntos: { desde: principioDeLosPuntos(pila), cuantos: BYTES_DE_PUNTOS },
});

const cabeEnLaSram = ({ desde, cuantos }: Tramo): boolean => desde >= SRAM && desde + cuantos <= FIN_DE_SRAM;

/** Por qué el modelo no admite estos sitios, o `null` si los admite. Que la pantalla no quepa no es un defecto. */
export function defectoDeSitio(sitios: Sitios): DefectoDeSitio | null {
  if (sitios.caja % 4 !== 0 || sitios.quietas % 4 !== 0 || sitios.pila % 8 !== 0) return 'mal-alineado';
  const { caja, quietas, registros } = tramosDe(sitios);
  if (![caja, quietas, registros].every(cabeEnLaSram)) return 'fuera';
  if (sePisan(caja, quietas)) return 'se-pisan';
  if (sePisan(registros, caja) || sePisan(registros, quietas)) return 'pila-encima';
  return null;
}
