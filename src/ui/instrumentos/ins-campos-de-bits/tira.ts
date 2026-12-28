/** Los 32 bits de una palabra puestos en fila como los guarda la memoria, y qué se ve en cada uno. */
import type { Estado, Hilo, Suceso } from '#dominio/instrumentos/ins-campos-de-bits/instrumento.ts';
import { bytesDe, leer } from '#dominio/instrumentos/ins-campos-de-bits/palabra.ts';
import type { CampoPuesto } from '#dominio/instrumentos/ins-campos-de-bits/palabra.ts';

export interface BitDeLaTira {
  readonly valor: 0 | 1;
  /** `null` si no es de ningún campo. */
  readonly campo: CampoPuesto | null;
  /** Si el campo empieza o acaba en él, dentro de este byte. */
  readonly empieza: boolean;
  readonly acaba: boolean;
  /** Si valía otra cosa un paso antes. */
  readonly cambia: boolean;
}

/** Cuatro bytes de menos a más dirección, y en cada uno el bit de más peso delante, como se escriben. */
export function bitsDeLaTira(
  palabra: number,
  campos: readonly CampoPuesto[],
  antes: number | null = null,
): readonly (readonly BitDeLaTira[])[] {
  const deAntes = bytesDe([antes ?? palabra]);
  const elBit = (byte: number, puesto: number): 0 | 1 => ((byte >> (7 - puesto)) % 2 === 0 ? 0 : 1);
  return bytesDe([palabra]).map((byte, lugar) => {
    const deQuien = [7, 6, 5, 4, 3, 2, 1, 0].map((bit) => {
      const peso = 8 * lugar + bit;
      return campos.find(({ desde, ancho }) => peso >= desde && peso < desde + ancho) ?? null;
    });
    return deQuien.map((campo, puesto) => ({
      valor: elBit(byte, puesto),
      campo,
      empieza: campo !== null && deQuien[puesto - 1] !== campo,
      acaba: campo !== null && deQuien[puesto + 1] !== campo,
      cambia: elBit(byte, puesto) !== elBit(deAntes[lugar] ?? byte, puesto),
    }));
  });
}

/**
 * Cómo está un campo en el registro de un hilo. El suyo se trae, se vacía y se llena. Los demás solo van con él, y si uno
 * cambia en la memoria antes de que el hilo guarde, la copia se queda vieja.
 */
export type EnElRegistro = 'traido' | 'vacio' | 'puesto' | 'viejo';

const EL_SUYO: readonly (EnElRegistro | null)[] = [null, 'traido', 'vacio', 'puesto', 'puesto'];
const YA_HA_GUARDADO = 4;

export function comoVaEnElRegistro(
  { memoria }: Pick<Estado, 'memoria'>,
  { registro, hechos, tarea }: Hilo,
  campo: CampoPuesto,
): EnElRegistro | null {
  if (campo.nombre === tarea.campo) return EL_SUYO[hechos] ?? null;
  if (registro === null || hechos === YA_HA_GUARDADO) return null;
  return leer(registro, campo) === leer(memoria[campo.palabra] ?? 0, campo) ? null : 'viejo';
}

export interface EnLaMemoria {
  readonly como: 'nuevo' | 'pisado';
  /** Lo que valía el que se ha pisado. */
  readonly valia: number | null;
}

/** Lo que le ha hecho el último paso a un campo de la memoria, si le ha hecho algo. */
export function comoQuedaEnLaMemoria(sucesos: readonly Suceso[], campo: CampoPuesto): EnLaMemoria | null {
  for (const suceso of sucesos) {
    if (suceso.tipo === 'puesto' && suceso.campo.nombre === campo.nombre)
      return { como: 'nuevo', valia: null };
    if (suceso.tipo !== 'paso' || suceso.paso !== 'guarda') continue;
    if (suceso.campo.nombre === campo.nombre) return { como: 'nuevo', valia: null };
    const pisado = suceso.cambiados.find((uno) => uno.campo.nombre === campo.nombre);
    if (pisado !== undefined) return { como: 'pisado', valia: pisado.antes };
  }
  return null;
}
