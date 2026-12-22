/** Los errores de un programa en una línea, para guardarlos y compararlos: «E0382@7 E0502@4». */
import { comprobarPrograma, erroresDe } from '#dominio/laboratorios/lab07/prestamos/rust.ts';
import { CASOS } from './casos.ts';
import { firmaAlAzar, PRELUDIO_DE_FIRMAS } from './firmas.ts';
import { PRELUDIO, programaAlAzar } from './generar.ts';
import type { ErrorDeRustc } from './rustc.ts';

export const FAMILIAS = ['casos', 'sueltos', 'cuidadosos', 'firmas'] as const;
export type Familia = (typeof FAMILIAS)[number];

export const resumir = (errores: readonly Pick<ErrorDeRustc, 'codigo' | 'linea'>[], antes = 0): string =>
  [...new Set(errores.map(({ codigo, linea }) => `${codigo ?? 'sin-codigo'}@${linea - antes}`))]
    .sort()
    .join(' ');

export function programaDe(familia: Familia, numero: number): string {
  if (familia === 'casos') return CASOS[numero] ?? '';
  return familia === 'firmas' ? firmaAlAzar(numero + 1) : programaAlAzar(numero + 1, familia);
}

/** Las líneas que van delante del programa y son las mismas en todos. */
export function antesDe(familia: Familia): number {
  if (familia === 'casos') return 0;
  return (familia === 'firmas' ? PRELUDIO_DE_FIRMAS : PRELUDIO).split('\n').length - 1;
}

export function segunElMotor(familia: Familia, numero: number): string {
  const veredicto = comprobarPrograma(programaDe(familia, numero));
  return 'porque' in veredicto
    ? `no se entiende: ${veredicto.porque}`
    : resumir(erroresDe(veredicto), antesDe(familia));
}
