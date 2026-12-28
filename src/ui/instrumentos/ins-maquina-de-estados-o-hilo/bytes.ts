/** Los nueve bytes de `texto` y el sitio de al lado, que no es suyo. */
import type { Hilo, Maquina } from '#dominio/instrumentos/ins-maquina-de-estados-o-hilo/motor.ts';

export interface Casilla {
  /** Lo último que se escribió, o `null` si nadie ha escrito. */
  readonly letra: string | null;
  /** Si es de este mensaje, si aquí caerá la próxima letra o si es lo que quedó de antes. */
  readonly como: 'suya' | 'proxima' | 'vieja';
}

export function casillasDe({ texto }: Pick<Maquina | Hilo, 'texto'>, van: number | null): readonly Casilla[] {
  return texto.map((letra, lugar) => ({
    letra,
    como: lugar < (van ?? 0) ? 'suya' : lugar === van ? 'proxima' : 'vieja',
  }));
}

/** Así se escribe un mensaje sin letras. */
export const VACIO = 'vacío';
/** Las letras que caben en media hoja de un teléfono. Cada mensaje gasta además el sitio de una y media. */
const CABEN = 17;
const HUECO = 1.5;

/** Los últimos mensajes que caben en su fila, y cuántos se quedan antes. El último se ve siempre. */
export function losQueCaben(mensajes: readonly string[]): {
  readonly antes: number;
  readonly seVen: readonly string[];
} {
  let letras = 0;
  let antes = mensajes.length;
  for (const mensaje of mensajes.toReversed()) {
    letras += (mensaje === '' ? VACIO : mensaje).length + HUECO;
    if (letras > CABEN && antes < mensajes.length) break;
    antes -= 1;
  }
  return { antes, seVen: mensajes.slice(antes) };
}

/** Los mensajes que puede escribir quien lee: cifras y letras minúsculas, sin la eñe, que son dos bytes. */
const COMO_MUCHO = 18;
export function leerBytes(escrito: string): string | { readonly error: string } {
  const bytes = escrito.replaceAll(/\s+/gu, '');
  if (bytes === '') return { error: 'Escribe algún byte, como 4hola.' };
  if (!/^[0-9a-z]+$/u.test(bytes)) {
    return { error: 'Solo se admiten cifras y letras minúsculas. La eñe no, porque son dos bytes.' };
  }
  return bytes.length > COMO_MUCHO ? { error: `Como mucho, ${COMO_MUCHO} bytes.` } : bytes;
}
