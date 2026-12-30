/** Los errores de un programa en una línea, para guardarlos y compararlos: «E0382@7 E0502@4». */
import { comprobarPrograma, erroresDe } from '#dominio/laboratorios/lab07/prestamos/rust.ts';
import { anidadoAlAzar, PRELUDIO_DE_ANIDADOS } from './anidados.ts';
import { caminoAlAzar, PRELUDIO_DE_CAMINOS } from './caminos.ts';
import { CASOS } from './casos.ts';

import { firmaAlAzar, PRELUDIO_DE_FIRMAS } from './firmas.ts';
import { PRELUDIO, programaAlAzar } from './generar.ts';
import type { Cuenta, ErrorDeRustc } from './rustc.ts';

export const FAMILIAS = ['casos', 'sueltos', 'cuidadosos', 'firmas', 'anidados', 'caminos'] as const;

export type Familia = (typeof FAMILIAS)[number];

export const resumir = (errores: readonly Pick<ErrorDeRustc, 'codigo' | 'linea'>[], antes = 0): string =>
  [...new Set(errores.map(({ codigo, linea }) => `${codigo ?? 'sin-codigo'}@${linea - antes}`))]
    .sort()
    .join(' ');

export function programaDe(familia: Familia, numero: number): string {
  if (familia === 'casos') return CASOS[numero] ?? '';
  if (familia === 'anidados') return anidadoAlAzar(numero + 1);
  if (familia === 'caminos') return caminoAlAzar(numero + 1);

  return familia === 'firmas' ? firmaAlAzar(numero + 1) : programaAlAzar(numero + 1, familia);
}

/** Las líneas que van delante del programa y son las mismas en todos. */
export function antesDe(familia: Familia): number {
  if (familia === 'casos') return 0;
  const suyo = {
    firmas: PRELUDIO_DE_FIRMAS,
    anidados: PRELUDIO_DE_ANIDADOS,
    caminos: PRELUDIO_DE_CAMINOS,

    sueltos: PRELUDIO,
    cuidadosos: PRELUDIO,
  };
  return suyo[familia].split('\n').length - 1;
}

export function segunElMotor(familia: Familia, numero: number, cuenta: Cuenta = 'usos'): string {
  const veredicto = comprobarPrograma(programaDe(familia, numero), cuenta);
  return 'porque' in veredicto
    ? `no se entiende: ${veredicto.porque}`
    : resumir(erroresDe(veredicto), antesDe(familia));
}
