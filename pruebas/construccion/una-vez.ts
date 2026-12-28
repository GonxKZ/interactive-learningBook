/**
 * Lo que tarda se hace una sola vez en cada tanda de pruebas, aunque lo pidan varios procesos.
 *
 * Playwright reparte las pruebas de un archivo entre varios procesos, y cada uno prepara lo suyo antes de empezar. Si
 * preparar es construir un libro, sin esto se construiría en todos. La tanda la pone `playwright.config.ts` y la heredan
 * los procesos que arranca. Fuera de una tanda no se guarda nada: entre dos órdenes el código puede haber cambiado.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { z } from 'zod';
import { conTurno } from './turno.ts';

const GUARDADO = z.object({ pedido: z.string(), resultado: z.unknown() });

async function leerGuardado(archivo: string): Promise<z.infer<typeof GUARDADO> | null> {
  try {
    return GUARDADO.safeParse(JSON.parse(await readFile(archivo, 'utf8'))).data ?? null;
  } catch {
    // Todavía no está, o el proceso que lo escribía murió a medias.
    return null;
  }
}

/**
 * Hace `tarea` o devuelve lo que salió la última vez que se pidió lo mismo en esta tanda. `archivo` es donde se apunta.
 * El resultado tiene que poder escribirse en JSON.
 */
export async function unaVezPorTanda<T>(
  { archivo, pedido, tanda }: { readonly archivo: string; readonly pedido: unknown; readonly tanda?: string },
  esquema: z.ZodType<T>,
  tarea: () => Promise<T>,
): Promise<T> {
  if (tanda === undefined) return tarea();
  const esto = JSON.stringify([tanda, pedido]);
  return conTurno(`${archivo}-turno`, async () => {
    const guardado = await leerGuardado(archivo);
    const anterior = guardado?.pedido === esto ? esquema.safeParse(guardado.resultado) : null;
    if (anterior?.success === true) return anterior.data;
    const resultado = await tarea();
    await writeFile(archivo, JSON.stringify({ pedido: esto, resultado }));
    return resultado;
  });
}
