/** Proyectos al azar, con semilla: varios archivos que llaman a `maximo` con tipos distintos. */
import { TIPOS } from '#dominio/laboratorios/lab06/una-copia-por-tipo/tipos.ts';
import type { Uso } from '#dominio/laboratorios/lab06/una-copia-por-tipo/tipos.ts';
import { azar } from '../llamar-sin-saber-a-quien/casos.ts';

export const SEMILLA = 8114;
export const PROYECTOS = 40;

const numero = azar(SEMILLA);

export const CASOS: readonly (readonly Uso[])[] = Array.from({ length: PROYECTOS }, () => {
  const archivos = 1 + numero(4);
  return Array.from({ length: 1 + numero(12) }, () => ({
    archivo: 1 + numero(archivos),
    tipo: TIPOS[numero(TIPOS.length)] ?? 'int',
  }));
});
