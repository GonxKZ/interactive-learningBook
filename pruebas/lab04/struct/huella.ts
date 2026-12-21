/**
 * Huella canónica de un caso de `struct` y del conjunto de declaraciones generadas.
 * La comparten el medidor (`medir.ts`), que compila con GCC y Clang, y la prueba de CI
 * (`contraste.prueba.ts`), que vuelve a comprobar el modelo sin necesitar ningún compilador.
 */
import { createHash } from 'node:crypto';
import { escribirDeclaraciones } from '#dominio/laboratorios/lab04/comun/codigo.ts';
import { disponer, disponerTipos } from '#dominio/laboratorios/lab04/comun/disposicion.ts';
import type { Caso } from '#dominio/laboratorios/lab04/comun/_pruebas/generador.ts';

/**
 * Resumen compacto de tamaño, alineación y bit inicial de cada base y de cada miembro con nombre.
 * Formato: `<bytes>/<alineacion>|<B:Base@bit|m:miembro@bit,...>`.
 */
export function huellaDeMedidas(
  bytes: number,
  alineacion: number,
  componentes: readonly (readonly [string, number])[],
): string {
  const lista = componentes.map(([clave, bit]) => `${clave}@${bit}`).join(',');
  return `${bytes}/${alineacion}|${lista}`;
}

/** Lo que predice el modelo puro para un caso concreto. */
export function huellaDelModelo({ lenguaje, tipos, agregado }: Caso): string {
  const disposicion = disponer(agregado, { lenguaje, entorno: disponerTipos(tipos, lenguaje) });
  const anonimos = new Set(
    agregado.miembros.filter(({ anonimo }) => anonimo === true).map(({ nombre }) => nombre),
  );
  const componentes = disposicion.colocados
    .filter(({ clase, componente }) => clase === 'base' || !anonimos.has(componente))
    .map(({ clase, componente, desde }): readonly [string, number] => [
      `${clase === 'base' ? 'B' : 'm'}:${componente}`,
      desde,
    ]);
  return huellaDeMedidas(disposicion.bytes, disposicion.alineacion, componentes);
}

/** SHA-256 de todas las declaraciones generadas en C y C++, para verificar que la semilla da lo mismo. */
export function huellaDelCodigo(casos: readonly Caso[]): string {
  const hash = createHash('sha256');
  for (const { lenguaje, tipos, agregado } of casos) {
    hash.update(`${lenguaje}\n${escribirDeclaraciones(tipos, agregado, lenguaje)}\n---\n`);
  }
  return hash.digest('hex');
}
