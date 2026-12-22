/**
 * Cómo está la máquina mientras se ejecuta un ejemplo: perfil de energía, frecuencia y carga.
 *
 * Se lee desde fuera del aislamiento, que es donde está el procesador. Una medida tomada en ahorro de
 * energía puede salir casi tres veces mayor que otra, y sin esto no hay forma de notarlo después.
 */
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { EstadoDeLaMaquina } from '#dominio/evidencia/evidencia.ts';

const CADA_CUANTO = 50;

const leer = async (ruta: string): Promise<string | null> =>
  readFile(ruta, 'utf8').then(
    (texto) => texto.trim(),
    () => null,
  );

const numero = (texto: string | null): number | null => {
  const valor = Number(texto === null || texto === '' ? Number.NaN : texto);
  return Number.isFinite(valor) ? valor : null;
};

/** El mayor de los que se saben. */
const mayor = (valores: readonly (number | null)[]): number | null => {
  const sabidos = valores.filter((valor) => valor !== null);
  return sabidos.length === 0 ? null : Math.max(...sabidos);
};

/** Linux da las frecuencias en kilohercios. */
const enMegahercios = (kilohercios: number | null): number | null =>
  kilohercios === null ? null : Math.round(kilohercios / 1000);

/** Empieza a mirar y devuelve cómo se acaba. `raiz` es donde están /sys y /proc. */
export async function vigilarLaMaquina(raiz = '/'): Promise<() => Promise<EstadoDeLaMaquina>> {
  const procesador = join(raiz, 'sys/devices/system/cpu');
  const nucleos = await readdir(procesador).then(
    (nombres) => nombres.filter((nombre) => /^cpu\d+$/u.test(nombre)),
    () => [],
  );
  const deCadaNucleo = async (archivo: string): Promise<number | null> =>
    mayor(
      await Promise.all(
        nucleos.map(async (nucleo) => numero(await leer(join(procesador, nucleo, 'cpufreq', archivo)))),
      ),
    );
  const carga = numero((await leer(join(raiz, 'proc/loadavg')))?.split(' ')[0] ?? null);

  let alcanzada = await deCadaNucleo('scaling_cur_freq');
  const mirar = async (): Promise<void> => {
    alcanzada = mayor([alcanzada, await deCadaNucleo('scaling_cur_freq')]);
  };
  const reloj = setInterval(() => void mirar(), CADA_CUANTO);
  return async () => {
    clearInterval(reloj);
    await mirar();
    const turbo = await leer(join(procesador, 'cpufreq/boost'));
    return {
      perfil: await leer(join(raiz, 'sys/firmware/acpi/platform_profile')),
      megahercios: enMegahercios(alcanzada),
      megaherciosPermitidos: enMegahercios(await deCadaNucleo('scaling_max_freq')),
      turbo: turbo === null ? null : turbo === '1',
      carga,
    };
  };
}
