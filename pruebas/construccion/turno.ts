/**
 * Un turno entre procesos: mientras uno lo tiene, los demás esperan.
 *
 * El turno es una carpeta con un archivo dentro, que se llama como el proceso que lo tiene. Una carpeta
 * vacía, o que no existe, es un turno libre. Se toma, se suelta y se hereda con una sola operación del
 * sistema de archivos cada vez, así que dos procesos no pueden llevárselo a la vez.
 */
import { randomUUID } from 'node:crypto';
import { mkdir, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { setTimeout as pausa } from 'node:timers/promises';

const ENTRE_INTENTOS = 100;
const ESPERA_MAXIMA = 15 * 60_000;

const codigoDe = (error: unknown): unknown =>
  error instanceof Error && 'code' in error ? error.code : undefined;

/** Hace algo que puede llegar tarde. Falso si otro proceso se ha adelantado. */
async function intentar(accion: () => Promise<void>, llegarTarde: readonly string[]): Promise<boolean> {
  try {
    await accion();
    return true;
  } catch (error) {
    if (llegarTarde.some((codigo) => codigo === codigoDe(error))) return false;
    throw error;
  }
}

function sigueVivo(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    // Sin permiso para mandarle señales, pero existe.
    return codigoDe(error) === 'EPERM';
  }
}

/** El archivo del proceso que tiene el turno; `null` si está libre. */
async function quienLoTiene(carpeta: string): Promise<string | null> {
  try {
    return (await readdir(carpeta))[0] ?? null;
  } catch (error) {
    if (codigoDe(error) === 'ENOENT') return null;
    throw error;
  }
}

async function tomar(carpeta: string, mio: string, esperaMaxima: number): Promise<void> {
  const limite = Date.now() + esperaMaxima;
  // La carpeta se prepara llena y se pone en su sitio de golpe. El sistema solo la deja ponerse encima de
  // una vacía: si el turno es de otro, falla.
  const preparada = `${carpeta}-${mio}`;
  await mkdir(preparada, { recursive: true });
  await writeFile(join(preparada, mio), '');
  try {
    for (;;) {
      if (await intentar(() => rename(preparada, carpeta), ['ENOTEMPTY', 'EEXIST'])) return;
      const suyo = await quienLoTiene(carpeta);
      if (suyo !== null && !sigueVivo(Number.parseInt(suyo, 10))) {
        // Quien lo tenía murió sin soltarlo. Se hereda cambiando su nombre por el mío: solo le sale a uno.
        if (await intentar(() => rename(join(carpeta, suyo), join(carpeta, mio)), ['ENOENT'])) return;
        continue;
      }
      if (Date.now() > limite) {
        throw new Error(
          `El turno de ${carpeta} no queda libre: lo tiene el proceso ${suyo?.split('-')[0] ?? 'desconocido'}.`,
        );
      }
      await pausa(ENTRE_INTENTOS);
    }
  } finally {
    await rm(preparada, { recursive: true, force: true });
  }
}

/** Espera el turno, hace la tarea y lo suelta, también si la tarea falla. */
export async function conTurno<T>(
  carpeta: string,
  tarea: () => Promise<T>,
  esperaMaxima = ESPERA_MAXIMA,
): Promise<T> {
  const mio = `${String(process.pid)}-${randomUUID()}`;
  await mkdir(dirname(carpeta), { recursive: true });
  await tomar(carpeta, mio, esperaMaxima);
  try {
    return await tarea();
  } finally {
    await rm(join(carpeta, mio), { force: true });
  }
}
